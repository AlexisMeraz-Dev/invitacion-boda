// Lee y revisa los datos de una boda. Lo usan armar.mjs y preparar.mjs.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { ESTILOS } from './estilos.mjs';

const OBLIGATORIOS = ['novia', 'novio', 'fecha', 'horaCeremonia', 'horaRecepcion', 'lugarCeremonia', 'mapaCeremonia', 'lugarRecepcion', 'mapaRecepcion', 'ciudad', 'confirmarAntes'];
const OPCIONALES = ['padreNovia', 'madreNovia', 'padreNovio', 'madreNovio', 'padVelacion', 'padAnillos', 'padArras', 'padLazo', 'vestimenta', 'vestimentaNota', 'regalos', 'regalosNota', 'regalosLink'];
const OTROS = ['zonaHoraria', 'lugares', 'musica', 'fotoEncuadre', 'estilo'];
const RESERVADOS = ['img', 'api', 'anfitrion', 'estudio', 'entrada', 'functions', 'lib', 'demo-olivo', 'demo-noche'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

const esFecha = s => /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
const esHora = s => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
const esEnlace = s => { try { return new URL(s).protocol === 'https:'; } catch { return false; } };
const hora = s => { const [h, m] = s.split(':'); return `${h % 12 || 12}:${m} ${h < 12 ? 'a' : 'p'}. m.`; };
const partes = s => { const [a, m, d] = s.split('-'); return { a, d: +d, mes: MESES[m - 1] }; };
const desfase = (fecha, zona) => { // ej. -06:00
  const z = new Intl.DateTimeFormat('en', { timeZone: zona, timeZoneName: 'longOffset' }).formatToParts(new Date(fecha + 'T18:00Z')).find(p => p.type === 'timeZoneName').value.slice(3);
  return z || '+00:00';
};
const y = s => /^(i|í|hi(?![aeou]))/i.test(s) ? 'e' : 'y';

export const carpetas = base => existsSync(base) ? readdirSync(base, { withFileTypes: true }).filter(c => c.isDirectory() && !/^[_.]/.test(c.name)).map(c => c.name).sort() : [];

export function leer(base, sitio) {
  const dir = join(base, sitio), mal = [];
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(sitio) || sitio.length > 40) mal.push('el nombre de la carpeta solo lleva minúsculas, números y guiones, hasta 40 letras');
  if (RESERVADOS.includes(sitio)) mal.push(`"${sitio}" es un nombre reservado`);
  let d;
  try { d = JSON.parse(readFileSync(join(dir, 'datos.json'), 'utf8')); } catch (e) { return { mal: [...mal, `no se pudo leer datos.json (${e.message})`] }; }
  for (const k of Object.keys(d)) {
    if (![...OBLIGATORIOS, ...OPCIONALES, ...OTROS].includes(k)) mal.push(`"${k}" no es un dato conocido; revisa cómo está escrito`);
    else if (!OTROS.includes(k)) { if (typeof d[k] !== 'string') mal.push(`"${k}" debe ir entre comillas`); else d[k] = d[k].trim(); }
  }
  for (const k of OBLIGATORIOS) if (!d[k]) mal.push(`falta "${k}"`);
  for (const k of ['fecha', 'confirmarAntes']) if (d[k] && !esFecha(d[k])) mal.push(`"${k}" debe ser una fecha como 2027-10-16`);
  for (const k of ['horaCeremonia', 'horaRecepcion']) if (d[k] && !esHora(d[k])) mal.push(`"${k}" debe ser una hora como 17:00`);
  for (const k of ['mapaCeremonia', 'mapaRecepcion', 'regalosLink']) if (d[k] && !esEnlace(d[k])) mal.push(`"${k}" debe ser un enlace completo con https://`);
  if (esFecha(d.fecha) && esFecha(d.confirmarAntes) && d.confirmarAntes >= d.fecha) mal.push('"confirmarAntes" debe ser anterior a la boda');
  if (!Number.isInteger(d.lugares) || d.lugares < 1 || d.lugares > 2000) mal.push('"lugares" debe ser un número entre 1 y 2000, sin comillas');
  const zona = d.zonaHoraria || 'America/Mexico_City';
  try { new Intl.DateTimeFormat('es', { timeZone: zona }); } catch { mal.push(`"zonaHoraria" no existe: ${zona}`); }
  const musica = d.musica || 'canon';
  if (!['canon', 'propia', 'ninguna'].includes(musica)) mal.push('"musica" debe ser canon, propia o ninguna');
  if (musica === 'propia' && !existsSync(join(dir, 'musica.mp3'))) mal.push('falta el archivo musica.mp3');
  const encuadre = d.fotoEncuadre ?? 40;
  if (typeof encuadre !== 'number' || encuadre < 0 || encuadre > 100) mal.push('"fotoEncuadre" debe ser un número de 0 a 100');
  const estilo = d.estilo || 'cafe';
  if (!Object.hasOwn(ESTILOS, estilo)) mal.push(`"estilo" debe ser ${Object.keys(ESTILOS).join(', ')}`);
  const foto = ['foto.jpg', 'foto.jpeg', 'foto.png', 'foto.webp'].map(f => join(dir, f)).find(existsSync);
  if (!foto) mal.push('falta la foto (foto.jpg, foto.png o foto.webp)');
  if (mal.length) return { mal };

  const f = partes(d.fecha), l = partes(d.confirmarAntes);
  const datos = { demo: false, sitio };
  for (const k of [...OBLIGATORIOS, ...OPCIONALES]) if (!['fecha', 'confirmarAntes'].includes(k)) datos[k] = d[k] || '';
  Object.assign(datos, {
    horaCeremonia: hora(d.horaCeremonia), horaRecepcion: hora(d.horaRecepcion),
    fecha: `${f.d} . ${f.mes.toUpperCase()} . ${f.a}`, fechaISO: `${d.fecha}T${d.horaCeremonia}:00${desfase(d.fecha, zona)}`,
    fechaLimite: `${l.d} de ${l.mes}`, telefono: '', foto: '', musica: { canon: '../musica.mp3', propia: 'musica.mp3', ninguna: '' }[musica],
  });
  return {
    mal, dir, datos, foto, dia: d.fecha, estilo, encuadre, musica, fechaLarga: `${f.d} de ${f.mes} de ${f.a}`,
    evento: { nombre: `Boda de ${d.novia} ${y(d.novio)} ${d.novio}`.slice(0, 80), fecha: d.fecha, limite: d.confirmarAntes, tope: d.lugares },
    // Cambia si cambia algo que sale en la foto o en la imagen de WhatsApp
    huella: createHash('sha256').update(readFileSync(foto)).update(JSON.stringify(['v2', d.novia, d.novio, d.fecha, estilo])).digest('hex').slice(0, 16),
  };
}
