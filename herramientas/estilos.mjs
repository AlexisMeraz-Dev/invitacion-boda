// Estilos disponibles. Cada uno cambia colores de la plantilla y usa las imágenes de img/<estilo>/ (las crea estilos.py).
import { readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
export const ESTILOS = {
  cafe: { colores: {}, vista: { letra: '#e9cc84', marco: '#a67c3b' } },
  olivo: {
    vista: { letra: '#e9cc84', marco: '#a68a4b' },
    colores: { '#1e140c': '#161a10', '#3a2a26': '#2d3026', '#4a3222': '#343c22', '#6b4a33': '#4f5a34', '#6f5d55': '#5b6050', '#9c9180': '#939281', '#b4a998': '#aeac9a' },
  },
  noche: {
    // La plata clara se pierde sobre papel y la oscura sobre la foto: cada fondo lleva la suya
    css: `.names .foil,.tag span{background-image:linear-gradient(105deg,#46505f,#8591a1 25%,#566171 50%,#8d98a7 75%,#46505f)}
.mono .foil{background-image:linear-gradient(105deg,#a9b4c2,#f7f9fb 25%,#b9c3cf 50%,#fff 75%,#a9b4c2)}`,
    vista: { letra: '#dfe5ec', marco: '#8b97a8' },
    colores: {
      '#1e140c': '#0a101c', '#3a2a26': '#222a38', '#4a3222': '#1a2640', '#6b4a33': '#2a3a5c', '#6f5d55': '#535d6c', '#9c9180': '#888d96', '#b4a998': '#a4a9b3',
      // dorados a plata
      '#7a5418': '#4d5766', '#8a6420': '#5a6473', '#8c6420': '#5a6473', '#c9a24e': '#97a1af', '#b88a35': '#7c8796', '#b98a37': '#7c8796', '%23b98a37': '%237c8796', '#b8924a': '#76818f',
      '#f7e6ac': '#eef2f6', '#f3dfa0': '#eef2f6', '#e9cf86': '#ccd4de', '#ecd28d': '#ccd4de', '#d9b867': '#aab4c1', '#d8bd7e': '#bcc6d3',
      '#f0dca8': '#e3e9f0', '#e8d6b0': '#dbe2ea', '#f3e6cf': '#eef2f6', '#f4ead6': '#f1f4f8', '#f6ead4': '#eef2f6', '#f1ebe0': '#e8ecf1', '#d9d0c2': '#cdd3db', '#e6d2bd': '#cbd5e2',
      'rgba(184,146,74,.6)': 'rgba(124,135,150,.6)', 'rgba(214,182,110,.25)': 'rgba(190,200,214,.25)', 'rgba(214,182,110,.45)': 'rgba(190,200,214,.45)', 'rgba(90,60,20,.35)': 'rgba(40,50,70,.35)',
    },
  },
};
const propias = Object.fromEntries(Object.keys(ESTILOS).map(e => [e, e === 'cafe' ? new Set() : new Set(readdirSync(join(raiz, 'img', e)))]));
export const imagen = (estilo, archivo) => propias[estilo].has(archivo) ? `img/${estilo}/${archivo}` : `img/${archivo}`;

export function vestir(html, estilo) {
  const { colores, css = '' } = ESTILOS[estilo], usados = new Set();
  const t = html.replace(/%23[0-9a-f]{6}|#[0-9a-f]{6}\b|rgba\([^)]*\)/gi, c => { const n = colores[c.toLowerCase()]; if (n) usados.add(c.toLowerCase()); return n || c; })
    .replace(/(["'(])img\/([\w-]+\.webp)/g, (_, a, f) => a + imagen(estilo, f));
  const faltan = Object.keys(colores).filter(c => !usados.has(c));
  if (faltan.length) throw new Error(`La plantilla cambió: el estilo ${estilo} no encontró ${faltan.join(', ')}`);
  return css ? t.replace('</head>', () => `<style>${css}</style>\n</head>`) : t;
}
