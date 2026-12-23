// API de pases (Cloudflare Pages Functions + D1).
// Regla central: el anfitrión asigna los pases; el invitado solo responde, y nunca por más de los asignados.
//
// Se configura en Cloudflare:  DB = base de datos D1   ADMIN_CLAVE = clave secreta del estudio (20 letras o más)

const TABLAS = [
  `CREATE TABLE IF NOT EXISTS eventos (
    id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, fecha TEXT NOT NULL, limite TEXT NOT NULL, tope INTEGER NOT NULL,
    clave_hash TEXT NOT NULL UNIQUE, sitio TEXT NOT NULL DEFAULT '', borrado TEXT, puerta_hash TEXT UNIQUE, creado TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
  `CREATE TABLE IF NOT EXISTS familias (
    id INTEGER PRIMARY KEY, evento_id INTEGER NOT NULL REFERENCES eventos(id), codigo TEXT NOT NULL UNIQUE, qr TEXT NOT NULL UNIQUE,
    nombre TEXT NOT NULL, telefono TEXT NOT NULL DEFAULT '', pases INTEGER NOT NULL CHECK (pases BETWEEN 1 AND 20),
    asistiran INTEGER CHECK (asistiran IS NULL OR asistiran BETWEEN 0 AND pases), respondio TEXT)`,
  'CREATE INDEX IF NOT EXISTS familias_evento ON familias(evento_id)',
  `CREATE TABLE IF NOT EXISTS entradas (
    id TEXT PRIMARY KEY, familia_id INTEGER NOT NULL REFERENCES familias(id) ON DELETE CASCADE,
    personas INTEGER NOT NULL CHECK (personas BETWEEN 1 AND 20), hora TEXT NOT NULL, excede INTEGER NOT NULL DEFAULT 0)`,
  'CREATE INDEX IF NOT EXISTS entradas_familia ON entradas(familia_id)',
];
// codigo abre la invitación; qr es otro distinto y solo se entrega a quien confirmó.
// entradas: el teléfono de la puerta genera el id, así que reenviar un registro no lo cuenta dos veces.
// asistiran: NULL = sin responder, 0 = no asiste, 1 o más = cuántos van

const json = (datos, status = 200) => Response.json(datos, { status, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
const falla = (error, status = 400) => json({ error }, status);
const azar = n => { // letras y números que no se confunden entre sí
  const abc = 'abcdefghjkmnpqrstuvwxyz23456789'; let s = '';
  while (s.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n))) if (b < 248 && s.length < n) s += abc[b % 31];
  return s;
};
const hash = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');
const entero = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
const texto = (v, max) => typeof v === 'string' ? v.trim().slice(0, max) : '';
const HOY = "date('now','-6 hours')"; // día en el centro de México

const DIAS = 30; // después de la boda se borran nombres, teléfonos y respuestas de los invitados

// Pages no tiene tareas programadas: esto corre en cada consulta, antes de responder. Las dos órdenes van juntas o ninguna.
const limpiar = db => db.batch([
  db.prepare(`UPDATE eventos SET borrado = ${HOY} WHERE borrado IS NULL AND fecha < date('now','-6 hours','-${DIAS} days')`),
  db.prepare('DELETE FROM familias WHERE evento_id IN (SELECT id FROM eventos WHERE borrado IS NOT NULL)'),
]);
const esFecha = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s);

export async function onRequest({ request, env, params }) {
  if (!env.DB) return falla('sin_base', 503);
  const [zona, id, extra] = [].concat(params.ruta || []), metodo = request.method;
  let cuerpo = {};
  if (metodo !== 'GET') {
    try { cuerpo = await request.json(); } catch { return falla('datos_invalidos'); }
    if (!cuerpo || typeof cuerpo !== 'object') return falla('datos_invalidos');
  }
  let clave = (request.headers.get('Authorization') || '').replace(/^Bearer /, '');
  try { clave = decodeURIComponent(clave); } catch { return falla('sin_permiso', 401); }
  try {
    if (zona !== 'eventos') await limpiar(env.DB); // el estudio lo hace después de crear las tablas
    if (zona === 'invitacion' && id && !extra) return await invitado(env.DB, metodo, id, cuerpo);
    if (zona === 'eventos') return await estudio(env, metodo, clave, id, extra, cuerpo);
    if (zona === 'entrada' && !id) {
      const ev = clave && await env.DB.prepare('SELECT id, nombre, fecha, borrado FROM eventos WHERE puerta_hash = ?').bind(await hash(clave)).first();
      return ev ? await puerta(env.DB, metodo, ev, cuerpo) : falla('sin_permiso', 401);
    }
    if ((zona === 'familias' || zona === 'puerta') && !extra) {
      const ev = clave && await env.DB.prepare(`SELECT id, nombre, fecha, limite, tope, sitio, borrado, puerta_hash IS NOT NULL AS puerta, fecha > ${HOY} AS antes, date(fecha, '+${DIAS + 1} days') AS borra FROM eventos WHERE clave_hash = ?`).bind(await hash(clave)).first();
      if (!ev) return falla('sin_permiso', 401);
      if (zona === 'puerta') return id ? falla('no_existe', 404) : await enlacePuerta(env.DB, metodo, ev);
      return await anfitrion(env.DB, metodo, ev, Number(id), cuerpo);
    }
    return falla('no_existe', 404);
  } catch (e) {
    if (/no such table/.test(e.message)) return falla(zona === 'invitacion' ? 'no_existe' : 'sin_permiso', zona === 'invitacion' ? 404 : 401);
    console.error(e); return falla('error', 500);
  }
}

// ---------- Invitado ----------
async function invitado(db, metodo, codigo, { asistiran }) {
  if (metodo === 'POST') {
    if (!entero(asistiran, 0, 20)) return falla('datos_invalidos');
    // El límite de pases y la fecha se revisan en la misma operación que guarda
    const r = await db.prepare(`UPDATE familias SET asistiran = ?1, respondio = CURRENT_TIMESTAMP
      WHERE codigo = ?2 AND ?1 <= pases AND (SELECT limite FROM eventos WHERE id = evento_id) >= ${HOY}`).bind(asistiran, codigo).run();
    if (!r.meta.changes) {
      const f = await leer(db, codigo);
      return !f ? falla('no_existe', 404) : falla(f.abierta ? 'excede_pases' : 'fecha_vencida', 409);
    }
  } else if (metodo !== 'GET') return falla('no_existe', 405);
  const f = await leer(db, codigo);
  return f ? json({ ...f, abierta: !!f.abierta, qr: f.asistiran > 0 ? f.qr : null }) : falla('no_existe', 404);
}
const leer = (db, codigo) => db.prepare(`SELECT f.nombre, f.pases, f.asistiran, f.qr, e.sitio, e.limite, e.limite >= ${HOY} AS abierta
  FROM familias f JOIN eventos e ON e.id = f.evento_id WHERE f.codigo = ?`).bind(codigo).first();

// ---------- Estudio ----------
async function estudio(env, metodo, clave, id, extra, c) {
  if (!env.ADMIN_CLAVE || env.ADMIN_CLAVE.length < 20) return falla('falta_admin_clave', 503);
  if (await hash(clave) !== await hash(env.ADMIN_CLAVE)) return falla('sin_permiso', 401);
  const db = env.DB;
  await db.batch(TABLAS.map(t => db.prepare(t)));
  await limpiar(db);
  if (metodo === 'GET' && !id) return eventos(db);
  if (metodo === 'POST' && id && extra === 'enlace') { // enlace nuevo: el anterior deja de abrir el panel
    const nueva = azar(28), r = await db.prepare('UPDATE eventos SET clave_hash = ? WHERE id = ?').bind(await hash(nueva), Number(id)).run();
    return r.meta.changes ? json({ clave: nueva }) : falla('no_existe', 404);
  }
  if (metodo === 'DELETE' && id && extra === 'invitados') { // antes de los 30 días, si el cliente lo pide; nunca antes de la boda
    const [r] = await db.batch([db.prepare(`UPDATE eventos SET borrado = ${HOY} WHERE id = ? AND borrado IS NULL AND fecha < ${HOY}`).bind(Number(id)),
      db.prepare('DELETE FROM familias WHERE evento_id IN (SELECT id FROM eventos WHERE id = ? AND borrado IS NOT NULL)').bind(Number(id))]);
    return r.meta.changes ? eventos(db) : falla('aun_no', 409);
  }
  if (extra || !(metodo === 'POST' && !id || metodo === 'PATCH' && id)) return falla('no_existe', 404);
  const nombre = texto(c.nombre, 80), sitio = c.sitio ?? ''; // sitio = carpeta de la boda
  if (typeof sitio !== 'string' || !/^[a-z0-9-]{0,40}$/.test(sitio)) return falla('datos_invalidos');
  if (!nombre || !esFecha(c.fecha) || !esFecha(c.limite) || c.limite >= c.fecha || !entero(c.tope, 1, 2000)) return falla('datos_invalidos');
  if (metodo === 'PATCH') { // el total no puede quedar por debajo de los pases ya asignados
    // Una fecha de boda ya pasada solo se acepta si no cambió: así un error al escribirla no borra la lista
    const r = await db.prepare(`UPDATE eventos SET nombre = ?1, limite = ?2, tope = ?3, fecha = ?5
      WHERE id = ?4 AND borrado IS NULL AND (?5 = fecha OR ?5 >= ${HOY}) AND (SELECT COALESCE(SUM(pases), 0) FROM familias WHERE evento_id = ?4) <= ?3`).bind(nombre, c.limite, c.tope, Number(id), c.fecha).run();
    if (r.meta.changes) return eventos(db);
    const e = await db.prepare(`SELECT borrado, (?2 = fecha OR ?2 >= ${HOY}) AS vale FROM eventos WHERE id = ?1`).bind(Number(id), c.fecha).first();
    return !e ? falla('no_existe', 404) : falla(e.borrado ? 'cerrado' : e.vale ? 'tope_bajo' : 'fecha_pasada', 409);
  }
  if (!await db.prepare(`SELECT 1 WHERE ? >= ${HOY}`).bind(c.fecha).first()) return falla('fecha_pasada', 409);
  const nueva = azar(28);
  const r = await db.prepare(`INSERT INTO eventos (nombre, limite, tope, clave_hash, sitio, fecha)
    SELECT ?1, ?2, ?3, ?4, ?5, ?6 WHERE ?5 = '' OR NOT EXISTS (SELECT 1 FROM eventos WHERE sitio = ?5)`).bind(nombre, c.limite, c.tope, await hash(nueva), sitio, c.fecha).run();
  if (!r.meta.changes) return falla('sitio_ocupado', 409);
  return json({ clave: nueva }, 201); // solo se muestra esta vez
}

// Solo números por evento: el estudio no ve nombres ni teléfonos de invitados
const eventos = async db => json({ eventos: (await db.prepare(`SELECT e.id, e.nombre, e.fecha, e.borrado, e.fecha < ${HOY} AS paso, date(e.fecha, '+${DIAS + 1} days') AS borra, e.limite, e.tope, e.sitio, COUNT(f.id) AS familias,
  COALESCE(SUM(f.pases), 0) AS asignados, COALESCE(SUM(f.asistiran), 0) AS confirmados, COALESCE(SUM(CASE WHEN f.asistiran IS NULL THEN f.pases END), 0) AS pendientes
  FROM eventos e LEFT JOIN familias f ON f.evento_id = e.id GROUP BY e.id ORDER BY e.fecha DESC, e.id DESC`).all()).results });

// ---------- Entrada ----------
const ENTRARON = '(SELECT COALESCE(SUM(personas), 0) FROM entradas WHERE familia_id = f.id)';
const uuid = s => typeof s === 'string' && /^[0-9a-f-]{36}$/.test(s);

// El anfitrión da el enlace del escáner. Uno nuevo cancela el anterior.
async function enlacePuerta(db, metodo, ev) {
  if (ev.borrado) return falla('cerrado', 409);
  if (metodo === 'POST') {
    const nueva = azar(28);
    await db.prepare('UPDATE eventos SET puerta_hash = ? WHERE id = ?').bind(await hash(nueva), ev.id).run();
    return json({ clave: nueva });
  }
  if (metodo === 'DELETE') { // borra las entradas de práctica; el día de la boda ya no se puede
    if (!ev.antes) return falla('ya_es_el_dia', 409);
    await db.prepare('DELETE FROM entradas WHERE familia_id IN (SELECT id FROM familias WHERE evento_id = ?)').bind(ev.id).run();
    return json({ ok: true });
  }
  return falla('no_existe', 405);
}

// La puerta ve nombres y lugares, nunca teléfonos. Recibe hasta 40 registros juntos, por si estuvo sin internet.
async function puerta(db, metodo, ev, { registros = [], deshacer = [] }) {
  if (ev.borrado) return falla('cerrado', 410);
  const resultado = {};
  if (metodo === 'POST') {
    if (!Array.isArray(registros) || !Array.isArray(deshacer) || registros.length + deshacer.length > 40 || !deshacer.every(uuid) ||
      !registros.every(r => r && uuid(r.id) && entero(r.familia, 1, 1e12) && entero(r.personas, 1, 20) && typeof r.hora === 'string' && !isNaN(Date.parse(r.hora)))) return falla('datos_invalidos');
    // Se guarda solo si caben, en una sola operación. "paso": ya entraron sin internet; se guarda igual y se marca si se excedió.
    if (registros.length) await db.batch(registros.map(r => db.prepare(`INSERT OR IGNORE INTO entradas (id, familia_id, personas, hora, excede)
      SELECT ?1, f.id, ?3, ?4, COALESCE(f.asistiran, 0) < ${ENTRARON} + ?3 FROM familias f
      WHERE f.id = ?2 AND f.evento_id = ?5 AND (?6 = 1 OR COALESCE(f.asistiran, 0) >= ${ENTRARON} + ?3)`)
      .bind(r.id, r.familia, r.personas, new Date(r.hora).toISOString(), ev.id, r.paso === true ? 1 : 0)));
    if (registros.length) {
      const { results } = await db.prepare(`SELECT e.id FROM entradas e JOIN familias f ON f.id = e.familia_id WHERE f.evento_id = ? AND e.id IN (${registros.map(() => '?')})`).bind(ev.id, ...registros.map(r => r.id)).all();
      const si = new Set(results.map(x => x.id));
      for (const r of registros) resultado[r.id] = si.has(r.id) ? 'ok' : 'no_cabe';
    }
    if (deshacer.length) await db.batch(deshacer.map(i => db.prepare('DELETE FROM entradas WHERE id = ? AND familia_id IN (SELECT id FROM familias WHERE evento_id = ?)').bind(i, ev.id)));
  } else if (metodo !== 'GET') return falla('no_existe', 405);
  return json({ evento: { nombre: ev.nombre, fecha: ev.fecha }, resultado,
    familias: (await db.prepare(`SELECT id, qr, nombre, pases, asistiran, ${ENTRARON} AS entraron FROM familias f WHERE evento_id = ? ORDER BY nombre COLLATE NOCASE`).bind(ev.id).all()).results });
}

// ---------- Anfitrión ----------
async function anfitrion(db, metodo, ev, id, c) {
  const lista = async (status = 200) => json({ evento: { nombre: ev.nombre, limite: ev.limite, tope: ev.tope, sitio: ev.sitio, borra: ev.borra, borrado: ev.borrado, puerta: !!ev.puerta, antes: !!ev.antes },
    familias: (await db.prepare(`SELECT id, codigo, nombre, telefono, pases, asistiran, ${ENTRARON} AS entraron FROM familias f WHERE evento_id = ? ORDER BY nombre COLLATE NOCASE`).bind(ev.id).all()).results }, status);
  if (metodo === 'GET') return lista();
  if (ev.borrado) return falla('cerrado', 409);
  if (metodo === 'DELETE') {
    const r = await db.prepare('DELETE FROM familias WHERE id = ? AND evento_id = ?').bind(id, ev.id).run();
    return r.meta.changes ? lista() : falla('no_existe', 404);
  }
  const nombre = texto(c.nombre, 80), tel = texto(c.telefono, 20).replace(/\D/g, '');
  if (!nombre || !entero(c.pases, 1, 20)) return falla('datos_invalidos');
  if (metodo === 'POST') {
    const r = await db.prepare(`INSERT INTO familias (evento_id, codigo, nombre, telefono, pases, qr)
      SELECT ?1, ?2, ?3, ?4, ?5, ?7 WHERE (SELECT COALESCE(SUM(pases), 0) FROM familias WHERE evento_id = ?1) + ?5 <= ?6`)
      .bind(ev.id, azar(10), nombre, tel, c.pases, ev.tope, azar(16).toUpperCase()).run();
    return r.meta.changes ? lista(201) : falla('sin_lugares', 409);
  }
  if (metodo === 'PATCH') {
    // asistiran lo puede anotar el anfitrión (por ejemplo, si le avisaron por teléfono)
    const van = c.asistiran ?? null;
    if (van !== null && !entero(van, 0, c.pases)) return falla('excede_pases', 409);
    const r = await db.prepare(`UPDATE familias SET nombre = ?1, telefono = ?2, pases = ?3, asistiran = ?4
      WHERE id = ?5 AND evento_id = ?6 AND (?3 <= pases OR
        (SELECT COALESCE(SUM(pases), 0) FROM familias WHERE evento_id = ?6 AND id <> ?5) + ?3 <= ?7)`)
      .bind(nombre, tel, c.pases, van, id, ev.id, ev.tope).run();
    if (r.meta.changes) return lista();
    return await db.prepare('SELECT 1 FROM familias WHERE id = ? AND evento_id = ?').bind(id, ev.id).first() ? falla('sin_lugares', 409) : falla('no_existe', 404);
  }
  return falla('no_existe', 405);
}
