// =============================================================================
// Normalizacao defensiva dos anuncios.
// A Biblioteca de Anuncios (e o actor) retorna campos com nomes variados.
// Aqui extraimos um formato unico e estavel para analise e relatorio.
// =============================================================================

// Converte timestamps (segundos unix, ms unix ou ISO) em ms.
function toMs(value) {
  if (value == null) return null;
  if (typeof value === 'number') {
    // < 10^12 => segundos; senao ms
    return value < 1e12 ? value * 1000 : value;
  }
  const t = Date.parse(value);
  return Number.isNaN(t) ? null : t;
}

function first(...vals) {
  for (const v of vals) {
    if (v !== undefined && v !== null && v !== '') return v;
  }
  return undefined;
}

// Extrai texto de markup/objetos do snapshot.
function textOf(node) {
  if (!node) return undefined;
  if (typeof node === 'string') return node;
  if (node.text) return node.text;
  if (node.markup?.__html) return node.markup.__html.replace(/<[^>]*>/g, ' ').trim();
  return undefined;
}

// Coleta midias (imagens e videos) de varias estruturas possiveis.
function collectMedia(snapshot = {}) {
  const images = [];
  const videos = [];

  const pushImg = (u) => u && !images.includes(u) && images.push(u);
  const pushVid = (v, poster) =>
    v && !videos.some((x) => x.url === v) && videos.push({ url: v, poster: poster || null });

  for (const img of snapshot.images || []) {
    pushImg(first(img.original_image_url, img.resized_image_url, img.url));
  }
  for (const vid of snapshot.videos || []) {
    pushVid(
      first(vid.video_hd_url, vid.video_sd_url, vid.url),
      first(vid.video_preview_image_url, vid.thumbnail_url)
    );
    pushImg(vid.video_preview_image_url);
  }
  for (const card of snapshot.cards || []) {
    pushImg(first(card.original_image_url, card.resized_image_url, card.image_url));
    if (card.video_hd_url || card.video_sd_url) {
      pushVid(first(card.video_hd_url, card.video_sd_url), card.video_preview_image_url);
    }
  }

  return { images, videos };
}

export function normalizeAd(ad) {
  const snapshot = ad.snapshot || ad.snapshotData || {};
  const now = Date.now();

  const startMs = toMs(
    first(ad.startDate, ad.start_date, ad.ad_delivery_start_time, snapshot.start_date, ad.startDateString)
  );
  const endMs = toMs(
    first(ad.endDate, ad.end_date, ad.ad_delivery_stop_time, snapshot.end_date)
  );

  const isActive = first(ad.isActive, ad.is_active, snapshot.is_active);
  const activeBool = isActive === undefined ? !endMs || endMs > now : Boolean(isActive);

  // Tempo de veiculacao em dias (validacao = ha mais tempo no ar).
  const effectiveEnd = activeBool ? now : endMs || now;
  const runningDays = startMs ? Math.max(0, Math.round((effectiveEnd - startMs) / 86_400_000)) : 0;

  const { images, videos } = collectMedia(snapshot);

  const body = first(
    textOf(snapshot.body),
    Array.isArray(ad.ad_creative_bodies) ? ad.ad_creative_bodies[0] : undefined,
    ad.adText,
    ad.text,
    snapshot.caption
  );

  return {
    id: String(first(ad.adArchiveID, ad.ad_archive_id, ad.adid, ad.id, snapshot.ad_archive_id, Math.random())),
    pageName: first(ad.pageName, ad.page_name, snapshot.page_name, snapshot.page_profile_name, 'Anunciante'),
    pageUrl: first(ad.pageProfileUri, snapshot.page_profile_uri, ad.snapshot?.page_profile_uri),
    body: (body || '').trim(),
    title: first(textOf(snapshot.title), snapshot.cards?.[0]?.title, ad.title),
    caption: first(snapshot.caption, snapshot.link_description),
    cta: first(snapshot.cta_text, ad.cta_text, snapshot.cards?.[0]?.cta_text),
    linkUrl: first(snapshot.link_url, snapshot.cards?.[0]?.link_url, ad.link_url),
    images,
    videos,
    startMs,
    endMs,
    isActive: activeBool,
    runningDays,
    platforms: first(ad.publisherPlatform, ad.publisher_platform, snapshot.publisher_platform) || [],
    totalActiveTime: ad.totalActiveTime || ad.collationCount || null,
    raw: ad,
  };
}

// Normaliza, deduplica por id e ordena pelos mais validados (mais dias no ar).
export function normalizeAndRank(rawAds) {
  const seen = new Set();
  const out = [];
  for (const ad of rawAds) {
    const n = normalizeAd(ad);
    if (seen.has(n.id)) continue;
    seen.add(n.id);
    out.push(n);
  }
  out.sort((a, b) => b.runningDays - a.runningDays);
  return out;
}
