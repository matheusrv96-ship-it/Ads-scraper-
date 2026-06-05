// =============================================================================
// ETAPA 1 - SCRAPING
// Roda o actor curious_coder/facebook-ads-library-scraper na Apify e salva
// os anuncios brutos em data/raw-ads.json.
// =============================================================================

import 'dotenv/config';
import { writeFile, mkdir } from 'node:fs/promises';
import { ApifyClient } from 'apify-client';
import { SETTINGS, KEYWORDS, PATHS, buildActorInput } from './config.js';

async function main() {
  const token = process.env.APIFY_TOKEN;
  if (!token) {
    console.error('❌ Falta APIFY_TOKEN no .env. Copie .env.example para .env e preencha.');
    process.exit(1);
  }

  const client = new ApifyClient({ token });
  const input = buildActorInput();

  console.log('🔎 Minerando a Biblioteca de Anuncios do Facebook via Apify');
  console.log(`   Actor:      ${SETTINGS.actorId}`);
  console.log(`   Pais:       ${SETTINGS.country}`);
  console.log(`   Palavras:   ${KEYWORDS.join(', ')}`);
  console.log(`   Alvo:       ${SETTINGS.totalAds} anuncios\n`);
  console.log('⏳ Rodando o actor (pode levar alguns minutos)...');

  // Dispara o actor e aguarda terminar.
  const run = await client.actor(SETTINGS.actorId).call(input, {
    // tempo maximo de espera (s); ajuste se sua busca for grande
    waitSecs: 600,
  });

  // Coleta os itens do dataset gerado.
  const { items } = await client.dataset(run.defaultDatasetId).listItems();
  console.log(`\n✅ ${items.length} anuncios coletados.`);

  await mkdir('data', { recursive: true });
  await writeFile(PATHS.raw, JSON.stringify(items, null, 2), 'utf8');
  console.log(`💾 Dados brutos salvos em ${PATHS.raw}`);

  if (items.length === 0) {
    console.warn(
      '\n⚠️  Nenhum anuncio retornado. Tente: outras palavras-chave, ' +
        'outro pais, ou verifique seus creditos/limites na Apify.'
    );
  }
}

main().catch((err) => {
  console.error('\n❌ Erro no scraping:', err?.message || err);
  process.exit(1);
});
