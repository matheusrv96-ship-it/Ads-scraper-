// =============================================================================
// ETAPA 3 - DASHBOARD VISUAL
// Gera report.html: um painel premium (Tailwind) com cards dos anuncios,
// criativo (img/video), copy organizada e box de "Insight da IA".
// Dinamico: busca, ordenacao e filtro por fit no proprio HTML.
// =============================================================================

import { readFile, writeFile } from 'node:fs/promises';
import { PATHS } from './config.js';

function buildHtml(data) {
  // Embute o JSON com seguranca (evita quebrar a tag </script>).
  const json = JSON.stringify(data).replace(/</g, '\\u003c');

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<!-- no-referrer: impede que o Facebook bloqueie o carregamento das midias -->
<meta name="referrer" content="no-referrer" />
<title>Ads Intelligence · Emagrecimento CO</title>
<script src="https://cdn.tailwindcss.com"></script>
<script>
  tailwind.config = {
    theme: {
      extend: {
        fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui'] },
        colors: {
          ink: '#0a0a12',
          panel: 'rgba(255,255,255,0.04)',
        },
      },
    },
  };
</script>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet" />
<style>
  body { background:#06060c; }
  .aurora { background:
      radial-gradient(60% 50% at 15% 0%, rgba(99,102,241,.25), transparent 60%),
      radial-gradient(50% 50% at 90% 10%, rgba(236,72,153,.20), transparent 60%),
      radial-gradient(60% 60% at 50% 100%, rgba(16,185,129,.15), transparent 60%); }
  .glass { background: rgba(255,255,255,.045); backdrop-filter: blur(14px);
           border: 1px solid rgba(255,255,255,.08); }
  .glass:hover { border-color: rgba(255,255,255,.18); transform: translateY(-4px); }
  .glass { transition: transform .25s ease, border-color .25s ease, box-shadow .25s ease; }
  .glass:hover { box-shadow: 0 24px 60px -20px rgba(99,102,241,.35); }
  .clamp { display:-webkit-box; -webkit-line-clamp:6; -webkit-box-orient:vertical; overflow:hidden; }
  .chip { background: rgba(255,255,255,.06); border:1px solid rgba(255,255,255,.08); }
  ::-webkit-scrollbar { height:8px; width:8px; }
  ::-webkit-scrollbar-thumb { background: rgba(255,255,255,.12); border-radius:99px; }
  .ring { background: conic-gradient(var(--c) calc(var(--p)*1%), rgba(255,255,255,.08) 0); }
</style>
</head>
<body class="text-slate-200 font-sans">
<div class="aurora min-h-screen">
  <div class="max-w-7xl mx-auto px-5 py-10">

    <!-- HEADER -->
    <header class="mb-8">
      <div class="flex items-center gap-2 text-xs font-semibold tracking-widest text-indigo-300/80 uppercase mb-3">
        <span class="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
        Competitive Intelligence Engine · Meta Ads Library
      </div>
      <h1 class="text-4xl md:text-5xl font-black tracking-tight text-white">
        Criativos <span class="bg-gradient-to-r from-indigo-400 via-fuchsia-400 to-emerald-400 bg-clip-text text-transparent">Validados</span> · Emagrecimento
      </h1>
      <p id="subtitle" class="mt-3 text-slate-400 max-w-2xl"></p>

      <!-- STATS -->
      <div id="stats" class="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6"></div>
    </header>

    <!-- CONTROLS -->
    <div class="glass rounded-2xl p-4 mb-6 flex flex-col md:flex-row gap-3 md:items-center md:justify-between sticky top-3 z-20">
      <div class="relative flex-1 max-w-md">
        <input id="search" type="text" placeholder="Buscar na copy, anunciante, angulo..."
          class="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm placeholder-slate-500 focus:outline-none focus:border-indigo-400/60" />
        <svg class="w-4 h-4 absolute left-3.5 top-3 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-width="2" d="M21 21l-4.3-4.3m1.3-5.4a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
      </div>
      <div class="flex gap-2 flex-wrap">
        <div id="fitFilter" class="flex gap-1 bg-white/5 rounded-xl p-1"></div>
        <select id="sort" class="bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm focus:outline-none">
          <option value="fit">Ordenar: Fit (maior)</option>
          <option value="days">Ordenar: Dias no ar (validado)</option>
          <option value="page">Ordenar: Anunciante</option>
        </select>
      </div>
    </div>

    <!-- GRID -->
    <div id="grid" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"></div>
    <div id="empty" class="hidden text-center text-slate-500 py-20">Nenhum anuncio encontrado para esse filtro.</div>

    <footer class="text-center text-xs text-slate-600 mt-12 pb-6">
      Gerado por FB Ads Intelligence · dados via Apify · analise por Claude ·
      <span id="gen"></span>
    </footer>
  </div>
</div>

<script id="payload" type="application/json">${json}</script>
<script>
const DATA = JSON.parse(document.getElementById('payload').textContent);
const ads = DATA.ads || [];

const esc = (s) => (s == null ? '' : String(s).replace(/[&<>"']/g, c => (
  {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])));

const fitColor = (s) => s >= 75 ? '#34d399' : s >= 50 ? '#fbbf24' : '#fb7185';
const fitBadge = (label) => ({
  'Alto':'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  'Medio':'bg-amber-500/15 text-amber-300 border-amber-500/30',
  'Bajo':'bg-rose-500/15 text-rose-300 border-rose-500/30',
}[label] || 'bg-white/10 text-slate-300 border-white/10');

// ---- Stats + subtitle -------------------------------------------------------
function renderHeader() {
  const p = DATA.product || {};
  document.getElementById('subtitle').textContent =
    'Oferta: ' + (p.nicho || '') + ' · ' + (p.mercado || '') + ' / ' + (p.idioma || '') +
    '. Os anuncios abaixo sao os mais tempo no ar (validados) e foram pontuados por IA segundo o fit com a sua oferta.';
  document.getElementById('gen').textContent = new Date(DATA.generatedAt || Date.now()).toLocaleString('es-CO');

  const st = DATA.stats || {};
  const cards = [
    ['Anuncios analisados', st.analyzed ?? ads.length, 'indigo'],
    ['Fit medio (IA)', (st.avgFit ?? 0) + '/100', 'fuchsia'],
    ['Mais tempo no ar', (st.maxRunningDays ?? 0) + ' dias', 'emerald'],
    ['Base coletada', st.totalRaw ?? '-', 'sky'],
  ];
  document.getElementById('stats').innerHTML = cards.map(([k,v,c]) => \`
    <div class="glass rounded-2xl p-4">
      <div class="text-2xl font-extrabold text-white">\${esc(v)}</div>
      <div class="text-xs text-slate-400 mt-1">\${esc(k)}</div>
    </div>\`).join('');
}

// ---- Media (img/video) ------------------------------------------------------
function media(ad) {
  if (ad.videos && ad.videos.length) {
    const v = ad.videos[0];
    return \`<video class="w-full h-full object-cover" controls preload="metadata"
      \${v.poster ? 'poster="'+esc(v.poster)+'"' : ''}>
      <source src="\${esc(v.url)}" /></video>\`;
  }
  if (ad.images && ad.images.length) {
    return \`<img class="w-full h-full object-cover" loading="lazy" referrerpolicy="no-referrer"
      src="\${esc(ad.images[0])}" alt="creative" onerror="this.closest('.media').classList.add('noimg')" />\`;
  }
  return '';
}

// ---- Card -------------------------------------------------------------------
function card(ad) {
  const ai = ad.ai || {};
  const c = fitColor(ai.fitScore || 0);
  const gatillos = (ai.gatillos || []).map(g =>
    \`<span class="chip text-[11px] px-2 py-0.5 rounded-full text-slate-300">\${esc(g)}</span>\`).join('');

  return \`
  <article class="glass rounded-3xl overflow-hidden flex flex-col">
    <div class="media relative aspect-[4/3] bg-gradient-to-br from-slate-800 to-slate-900">
      \${media(ad)}
      <div class="noimg-fallback absolute inset-0 hidden items-center justify-center text-slate-600 text-sm">Sem criativo disponivel</div>
      <div class="absolute top-3 left-3 flex gap-2">
        <span class="backdrop-blur bg-black/50 border border-white/10 text-[11px] font-semibold px-2.5 py-1 rounded-full text-emerald-300">
          🕒 \${ad.runningDays} dias no ar
        </span>
        \${ad.isActive ? '<span class="backdrop-blur bg-black/50 border border-white/10 text-[11px] px-2.5 py-1 rounded-full text-slate-200">ativo</span>' : ''}
      </div>
    </div>

    <div class="p-5 flex flex-col gap-4 flex-1">
      <div class="flex items-center justify-between gap-3">
        <div class="min-w-0">
          <div class="font-bold text-white truncate">\${esc(ad.pageName)}</div>
          <div class="text-[11px] text-slate-500">\${esc(ad.cta || 'Sin CTA')}</div>
        </div>
        <span class="shrink-0 text-[11px] font-semibold px-2.5 py-1 rounded-full border \${fitBadge(ai.fitLabel)}">Fit \${esc(ai.fitLabel||'-')}</span>
      </div>

      \${ad.title ? '<div class="text-sm font-semibold text-slate-100">'+esc(ad.title)+'</div>' : ''}

      <div class="text-sm text-slate-300/90 leading-relaxed whitespace-pre-line clamp expandable">\${esc(ad.body) || '<span class=\\'text-slate-500\\'>(anuncio principalmente visual)</span>'}</div>
      \${(ad.body||'').length > 240 ? '<button class="self-start text-xs text-indigo-300 hover:text-indigo-200 -mt-2" onclick="this.previousElementSibling.classList.toggle(\\'clamp\\');this.textContent=this.textContent==\\'Ver mais\\'?\\'Ver menos\\':\\'Ver mais\\'">Ver mais</button>' : ''}

      <!-- INSIGHT DA IA -->
      <div class="mt-auto rounded-2xl p-4 bg-gradient-to-br from-indigo-500/10 to-fuchsia-500/5 border border-indigo-400/20">
        <div class="flex items-center gap-3 mb-3">
          <div class="ring relative w-14 h-14 rounded-full grid place-items-center shrink-0" style="--p:\${ai.fitScore||0};--c:\${c}">
            <div class="absolute inset-1.5 rounded-full bg-[#0b0b16] grid place-items-center">
              <span class="text-sm font-extrabold" style="color:\${c}">\${ai.fitScore||0}</span>
            </div>
          </div>
          <div>
            <div class="text-[10px] uppercase tracking-widest text-indigo-300/80 font-bold">Insight · \${ai._source === 'heuristica' ? 'heurística' : 'IA'}</div>
            <div class="text-sm font-semibold text-white leading-snug">\${esc(ai.anguloDeVenta||'-')}</div>
          </div>
        </div>

        <p class="text-[13px] text-slate-300/90 leading-relaxed mb-3">\${esc(ai.porQueFunciona||'')}</p>

        \${gatillos ? '<div class="flex flex-wrap gap-1.5 mb-3">'+gatillos+'</div>' : ''}

        <div class="grid grid-cols-2 gap-2 text-[11px] mb-3">
          <div class="chip rounded-lg px-2.5 py-1.5"><span class="text-slate-500">Emocao:</span> <span class="text-slate-200">\${esc(ai.emocionPrincipal||'-')}</span></div>
          <div class="chip rounded-lg px-2.5 py-1.5"><span class="text-slate-500">Publico:</span> <span class="text-slate-200">\${esc(ai.publicoObjetivo||'-')}</span></div>
        </div>

        <div class="text-[12px] text-emerald-200/90 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3 py-2">
          <span class="font-bold">💡 Como adaptar:</span> \${esc(ai.comoAdaptar||'-')}
        </div>
      </div>

      \${ad.linkUrl ? '<a href="'+esc(ad.linkUrl)+'" target="_blank" rel="noreferrer" class="text-[11px] text-slate-500 hover:text-slate-300 truncate">🔗 '+esc(ad.linkUrl)+'</a>' : ''}
    </div>
  </article>\`;
}

// ---- Filtro / busca / ordenacao --------------------------------------------
let state = { q:'', fit:'all', sort:'fit' };

function apply() {
  let list = ads.slice();
  if (state.q) {
    const q = state.q.toLowerCase();
    list = list.filter(a =>
      (a.body||'').toLowerCase().includes(q) ||
      (a.pageName||'').toLowerCase().includes(q) ||
      (a.ai?.anguloDeVenta||'').toLowerCase().includes(q) ||
      (a.ai?.gatillos||[]).join(' ').toLowerCase().includes(q));
  }
  if (state.fit !== 'all') list = list.filter(a => (a.ai?.fitLabel) === state.fit);
  list.sort((a,b) =>
    state.sort==='days' ? b.runningDays - a.runningDays :
    state.sort==='page' ? (a.pageName||'').localeCompare(b.pageName||'') :
    (b.ai?.fitScore||0) - (a.ai?.fitScore||0));

  const grid = document.getElementById('grid');
  grid.innerHTML = list.map(card).join('');
  document.getElementById('empty').classList.toggle('hidden', list.length>0);
  // fallback de imagem quebrada
  grid.querySelectorAll('.media.noimg .noimg-fallback').forEach(el=>{el.classList.remove('hidden');el.classList.add('flex')});
}

function renderControls() {
  const wrap = document.getElementById('fitFilter');
  const opts = [['all','Todos'],['Alto','Alto'],['Medio','Medio'],['Bajo','Bajo']];
  wrap.innerHTML = opts.map(([v,l]) =>
    \`<button data-fit="\${v}" class="px-3 py-1.5 rounded-lg text-xs font-semibold \${v==='all'?'bg-white/15 text-white':'text-slate-400 hover:text-white'}">\${l}</button>\`).join('');
  wrap.addEventListener('click', e => {
    const b = e.target.closest('button'); if(!b) return;
    state.fit = b.dataset.fit;
    wrap.querySelectorAll('button').forEach(x=>x.className=x.className.replace('bg-white/15 text-white','text-slate-400 hover:text-white'));
    b.className = b.className.replace('text-slate-400 hover:text-white','bg-white/15 text-white');
    apply();
  });
  document.getElementById('search').addEventListener('input', e => { state.q=e.target.value; apply(); });
  document.getElementById('sort').addEventListener('change', e => { state.sort=e.target.value; apply(); });
}

renderHeader();
renderControls();
apply();
</script>
</body>
</html>`;
}

async function main() {
  const data = JSON.parse(await readFile(PATHS.analyzed, 'utf8'));
  const html = buildHtml(data);
  await writeFile(PATHS.report, html, 'utf8');
  console.log(`📊 Dashboard gerado: ${PATHS.report} (${data.ads?.length || 0} anuncios)`);
}

main().catch((err) => {
  console.error('❌ Erro ao gerar relatorio:', err?.message || err);
  process.exit(1);
});
