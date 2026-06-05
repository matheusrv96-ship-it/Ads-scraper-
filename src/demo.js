// =============================================================================
// DEMO - dados de exemplo realistas (nicho emagrecimento, Colombia/espanhol).
// Gera data/raw-ads.json no MESMO formato do actor da Apify, para voce
// visualizar/validar o dashboard sem gastar creditos. O pipeline real
// (npm run scrape) sobrescreve este arquivo com dados de verdade.
// =============================================================================

import { writeFile, mkdir } from 'node:fs/promises';
import { PATHS } from './config.js';

const DAY = 86_400; // segundos
const now = Math.floor(Date.now() / 1000);
const daysAgo = (d) => now - d * DAY;

const U = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=80`;

// runningDays controlado via startDate para que a ordenacao por "validados" faca sentido.
const ADS = [
  {
    page: 'Método Vientre Plano',
    days: 214,
    title: 'El método de las mujeres que bajaron 12 kilos',
    body: `😱 Si tienes más de 35 y la barriga no baja ni con dieta… esto es para ti.\n\nDescubrí un método casero de 15 minutos al día que activa el metabolismo "dormido" y quema la grasa abdominal sin pasar hambre ni ir al gimnasio.\n\n✅ Sin dietas locas\n✅ Sin rebote\n✅ Resultados desde la 2da semana\n\nMás de 8.400 mujeres en Colombia ya lo están usando. 👇`,
    cta: 'Más información',
    img: U('photo-1518611012118-696072aa579a'),
  },
  {
    page: 'Reto Quema Grasa 21D',
    days: 187,
    title: '21 días para volver a usar ese jean',
    body: `¿Cuántas veces dijiste "el lunes empiezo"? 🙈\n\nEste reto de 21 días está diseñado para mujeres ocupadas que quieren bajar de peso desde casa, sin equipos y con solo 20 min al día.\n\nLa Dra. Mariana lo explica todo en el video gratuito 👉`,
    cta: 'Ver más',
    video: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    poster: U('photo-1571019613454-1cb2f99b2d8b'),
  },
  {
    page: 'Nutrióloga Carolina',
    days: 156,
    title: 'El "error" que te hace acumular grasa',
    body: `El 90% de las mujeres comete este error al desayunar y por eso no logra adelgazar 🍞\n\nEn esta guía gratuita te muestro qué comer para acelerar el metabolismo después de los 40.`,
    cta: 'Descargar',
    img: U('photo-1490645935967-10de6ba17061'),
  },
  {
    page: 'Cuerpo Fit en Casa',
    days: 132,
    title: 'Adelgaza sin matarte en el gym',
    body: `No necesitas correr 1 hora ni dejar de comer 🙌\n\nTe enseño la rutina de 10 minutos que está transformando a miles de mujeres colombianas. Empieza hoy mismo.`,
    cta: 'Comprar ahora',
    img: U('photo-1512290923902-8a9f81dc236c'),
  },
  {
    page: 'Plan Keto Latino',
    days: 119,
    title: 'Keto hecho para el paladar latino',
    body: `Arepa, sancocho y aún así bajar de peso 🤯\n\nEl plan keto adaptado a la comida colombiana. Menús de 4 semanas + lista de mercado.`,
    cta: 'Más información',
    img: U('photo-1576678927484-cc907957088c'),
  },
  {
    page: 'Detox Metabólico',
    days: 98,
    title: 'Tu metabolismo está dormido',
    body: `Si después de los 40 sientes que "todo lo que comes se te pega"… tu metabolismo está lento 🔥\n\nEste protocolo de 7 días lo reactiva de forma natural.`,
    cta: 'Ver más',
    img: U('photo-1490818387583-1baba5e638af'),
  },
  {
    page: 'Mujeres Fuertes CO',
    days: 84,
    title: 'De talla 14 a talla 8',
    body: `Marcela tiene 3 hijos y bajó 9 kilos en 2 meses desde su casa 🏡\n\nMira cómo lo hizo sin dietas extremas. Testimonio real 👇`,
    cta: 'Ver más',
    img: U('photo-1434596922112-19c563067271'),
  },
  {
    page: 'Vientre Plano Express',
    days: 71,
    title: '3 alimentos que desinflaman',
    body: `Estos 3 alimentos que tienes en tu cocina desinflaman el abdomen en días 🥒\n\nDescarga la guía gratis y empieza hoy.`,
    cta: 'Descargar',
    img: U('photo-1505253758473-96b7015fcd40'),
  },
  {
    page: 'Reto Bikini 2026',
    days: 63,
    title: 'Lista para el verano',
    body: `Faltan semanas para diciembre ☀️ ¿Vas a llegar como el año pasado?\n\nÚnete al reto y baja esos kilitos que te molestan.`,
    cta: 'Registrarme',
    img: U('photo-1538805060514-97d9cc17730c'),
  },
  {
    page: 'Hábitos Saludables',
    days: 47,
    title: 'No es fuerza de voluntad',
    body: `Si vives a dieta y no bajas, no es tu culpa 💔\n\nEs cuestión de hábitos, no de sufrimiento. Te muestro el sistema completo.`,
    cta: 'Más información',
    img: U('photo-1466637574441-749b8f19452f'),
  },
  {
    page: 'Quema Grasa Nocturna',
    days: 35,
    title: 'Quema grasa mientras duermes',
    body: `Lo que haces 30 min antes de dormir decide si quemas o acumulas grasa 😴🔥\n\nMira el ritual nocturno que están usando miles de mujeres.`,
    cta: 'Ver video',
    img: U('photo-1559757148-5c350d0d3c56'),
  },
  {
    page: 'Café Verde Adelgazante',
    days: 28,
    title: 'El secreto está en el café',
    body: `Un cambio simple en tu café de la mañana ☕ puede acelerar tu pérdida de peso.\n\nDescubre la receta paso a paso.`,
    cta: 'Comprar ahora',
    img: U('photo-1447933601403-0c6688de566e'),
  },
  {
    page: 'Pilates en Casa',
    days: 19,
    title: 'Tonifica sin impacto',
    body: `Pilates de bajo impacto ideal para mujeres que recién empiezan 🧘‍♀️\n\nFortalece el core y reduce cintura desde casa.`,
    cta: 'Empezar',
    img: U('photo-1518310383802-640c2de311b2'),
  },
  {
    page: 'Transformación 60 Días',
    days: 12,
    title: 'Tu mejor versión en 60 días',
    body: `Un acompañamiento completo: rutinas, alimentación y comunidad 💪\n\nNo estás sola. Empieza tu transformación hoy.`,
    cta: 'Quiero entrar',
    img: U('photo-1483721310020-03333e577078'),
  },
];

function toActorItem(a, i) {
  const start = daysAgo(a.days);
  const snapshot = {
    page_name: a.page,
    body: { text: a.body },
    title: a.title,
    cta_text: a.cta,
    link_url: 'https://oferta-ejemplo.com/vsl?utm=adlib',
    images: a.img ? [{ original_image_url: a.img, resized_image_url: a.img }] : [],
    videos: a.video ? [{ video_hd_url: a.video, video_preview_image_url: a.poster }] : [],
  };
  return {
    adArchiveID: `demo-${1000 + i}`,
    pageName: a.page,
    isActive: true,
    startDate: start,
    endDate: null,
    publisherPlatform: ['FACEBOOK', 'INSTAGRAM'],
    snapshot,
  };
}

async function main() {
  const items = ADS.map(toActorItem);
  await mkdir('data', { recursive: true });
  await writeFile(PATHS.raw, JSON.stringify(items, null, 2), 'utf8');
  console.log(`🧪 Demo: ${items.length} anuncios de exemplo gravados em ${PATHS.raw}`);
  console.log('   Agora rode: npm run analyze && npm run report && npm run serve');
}

main();
