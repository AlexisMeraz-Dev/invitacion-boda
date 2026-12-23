// node --test herramientas/armar.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, copyFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { leer } from './cliente.mjs';

const aqui = dirname(fileURLToPath(import.meta.url));
const bien = { novia: 'Ana', novio: 'Iván', fecha: '2027-10-16', horaCeremonia: '17:00', horaRecepcion: '19:30', lugarCeremonia: 'Parroquia', mapaCeremonia: 'https://maps.app.goo.gl/a', lugarRecepcion: 'Salón', mapaRecepcion: 'https://maps.app.goo.gl/b', ciudad: 'Culiacán', confirmarAntes: '2027-09-16', lugares: 80 };
const boda = (cambios = {}, sitio = 'ana-e-ivan', base = mkdtempSync(join(tmpdir(), 'bodas-'))) => {
  const d = join(base, sitio); mkdirSync(join(d, 'listo'), { recursive: true });
  writeFileSync(join(d, 'datos.json'), JSON.stringify({ ...bien, ...cambios })); copyFileSync(join(aqui, '../img/foto-ejemplo.webp'), join(d, 'foto.webp'));
  const c = leer(base, sitio);
  for (const [f, v] of [['foto.webp', 'x'], ['vista-previa.jpg', 'x'], ['huella.txt', c.huella || 'x']]) writeFileSync(join(d, 'listo', f), v);
  return { base, d, c };
};
const armar = base => { const dist = mkdtempSync(join(tmpdir(), 'dist-')); return { dist, ...spawnSync(process.execPath, [join(aqui, 'armar.mjs'), 'https://x.test'], { env: { ...process.env, CLIENTES_DIR: base, DIST_DIR: dist }, encoding: 'utf8' }) }; };

test('una sola fecha genera todas las demás', () => {
  const { c } = boda();
  assert.deepEqual([c.datos.fecha, c.datos.fechaISO, c.datos.fechaLimite, c.fechaLarga], ['16 . OCTUBRE . 2027', '2027-10-16T17:00:00-06:00', '16 de septiembre', '16 de octubre de 2027']);
  assert.deepEqual([c.datos.horaCeremonia, c.datos.horaRecepcion, c.evento.nombre], ['5:00 p. m.', '7:30 p. m.', 'Boda de Ana e Iván']);
  assert.match(boda({ zonaHoraria: 'America/Mazatlan' }).c.datos.fechaISO, /-07:00$/);
  assert.match(boda({ zonaHoraria: 'America/Tijuana', fecha: '2028-01-15' }).c.datos.fechaISO, /-08:00$/);
  assert.equal(boda({ horaCeremonia: '12:00' }).c.datos.horaCeremonia, '12:00 p. m.');
});
test('no acepta datos malos', () => {
  for (const m of [{ novia: '' }, { fecha: '2027-02-30' }, { fecha: '16/10/2027' }, { horaCeremonia: '5 pm' }, { mapaCeremonia: 'maps.google.com' }, { regalosLink: 'javascript:alert(1)' }, { confirmarAntes: '2027-10-16' }, { lugares: '80' }, { lugares: 0 }, { zonaHoraria: 'Sinaloa' }, { musica: 'propia' }, { fotoEncuadre: 120 }, { estilo: 'rosa' }, { estilo: 'constructor' }, { vestimneta: 'Formal' }])
    assert.equal(boda(m).c.mal.length, 1, JSON.stringify(m));
  assert.ok(boda({}, 'api').c.mal.length); assert.ok(boda({}, 'Ana_Ivan').c.mal.length);
});
test('arma la página sin rastros del ejemplo', () => {
  const { base } = boda({ novia: 'Ana "Nita" </script>$&' }), r = armar(base); assert.equal(r.status, 0, r.stderr);
  const p = readFileSync(join(r.dist, 'ana-e-ivan/index.html'), 'utf8');
  for (const x of ['Renata', 'Emilio', 'demo: true', 'foto-ejemplo', 'github.io', '</script>$&', '"img/', '(img/']) assert.ok(!p.includes(x), x);
  for (const x of ['https://x.test/ana-e-ivan/vista-previa.jpg', '"demo": false', 'noindex', 'Ana &quot;Nita&quot;']) assert.ok(p.includes(x), x);
  assert.match(readFileSync(join(r.dist, 'ana-e-ivan/anfitrion.html'), 'utf8'), /SITIO = "ana-e-ivan"/);
});
test('cada estilo cambia colores e imágenes, y publica su demo', () => {
  const { base } = boda({ estilo: 'noche' }), r = armar(base); assert.equal(r.status, 0, r.stderr);
  for (const [f, demo] of [['ana-e-ivan', false], ['demo-noche', true]]) {
    const p = readFileSync(join(r.dist, f, 'index.html'), 'utf8');
    for (const x of ['../img/noche/sello.webp', '../img/noche/sobre-frente.webp', '../img/flores.webp', '#2a3a5c']) assert.ok(p.includes(x), x);
    for (const x of ['#6b4a33', '#c9a24e', '../img/sello.webp']) assert.ok(!p.includes(x), x);
    assert.equal(p.includes('Renata'), demo);
    for (const [, img] of p.matchAll(/["'(]\.\.\/(img\/[\w/-]+\.\w+)/g)) assert.ok(existsSync(join(aqui, '..', img)), img);
  }
});
test('no publica si la foto o los nombres cambiaron después de preparar, ni si otra boda está mal', () => {
  const { base, d } = boda(); boda({ ciudad: '' }, 'otra', base);
  writeFileSync(join(d, 'datos.json'), JSON.stringify({ ...bien, novio: 'Raúl' }));
  const r = armar(base); assert.equal(r.status, 1); assert.match(r.stderr, /preparar\.mjs ana-e-ivan/); assert.match(r.stderr, /falta "ciudad"/);
});
