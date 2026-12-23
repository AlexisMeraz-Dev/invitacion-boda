// Prueba la API de pases con una base en memoria. node --test herramientas/api.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

const fuente = readFileSync(new URL('../functions/api/[[ruta]].js', import.meta.url), 'utf8');
const { onRequest } = await import('data:text/javascript;base64,' + Buffer.from(fuente).toString('base64'));
const ADMIN = 'clave-del-estudio-para-pruebas', dia = n => new Date(Date.now() - 6 * 36e5 + n * 864e5).toISOString().slice(0, 10);

function montar() {
  const sql = new DatabaseSync(':memory:');
  const orden = (t, v = []) => ({ // imita lo que se usa de D1
    bind: (...x) => orden(t, x), run: async () => ({ meta: { changes: sql.prepare(t).run(...v).changes } }),
    first: async () => sql.prepare(t).get(...v) ?? null, all: async () => ({ results: sql.prepare(t).all(...v) }),
  });
  const DB = { prepare: t => orden(t), batch: async l => { sql.exec('BEGIN'); try { const r = []; for (const o of l) r.push(await o.run()); sql.exec('COMMIT'); return r; } catch (e) { sql.exec('ROLLBACK'); throw e; } } };
  const api = async (m, ruta, clave, datos) => {
    const r = await onRequest({ env: { DB, ADMIN_CLAVE: ADMIN }, params: { ruta: ruta.split('/') }, request: new Request('https://x.test/api/' + ruta, { method: m, headers: clave ? { Authorization: 'Bearer ' + clave } : {}, body: m === 'GET' ? undefined : JSON.stringify(datos || {}) }) });
    return [r.status, await r.json()];
  };
  const boda = async (mas = {}) => { const [s, d] = await api('POST', 'eventos', ADMIN, { nombre: 'Boda', fecha: dia(60), limite: dia(30), tope: 10, ...mas }); assert.equal(s, 201, d.error); return d.clave; };
  return { sql, api, boda };
}
const base = { nombre: 'Boda', fecha: dia(60), limite: dia(30), tope: 10 };

test('el invitado confirma hasta sus pases, nunca más', async () => {
  const { api, boda } = montar(), k = await boda();
  const [, { familias: [f] }] = await api('POST', 'familias', k, { nombre: 'Ríos', telefono: '55 1234', pases: 4 });
  const [, v] = await api('GET', 'invitacion/' + f.codigo); assert.equal(v.pases, 4); assert.ok(!('telefono' in v));
  assert.equal((await api('POST', 'invitacion/' + f.codigo, 0, { asistiran: 5 }))[1].error, 'excede_pases');
  for (const x of [-1, 1.5, '3', null]) assert.equal((await api('POST', 'invitacion/' + f.codigo, 0, { asistiran: x }))[0], 400);
  assert.equal((await api('POST', 'invitacion/' + f.codigo, 0, { asistiran: 3 }))[1].asistiran, 3);
});
test('el anfitrión no pasa del total ni toca otra boda', async () => {
  const { api, boda } = montar(), a = await boda(), b = await boda();
  const [, { familias: [f] }] = await api('POST', 'familias', a, { nombre: 'F', pases: 6 });
  assert.equal((await api('POST', 'familias', a, { nombre: 'G', pases: 5 }))[1].error, 'sin_lugares');
  assert.equal((await api('PATCH', 'familias/' + f.id, b, { nombre: 'X', pases: 1 }))[0], 404);
  assert.equal((await api('DELETE', 'familias/' + f.id, b))[0], 404);
  for (const k of [undefined, 'mala', f.codigo]) assert.equal((await api('GET', 'familias', k))[0], 401);
});
test('solo el estudio administra; el enlace nuevo cancela el anterior', async () => {
  const { api, boda } = montar(), k = await boda();
  await api('POST', 'familias', k, { nombre: 'F', pases: 6 });
  for (const [m, r] of [['GET', 'eventos'], ['PATCH', 'eventos/1'], ['POST', 'eventos/1/enlace'], ['DELETE', 'eventos/1/invitados']]) for (const c of [undefined, 'mala', k]) assert.equal((await api(m, r, c, base))[0], 401);
  assert.equal((await api('PATCH', 'eventos/1', ADMIN, { ...base, tope: 5 }))[1].error, 'tope_bajo');
  const [, { clave }] = await api('POST', 'eventos/1/enlace', ADMIN);
  assert.equal((await api('GET', 'familias', k))[0], 401); assert.equal((await api('GET', 'familias', clave))[1].familias.length, 1);
});
test('borra a los invitados pasados 30 días, y solo a los de esa boda', async () => {
  const { sql, api, boda } = montar(), vieja = await boda(), viva = await boda();
  const [, { familias: [f] }] = await api('POST', 'familias', vieja, { nombre: 'Vieja', telefono: '551', pases: 2 });
  await api('POST', 'familias', viva, { nombre: 'Viva', pases: 2 });
  sql.prepare('UPDATE eventos SET fecha = ? WHERE id = 1').run(dia(-30)); // justo 30 días: todavía no
  assert.equal((await api('GET', 'familias', vieja))[1].familias.length, 1);
  assert.equal((await api('GET', 'familias', vieja))[1].evento.borra, dia(1));
  sql.prepare('UPDATE eventos SET fecha = ? WHERE id = 1').run(dia(-31));
  await api('GET', 'invitacion/cualquiera'); // basta con que alguien use el sistema
  assert.deepEqual(sql.prepare('SELECT nombre FROM familias').all().map(x => x.nombre), ['Viva']);
  assert.equal((await api('GET', 'invitacion/' + f.codigo))[0], 404);
  assert.equal((await api('POST', 'familias', vieja, { nombre: 'Z', pases: 1 }))[1].error, 'cerrado');
  assert.equal((await api('PATCH', 'eventos/1', ADMIN, base))[1].error, 'cerrado');
});
test('una fecha mal escrita no borra nada', async () => {
  const { sql, api, boda } = montar(), k = await boda(); await api('POST', 'familias', k, { nombre: 'F', pases: 2 });
  assert.equal((await api('PATCH', 'eventos/1', ADMIN, { ...base, fecha: dia(-300), limite: dia(-330) }))[1].error, 'fecha_pasada');
  assert.equal((await api('PATCH', 'eventos/1', ADMIN, { ...base, limite: dia(61) }))[0], 400);
  assert.equal((await api('POST', 'eventos', ADMIN, { ...base, fecha: dia(-2), limite: dia(-9) }))[1].error, 'fecha_pasada');
  assert.equal((await api('DELETE', 'eventos/1/invitados', ADMIN))[1].error, 'aun_no');
  assert.equal(sql.prepare('SELECT COUNT(*) n FROM familias').get().n, 1);
  sql.prepare('UPDATE eventos SET fecha = ?').run(dia(-1));
  assert.equal((await api('DELETE', 'eventos/1/invitados', ADMIN))[0], 200); assert.equal(sql.prepare('SELECT COUNT(*) n FROM familias').get().n, 0);
});
