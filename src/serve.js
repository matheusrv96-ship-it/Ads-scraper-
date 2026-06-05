// =============================================================================
// ETAPA 4 - SERVIR + ABRIR
// Sobe um servidor local e abre report.html no navegador (localhost).
// =============================================================================

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import open from 'open';
import { SETTINGS, PATHS } from './config.js';

const TYPES = { '.html': 'text/html; charset=utf-8', '.json': 'application/json' };

const server = createServer(async (req, res) => {
  try {
    const file = req.url === '/' || req.url === '' ? PATHS.report : '.' + req.url.split('?')[0];
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404).end('Not found');
  }
});

server.listen(SETTINGS.port, async () => {
  const url = `http://localhost:${SETTINGS.port}`;
  console.log(`🚀 Dashboard no ar: ${url}`);
  console.log('   (Ctrl+C para encerrar)');
  try {
    await open(url); // abre no navegador padrao
  } catch {
    console.log('   Abra manualmente o link acima no seu navegador.');
  }
});
