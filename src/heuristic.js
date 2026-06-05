// =============================================================================
// Analisador heuristico (fallback, custo zero).
// Usado quando a IA (Claude) nao esta disponivel (sem chave/credito/rede).
// Faz uma analise real da copy por deteccao de gatilhos de copywriting,
// estima o angulo de venda, a emocao e um score de fit. Em espanhol.
// =============================================================================

const norm = (s) => (s || '').toLowerCase();

// Dicionarios de sinais (espanhol, nicho emagrecimento).
const SIGNALS = {
  pruebaSocial: ['mujeres', 'miles', 'testimonio', 'ya lo', 'usando', 'comunidad', 'personas', 'clientas', /\d[\d.\s]*(mil|\.000)/],
  autoridad: ['dra', 'dra.', 'doctora', 'nutri', 'nutrióloga', 'nutriologa', 'experto', 'método', 'metodo', 'protocolo', 'científ', 'cientif'],
  urgencia: ['hoy', 'ahora', 'ya', 'último', 'ultimo', 'faltan', 'quedan', 'antes de', 'empieza hoy'],
  dolor: ['no baja', 'no logra', 'no bajas', 'culpa', 'error', 'fuerza de voluntad', 'cansad', 'rebote', 'se te pega', 'molest', 'a dieta y'],
  facilidad: ['sin gym', 'sin gimnasio', 'sin dieta', 'desde casa', 'en casa', 'min al día', 'minutos', '15 min', '10 min', '20 min', 'sin pasar hambre', 'bajo impacto'],
  transformacion: ['kilos', 'kilo', 'talla', 'bajó', 'bajo de peso', 'bajar de peso', 'adelgaz', 'quema', 'vientre', 'cintura', 'transformación', 'transformacion'],
  curiosidad: ['secreto', 'el "error"', 'lo que haces', 'descubr', 'el método de', 'truco', 'esto es para ti'],
  especificidad: [/\d+\s*d[ií]as/, /\d+\s*kilos?/, /\d+\s*min/, /talla\s*\d+/, /\d{2,}/],
  oferta: ['comprar', 'registr', 'descargar', 'únete', 'unete', 'quiero', 'empezar', 'reto', 'guía', 'guia', 'plan', 'menú', 'menu'],
};

function hits(text, list) {
  let n = 0;
  for (const p of list) {
    if (p instanceof RegExp) { if (p.test(text)) n++; }
    else if (text.includes(p)) n++;
  }
  return n;
}

const LABELS = {
  pruebaSocial: 'Prueba social',
  autoridad: 'Autoridad',
  urgencia: 'Urgencia / escasez',
  dolor: 'Dolor / identificación',
  facilidad: 'Anti-esfuerzo',
  transformacion: 'Promesa de transformación',
  curiosidad: 'Curiosidad / loop abierto',
  especificidad: 'Especificidad (números)',
  oferta: 'Llamado a la acción claro',
};

export function analyzeHeuristic(ad) {
  const text = norm(`${ad.title || ''}\n${ad.body || ''}\n${ad.cta || ''}`);
  const score = {};
  for (const k of Object.keys(SIGNALS)) score[k] = hits(text, SIGNALS[k]);

  // Gatilhos detectados (ordenados por intensidade).
  const gatillos = Object.keys(score)
    .filter((k) => score[k] > 0)
    .sort((a, b) => score[b] - score[a])
    .map((k) => LABELS[k]);

  // Angulo de venda dominante.
  let anguloDeVenta;
  if (score.autoridad >= 2) anguloDeVenta = 'Autoridad / método con respaldo experto';
  else if (score.pruebaSocial >= 2 && score.transformacion >= 1) anguloDeVenta = 'Prueba social + transformación (antes/después)';
  else if (score.curiosidad >= 1 && score.dolor >= 1) anguloDeVenta = 'Curiosidad + identificación con el dolor';
  else if (score.facilidad >= 2) anguloDeVenta = 'Anti-esfuerzo: resultados sin dieta ni gimnasio';
  else if (score.urgencia >= 1) anguloDeVenta = 'Urgencia / reto por tiempo limitado';
  else if (score.transformacion >= 1) anguloDeVenta = 'Promesa directa de transformación';
  else anguloDeVenta = 'Oferta directa de producto';

  // Emocao principal.
  let emocionPrincipal = 'Esperanza / deseo de cambio';
  if (score.dolor >= 2) emocionPrincipal = 'Frustración / vergüenza con el cuerpo';
  else if (score.urgencia >= 2) emocionPrincipal = 'Urgencia / miedo a quedarse atrás';
  else if (score.curiosidad >= 1) emocionPrincipal = 'Curiosidad';

  // Publico objetivo inferido.
  const after40 = /40|35|después de los|despues de los|madre|hijos/.test(text);
  const publicoObjetivo = after40
    ? 'Mujeres 35-50, posiblemente madres, frustradas con dietas previas'
    : 'Mujeres adultas que quieren bajar de peso desde casa';

  // Score de fit: mesmo nicho/publico/oferta => base media-alta; modula por qualidade.
  let fit = 50;
  fit += Math.min(11, gatillos.length * 1.8); // riqueza persuasiva
  fit += score.transformacion >= 1 ? 6 : 0; // promessa clara de emagrecimento
  fit += score.oferta >= 1 ? 4 : 0; // CTA/oferta clara
  fit += score.pruebaSocial >= 1 ? 4 : 0;
  fit += score.especificidad >= 1 ? 3 : 0;
  fit += ad.videos?.length ? 3 : 0; // criativo em video costuma escalar
  fit += Math.min(5, Math.round((ad.runningDays || 0) / 45)); // validacao no tempo
  fit += (ad.body || '').length > 220 ? 2 : 0;
  fit = Math.max(38, Math.min(94, Math.round(fit)));

  const fitLabel = fit >= 75 ? 'Alto' : fit >= 55 ? 'Medio' : 'Bajo';

  const porQueFunciona =
    `Combina ${gatillos.slice(0, 3).join(', ').toLowerCase() || 'una oferta directa'} y lleva ${ad.runningDays} días activo, ` +
    `señal de que ya fue validado/escalado. ${score.dolor ? 'Ataca el dolor antes de prometer la solución, ' : ''}` +
    `${score.facilidad ? 'baja la fricción ("sin dieta / desde casa") ' : ''}` +
    `y dirige a una acción concreta (${ad.cta || 'CTA'}).`;

  const comoAdaptar =
    `Reutiliza el ángulo "${anguloDeVenta}" para tu infoproducto: ` +
    `${score.pruebaSocial ? 'abre con un testimonio real de una clienta colombiana, ' : 'abre identificando el dolor de tu avatar, '}` +
    `promete el mecanismo simple (15 min/día desde casa) y cierra con un CTA hacia tu VSL.`;

  return {
    fitScore: fit,
    fitLabel,
    anguloDeVenta,
    porQueFunciona,
    gatillos: gatillos.length ? gatillos : ['Oferta directa'],
    emocionPrincipal,
    publicoObjetivo,
    comoAdaptar,
    _source: 'heuristica',
  };
}
