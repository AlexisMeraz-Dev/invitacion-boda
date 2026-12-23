// Arma dist/<boda>/ para cada carpeta de clientes/. Lo llama publicar.sh.
// Uso: node herramientas/armar.mjs https://midominio.com
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { carpetas, leer } from './cliente.mjs';
import { ESTILOS, vestir } from './estilos.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const base = process.env.CLIENTES_DIR || join(raiz, 'clientes'), dist = process.env.DIST_DIR || join(raiz, 'dist'), url = process.argv[2];
const html = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const js = v => JSON.stringify(v, null, 2).replace(/</g, '\\u003c');
const plantilla = readFileSync(join(raiz, 'index.html'), 'utf8'), panel = readFileSync(join(raiz, 'anfitrion.html'), 'utf8');

// Cada cambio debe encontrar justo lo que busca; si la plantilla cambió, se avisa en vez de publicar algo a medias
const cambiar = (texto, pares) => pares.reduce((t, [busca, pon]) => {
  if (!(typeof busca === 'string' ? t.includes(busca) : busca.test(t))) throw new Error(`La plantilla cambió: no se encontró ${busca}`);
  return t.replace(busca, () => pon);
}, texto);
const rutas = t => t.replace(/(["'(])(img|lib)\//g, '$1../$2/');

const bodas = carpetas(base).map(sitio => {
  const c = leer(base, sitio);
  if (!c.mal.length) {
    const listo = f => join(c.dir, 'listo', f);
    if (!['foto.webp', 'vista-previa.jpg', 'huella.txt'].every(f => existsSync(listo(f))) || readFileSync(listo('huella.txt'), 'utf8').trim() !== c.huella)
      c.mal.push(`la foto o la imagen de WhatsApp no están al día; corre: node herramientas/preparar.mjs ${sitio}`);
  }
  return { sitio, ...c };
});
const malas = bodas.filter(b => b.mal.length);
if (malas.length) {
  for (const b of malas) console.error(`\n${b.sitio}:\n` + b.mal.map(m => `  - ${m}`).join('\n'));
  console.error('\nNo se publicó nada.'); process.exit(1);
}

// Una demo por estilo, para que el cliente elija
for (const estilo of Object.keys(ESTILOS).filter(e => e !== 'cafe')) {
  const sale = join(dist, `demo-${estilo}`); mkdirSync(sale, { recursive: true });
  writeFileSync(join(sale, 'index.html'), cambiar(rutas(vestir(plantilla, estilo)), [
    ['</title>', '</title>\n<meta name="robots" content="noindex">'], ['musica: "musica.mp3"', 'musica: "../musica.mp3"'],
    [/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${url}/demo-${estilo}/">`],
    [/<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${url}/img/vista-previa.jpg">`],
  ]));
}

for (const { sitio, dir, datos, estilo, encuadre, musica, fechaLarga, evento, dia } of bodas) {
  const sale = join(dist, sitio), titulo = html(`${datos.novia} & ${datos.novio} · Nuestra boda`), desc = `${fechaLarga}. Toca para abrir tu invitación.`;
  mkdirSync(sale, { recursive: true });
  writeFileSync(join(sale, 'index.html'), cambiar(rutas(vestir(plantilla, estilo)), [
    [/<title>.*?<\/title>/, `<title>${titulo}</title>\n<meta name="robots" content="noindex">`],
    [/<meta name="description" content="[^"]*">/, `<meta name="description" content="${desc}">`],
    [/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${titulo}">`],
    [/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${desc}">`],
    [/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${url}/${sitio}/">`],
    [/<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${url}/${sitio}/vista-previa.jpg">`],
    ['url(../img/foto-ejemplo.webp) center 40%/cover', `url(foto.webp) center ${encuadre}%/cover`],
    [/const DATOS = \{[\s\S]*?\n\};/, `const DATOS = ${js(datos)};`],
  ]));
  writeFileSync(join(sale, 'anfitrion.html'), cambiar(rutas(panel), [["const SITIO = '', EVENTO = null;", `const SITIO = ${js(sitio)}, EVENTO = ${js(evento)};`]]));
  for (const f of ['foto.webp', 'vista-previa.jpg']) copyFileSync(join(dir, 'listo', f), join(sale, f));
  if (musica === 'propia') copyFileSync(join(dir, 'musica.mp3'), join(sale, 'musica.mp3'));
  console.log(`  ${url}/${sitio}/`);
  if (Date.now() - Date.parse(dia) > 30 * 864e5) console.warn(`  Aviso: la boda ${sitio} fue hace más de 30 días. Borra su carpeta para quitar sus nombres y su foto.`);
}
console.log(`Bodas armadas: ${bodas.length}`);
