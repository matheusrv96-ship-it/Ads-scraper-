// =============================================================================
// Configuracao central do motor de inteligencia competitiva.
// Edite o PRODUCT para recalibrar o score de fit e as palavras-chave.
// =============================================================================

import 'dotenv/config';

// ---- Perfil do produto (usado pela IA para calcular o "fit") ----------------
export const PRODUCT = {
  nome: 'Infoproduto de Emagrecimento (mercado Colombia / espanhol)',
  nicho: 'Saude > Emagrecimento / perda de peso',
  tipo: 'Infoproduto (curso/metodo digital)',
  publico:
    'Majoritariamente mulheres, adultas, que querem emagrecer, perder barriga, ' +
    'acelerar o metabolismo e recuperar autoestima sem dietas radicais nem academia pesada.',
  beneficio:
    'Metodo simples e progressivo para emagrecer em casa, queimar gordura ' +
    '(principalmente abdominal) e manter o resultado a longo prazo.',
  modelo: 'Low/mid ticket, venda direta por anuncio (VSL / pagina de vendas).',
  mercado: 'Colombia',
  idioma: 'Espanhol (es-CO)',
};

// ---- Palavras-chave estrategicas (espanhol, nicho emagrecimento) ------------
// Cobrem dor, mecanismo, desejo e formato de oferta para maximizar a recall.
export const KEYWORDS = [
  'bajar de peso',
  'adelgazar',
  'perder barriga',
  'quemar grasa abdominal',
  'bajar de peso rapido',
  'dieta para adelgazar',
  'metabolismo lento',
  'perder peso sin dieta',
];

// ---- Parametros do pipeline -------------------------------------------------
export const SETTINGS = {
  country: process.env.ADS_COUNTRY || 'CO',
  totalAds: Number(process.env.ADS_TOTAL || 100), // anuncios brutos a coletar
  topValidated: Number(process.env.TOP_VALIDATED || 30), // curadoria final
  port: Number(process.env.PORT || 4321),
  anthropicModel: process.env.ANTHROPIC_MODEL || 'claude-opus-4-8',
  actorId: 'curious_coder/facebook-ads-library-scraper',
};

// ---- Caminhos ---------------------------------------------------------------
export const PATHS = {
  raw: 'data/raw-ads.json',
  analyzed: 'data/analyzed-ads.json',
  report: 'report.html',
};

// =============================================================================
// Construtor de URL da Biblioteca de Anuncios do Facebook.
// O actor curious_coder/facebook-ads-library-scraper aceita uma lista de URLs
// de busca da Ad Library. Aqui geramos uma URL por palavra-chave.
// Parametros:
//   active_status=active  -> so anuncios ATIVOS (essenciais p/ "validados")
//   ad_type=all           -> todos os tipos
//   media_type=all        -> imagem + video
//   country=CO            -> mercado-alvo
//   search_type=keyword_unordered -> busca ampla por palavra-chave
// =============================================================================
export function buildAdLibraryUrl(keyword, country = SETTINGS.country) {
  const params = new URLSearchParams({
    active_status: 'active',
    ad_type: 'all',
    country,
    media_type: 'all',
    q: keyword,
    search_type: 'keyword_unordered',
  });
  return `https://www.facebook.com/ads/library/?${params.toString()}`;
}

// Monta o input do actor da Apify a partir das palavras-chave.
export function buildActorInput() {
  const urls = KEYWORDS.map((kw) => ({
    url: buildAdLibraryUrl(kw),
    method: 'GET',
  }));

  return {
    urls,
    count: SETTINGS.totalAds,
    // Campos auxiliares aceitos pelo actor (defensivo: ignorados se nao existirem)
    'scrapePageAds.activeStatus': 'active',
    scrapeAdDetails: true,
    period: '',
  };
}
