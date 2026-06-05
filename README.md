# 🕵️ FB Ads Intelligence Engine

Motor de **Inteligência Competitiva** que minera a **Biblioteca de Anúncios do Facebook** (via Apify), filtra os criativos **validados** (que rodam há mais tempo = escalados), analisa a copy de cada um com **IA (Claude)** e gera um **dashboard premium** (`report.html`).

Nicho configurado: **Emagrecimento / Colômbia / Espanhol** (edite em `src/config.js`).

---

## ⚙️ Como funciona (pipeline)

```
scrape.js   → minera 100 anúncios na Apify           → data/raw-ads.json
analyze.js  → ranqueia por tempo no ar, pega Top 30,  → data/analyzed-ads.json
              analisa copy com Claude (fit + ângulo)
report.js   → gera o dashboard premium                → report.html
serve.js    → sobe localhost e abre no navegador
```

A "validação" é medida pelo **tempo de veiculação**: anúncios ativos há mais tempo são os que estão dando lucro e foram escalados. A IA pontua o **fit (0-100)** com a sua oferta e explica o **ângulo de venda**.

---

## 🚀 Setup

```bash
npm install
cp .env.example .env      # preencha APIFY_TOKEN e ANTHROPIC_API_KEY
```

### Opção A — Ver o dashboard agora (dados de demonstração)

Não gasta créditos da Apify. Usa anúncios de exemplo realistas e roda a análise de IA de verdade:

```bash
npm run demo     # gera dados demo + analisa com IA + monta o report.html
npm run serve    # abre http://localhost:4321 no navegador
```

### Opção B — Rodar de verdade (Apify + IA)

```bash
npm run all      # scrape → analyze → report → serve
```

Ou passo a passo: `npm run scrape`, `npm run analyze`, `npm run report`, `npm run serve`.

---

## 🎛️ Personalização

Tudo em **`src/config.js`**:

- `PRODUCT` — descrição da sua oferta (calibra o score de fit da IA).
- `KEYWORDS` — palavras-chave estratégicas da busca.
- `SETTINGS` — país (`ADS_COUNTRY`), volume (`ADS_TOTAL`), curadoria (`TOP_VALIDATED`), modelo de IA, porta.

Variáveis de ambiente equivalentes estão no `.env.example`.

---

## 🧱 Stack

- **Node.js** (ESM) — scripts do pipeline.
- **apify-client** — actor `curious_coder/facebook-ads-library-scraper`.
- **@anthropic-ai/sdk** — análise de copy com `claude-opus-4-8` (saída estruturada + prompt caching).
- **Tailwind CSS** (CDN) — dashboard dinâmico e responsivo.

> O dashboard usa `<meta name="referrer" content="no-referrer">` para que as mídias do Facebook carreguem sem bloqueio.

---

## 📁 Saídas

| Arquivo | O que é |
|---|---|
| `data/raw-ads.json` | Anúncios brutos coletados (referência). |
| `data/analyzed-ads.json` | Top validados + análise da IA. |
| `report.html` | Dashboard final. |
