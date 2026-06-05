// =============================================================================
// ETAPA 2 - CURADORIA COM IA
// Le os anuncios brutos, ordena pelos mais validados (mais tempo no ar),
// pega o Top N e roda uma analise de copy com Claude para cada um:
//   - score de fit (0-100) com o SEU produto
//   - angulo de venda usado
//   - por que funciona / gatilhos / emocao
//   - como adaptar para a sua oferta
// Resultado salvo em data/analyzed-ads.json.
// =============================================================================

import 'dotenv/config';
import { readFile, writeFile } from 'node:fs/promises';
import Anthropic from '@anthropic-ai/sdk';
import { PRODUCT, SETTINGS, PATHS } from './config.js';
import { normalizeAndRank } from './normalize.js';
import { analyzeHeuristic } from './heuristic.js';

const SYSTEM_PROMPT = `Eres un experto en Growth Hacking, copywriting de respuesta directa y analisis de anuncios de la Biblioteca de Anuncios de Facebook (Meta Ads Library).

Tu trabajo es analizar el copy de anuncios ESCALADOS (que llevan mucho tiempo activos = validados) y evaluar que tan bien encajan con el producto del usuario, ademas de explicar la estrategia de venta.

PRODUCTO DEL USUARIO:
- Nombre: ${PRODUCT.nome}
- Nicho: ${PRODUCT.nicho}
- Tipo: ${PRODUCT.tipo}
- Publico: ${PRODUCT.publico}
- Beneficio: ${PRODUCT.beneficio}
- Modelo: ${PRODUCT.modelo}
- Mercado: ${PRODUCT.mercado} / ${PRODUCT.idioma}

Reglas:
- "fitScore" 0-100: que tan aprovechable es el anuncio como referencia para el producto del usuario (mismo nicho/publico/oferta = alto).
- Se directo, concreto y accionable. Nada de relleno generico.
- Responde SIEMPRE en espanol neutro.`;

// Schema de saida estruturada (garante JSON valido por anuncio).
const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    fitScore: { type: 'integer' },
    fitLabel: { type: 'string', enum: ['Alto', 'Medio', 'Bajo'] },
    anguloDeVenta: { type: 'string' },
    porQueFunciona: { type: 'string' },
    gatillos: { type: 'array', items: { type: 'string' } },
    emocionPrincipal: { type: 'string' },
    publicoObjetivo: { type: 'string' },
    comoAdaptar: { type: 'string' },
  },
  required: [
    'fitScore',
    'fitLabel',
    'anguloDeVenta',
    'porQueFunciona',
    'gatillos',
    'emocionPrincipal',
    'publicoObjetivo',
    'comoAdaptar',
  ],
};

function adToPrompt(ad, i) {
  return [
    `Anuncio #${i + 1}`,
    `Anunciante (pagina): ${ad.pageName}`,
    `Dias activo (tiempo de veiculacion): ${ad.runningDays}`,
    `Activo ahora: ${ad.isActive ? 'si' : 'no'}`,
    ad.title ? `Titulo: ${ad.title}` : null,
    `CTA: ${ad.cta || '(sin cta)'}`,
    'Copy del anuncio:',
    '"""',
    ad.body || '(sin texto / anuncio principalmente visual)',
    '"""',
  ]
    .filter(Boolean)
    .join('\n');
}

async function analyzeOne(client, ad, i) {
  const resp = await client.messages.create({
    model: SETTINGS.anthropicModel,
    max_tokens: 1600,
    thinking: { type: 'adaptive' },
    output_config: {
      effort: 'low',
      format: { type: 'json_schema', schema: SCHEMA },
    },
    system: [
      { type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } },
    ],
    messages: [{ role: 'user', content: adToPrompt(ad, i) }],
  });

  const text = resp.content.find((b) => b.type === 'text')?.text || '{}';
  return { ...JSON.parse(text), _source: 'ia' };
}

// Sonda a IA com 1 chamada minima. Se falhar (sem chave/credito/rede),
// o pipeline cai para a analise heuristica (custo zero) sem travar.
async function probeAI(client) {
  try {
    await client.messages.create({
      model: SETTINGS.anthropicModel,
      max_tokens: 8,
      messages: [{ role: 'user', content: 'ok' }],
    });
    return true;
  } catch (err) {
    console.warn(`\n⚠️  IA indisponivel (${err.message?.slice(0, 120)})`);
    console.warn('   → usando ANALISE HEURISTICA (custo zero). Adicione creditos na Anthropic para usar o Claude.\n');
    return false;
  }
}

// Executa em lotes para acelerar sem estourar rate limits.
async function mapWithConcurrency(items, limit, fn) {
  const results = new Array(items.length);
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await fn(items[idx], idx);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

async function main() {
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error('❌ Falta ANTHROPIC_API_KEY no .env.');
    process.exit(1);
  }

  const raw = JSON.parse(await readFile(PATHS.raw, 'utf8'));
  console.log(`📥 ${raw.length} anuncios brutos lidos de ${PATHS.raw}`);

  const ranked = normalizeAndRank(raw);
  const top = ranked.slice(0, SETTINGS.topValidated);
  console.log(
    `🏆 Selecionados os ${top.length} mais VALIDADOS (rodando ha mais tempo). ` +
      `Top: ${top[0]?.runningDays ?? 0} dias | corte: ${top[top.length - 1]?.runningDays ?? 0} dias`
  );

  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  const useAI = await probeAI(client);

  console.log(
    useAI
      ? `🤖 Analisando copy com ${SETTINGS.anthropicModel} ...`
      : '🧮 Analisando copy com heuristica local ...'
  );
  let done = 0;
  const analyses = await mapWithConcurrency(top, useAI ? 4 : 14, async (ad, i) => {
    if (!useAI) {
      done++;
      return analyzeHeuristic(ad);
    }
    try {
      const a = await analyzeOne(client, ad, i);
      process.stdout.write(`\r   ${++done}/${top.length} anuncios analisados`);
      return a;
    } catch (err) {
      // Fallback por anuncio: se a IA falhar no meio, usa heuristica.
      process.stdout.write(`\r   ${++done}/${top.length} (#${i + 1} via heuristica: ${err.message?.slice(0, 60)})\n`);
      return analyzeHeuristic(ad);
    }
  });

  const analyzedAds = top.map((ad, i) => {
    const { raw: _omit, ...clean } = ad;
    return { ...clean, ai: analyses[i] };
  });

  // Ordena o dashboard por fit desc, depois por dias no ar.
  analyzedAds.sort((a, b) => b.ai.fitScore - a.ai.fitScore || b.runningDays - a.runningDays);

  const out = {
    generatedAt: new Date().toISOString(),
    product: PRODUCT,
    settings: { country: SETTINGS.country, topValidated: SETTINGS.topValidated, model: SETTINGS.anthropicModel },
    stats: {
      totalRaw: raw.length,
      analyzed: analyzedAds.length,
      avgFit: Math.round(analyzedAds.reduce((s, a) => s + (a.ai.fitScore || 0), 0) / (analyzedAds.length || 1)),
      maxRunningDays: top[0]?.runningDays ?? 0,
    },
    ads: analyzedAds,
  };

  await writeFile(PATHS.analyzed, JSON.stringify(out, null, 2), 'utf8');
  console.log(`\n💾 Analise salva em ${PATHS.analyzed} (fit medio: ${out.stats.avgFit}/100)`);
}

main().catch((err) => {
  console.error('\n❌ Erro na analise:', err?.message || err);
  process.exit(1);
});
