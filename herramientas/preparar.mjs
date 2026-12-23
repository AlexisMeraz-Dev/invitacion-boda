// Revisa una boda, ajusta su foto y crea la imagen que se ve al mandar el enlace por WhatsApp.
// Uso: node herramientas/preparar.mjs renata-y-emilio      (necesita Playwright con Chromium)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { leer } from './cliente.mjs';
import { ESTILOS, imagen } from './estilos.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..'), base = process.env.CLIENTES_DIR || join(raiz, 'clientes'), sitio = process.argv[2];
if (!sitio) { console.error('Falta el nombre de la carpeta, ej. node herramientas/preparar.mjs renata-y-emilio'); process.exit(1); }
const c = leer(base, sitio);
if (c.mal.length) { console.error(`${sitio}:\n` + c.mal.map(m => `  - ${m}`).join('\n')); process.exit(1); }

const { chromium } = createRequire(import.meta.url)('playwright');
const uri = f => `data:image/${{ '.jpg': 'jpeg', '.jpeg': 'jpeg' }[extname(f)] || extname(f).slice(1)};base64,${readFileSync(f).toString('base64')}`;
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const { letra, marco } = ESTILOS[c.estilo].vista;
const b = await chromium.launch();
try {
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  // Foto: endereza, reduce y quita los datos ocultos (como la ubicación donde se tomó)
  const foto = await p.evaluate(async src => {
    const i = new Image(); i.src = src; await i.decode();
    const e = Math.min(1, 1600 / Math.max(i.naturalWidth, i.naturalHeight)), l = document.createElement('canvas');
    l.width = Math.round(i.naturalWidth * e); l.height = Math.round(i.naturalHeight * e);
    const x = l.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, l.width, l.height);
    return { ancho: i.naturalWidth, alto: i.naturalHeight, datos: l.toDataURL('image/webp', .8).split(',')[1] };
  }, uri(c.foto)).catch(() => { throw new Error('No se pudo abrir la foto. Si es de iPhone (HEIC), expórtala como JPG.'); });
  if (foto.alto < 1100) console.warn(`Aviso: la foto mide ${foto.ancho} × ${foto.alto}; puede verse borrosa. Pide la original.`);
  if (foto.ancho > foto.alto) console.warn('Aviso: la foto es horizontal y se recortará a los lados. Revisa cómo queda.');

  await p.setContent(`<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Great+Vibes&family=Cormorant+SC:wght@600&display=block">
    <style>body{margin:0;width:1200px;height:630px;background:url(${uri(join(raiz, imagen(c.estilo, 'terciopelo.webp')))}) center/cover;display:flex;flex-direction:column;align-items:center;justify-content:center;color:${letra}}
    body::after{content:"";position:absolute;inset:22px;border:2px solid ${marco}}img{width:195px;filter:drop-shadow(0 12px 18px #000a)}
    #n{font:140px/1.25 "Great Vibes";white-space:nowrap;padding:0 30px}#f{font:600 36px "Cormorant SC";letter-spacing:.12em;margin-top:26px}</style>
    <img src="${uri(join(raiz, imagen(c.estilo, 'sello.webp')))}"><div id="n">${esc(c.datos.novia)} &amp; ${esc(c.datos.novio)}</div><div id="f">${c.datos.fecha.toLowerCase().replace(/ [a-z]/, s => s.toUpperCase())}</div>`, { waitUntil: 'load', timeout: 20000 });
  const letras = await p.evaluate(async () => {
    const r = await Promise.all([document.fonts.load('140px "Great Vibes"'), document.fonts.load('600 36px "Cormorant SC"')]);
    const n = document.getElementById('n'); let t = 140; while (n.offsetWidth > 1100 && t > 40) n.style.fontSize = --t + 'px';
    return r.every(x => x.length);
  });
  if (!letras) throw new Error('No se pudieron cargar las letras de la imagen de WhatsApp. Revisa la conexión e intenta de nuevo.');
  const vista = await p.screenshot({ type: 'jpeg', quality: 86 });

  const listo = join(c.dir, 'listo'); mkdirSync(listo, { recursive: true });
  writeFileSync(join(listo, 'foto.webp'), Buffer.from(foto.datos, 'base64'));
  writeFileSync(join(listo, 'vista-previa.jpg'), vista);
  writeFileSync(join(listo, 'huella.txt'), c.huella + '\n');
  const v = c.datos, si = (t, x) => x ? `${t}: ${x}\n` : '', pareja = (a, b) => [a, b].filter(Boolean).join(' y ');
  writeFileSync(join(listo, 'resumen.txt'), `Hola. Estos son los datos de su invitación. Revísenlos con calma, porque con ellos la armamos:

Nombres: ${v.novia} y ${v.novio}
${si('Padres de ' + v.novia, pareja(v.padreNovia, v.madreNovia))}${si('Padres de ' + v.novio, pareja(v.padreNovio, v.madreNovio))}Fecha: ${c.fechaLarga}
Ceremonia: ${v.lugarCeremonia}, ${v.horaCeremonia}
${v.mapaCeremonia}
Recepción: ${v.lugarRecepcion}, ${v.horaRecepcion}
${v.mapaRecepcion}
Ciudad: ${v.ciudad}
${si('Velación', v.padVelacion)}${si('Anillos', v.padAnillos)}${si('Arras', v.padArras)}${si('Lazo', v.padLazo)}${si('Vestimenta', [v.vestimenta, v.vestimentaNota].filter(Boolean).join('. '))}${si('Regalos', [v.regalos, v.regalosNota, v.regalosLink].filter(Boolean).join('. '))}Confirmar a más tardar: ${v.fechaLimite}
Lugares en total: ${c.evento.tope}

Si todo está bien, respondan "datos correctos". Lo que no aparece aquí no saldrá en la invitación.
`);
  console.log(`Listo: ${sitio}\n  ${c.evento.nombre}, ${c.fechaLarga}, ${c.datos.horaCeremonia}\n  Resumen para el cliente: listo/resumen.txt\n  Confirmar hasta el ${c.datos.fechaLimite}, ${c.evento.tope} lugares`);
} catch (e) { console.error(e.message); process.exitCode = 1; } finally { await b.close(); }
