// API de pases (Cloudflare Pages Functions + D1).
// Regla central: el anfitrión asigna los pases; el invitado solo responde, y nunca por más de los asignados.
//
// Se configura en Cloudflare:  DB = base de datos D1   ADMIN_CLAVE = clave secreta del estudio (20 letras o más)

const TABLAS = [
  `CREATE TABLE IF NOT EXISTS eventos (
    id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, limite TEXT NOT NULL, tope INTEGER NOT NULL,
    clave_hash TEXT NOT NULL UNIQUE, sitio TEXT NOT NULL DEFAULT '', creado TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
  `CREATE TABLE IF NOT EXISTS familias (
    id INTEGER PRIMARY KEY, evento_id INTEGER NOT NULL REFERENCES eventos(id), codigo TEXT NOT NULL UNIQUE,
    nombre TEXT NOT NULL, telefono TEXT NOT NULL DEFAULT '', pases INTEGER NOT NULL CHECK (pases BETWEEN 1 AND 20),
    asistiran INTEGER CHECK (asistiran IS NULL OR asistiran BETWEEN 0 AND pases), respondio TEXT)`,
  'CREATE INDEX IF NOT EXISTS familias_evento ON familias(evento_id)',
];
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
    if (zona === 'invitacion' && id && !extra) return await invitado(env.DB, metodo, id, cuerpo);
    if (zona === 'eventos') return await estudio(env, metodo, clave, id, extra, cuerpo);
    if (zona === 'familias' && !extra) {
      const ev = clave && await env.DB.prepare('SELECT id, nombre, limite, tope, sitio FROM eventos WHERE clave_hash = ?').bind(await hash(clave)).first();
      if (!ev) return falla('sin_permiso', 401);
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
  return f ? json({ ...f, abierta: !!f.abierta }) : falla('no_existe', 404);
}
const leer = (db, codigo) => db.prepare(`SELECT f.nombre, f.pases, f.asistiran, e.sitio, e.limite, e.limite >= ${HOY} AS abierta
  FROM familias f JOIN eventos e ON e.id = f.evento_id WHERE f.codigo = ?`).bind(codigo).first();

// ---------- Estudio ----------
async function estudio(env, metodo, clave, id, extra, c) {
  if (!env.ADMIN_CLAVE || env.ADMIN_CLAVE.length < 20) return falla('falta_admin_clave', 503);
  if (await hash(clave) !== await hash(env.ADMIN_CLAVE)) return falla('sin_permiso', 401);
  const db = env.DB;
  await db.batch(TABLAS.map(t => db.prepare(t)));
  if (metodo === 'GET' && !id) return eventos(db);
  if (metodo === 'POST' && id && extra === 'enlace') { // enlace nuevo: el anterior deja de abrir el panel
    const nueva = azar(28), r = await db.prepare('UPDATE eventos SET clave_hash = ? WHERE id = ?').bind(await hash(nueva), Number(id)).run();
    return r.meta.changes ? json({ clave: nueva }) : falla('no_existe', 404);
  }
  if (extra || !(metodo === 'POST' && !id || metodo === 'PATCH' && id)) return falla('no_existe', 404);
  const nombre = texto(c.nombre, 80), sitio = c.sitio ?? ''; // sitio = carpeta de la boda
  if (typeof sitio !== 'string' || !/^[a-z0-9-]{0,40}$/.test(sitio)) return falla('datos_invalidos');
  if (!nombre || !/^\d{4}-\d{2}-\d{2}$/.test(c.limite) || isNaN(Date.parse(c.limite)) || !entero(c.tope, 1, 2000)) return falla('datos_invalidos');
  if (metodo === 'PATCH') { // el total no puede quedar por debajo de los pases ya asignados
    const r = await db.prepare(`UPDATE eventos SET nombre = ?1, limite = ?2, tope = ?3
      WHERE id = ?4 AND (SELECT COALESCE(SUM(pases), 0) FROM familias WHERE evento_id = ?4) <= ?3`).bind(nombre, c.limite, c.tope, Number(id)).run();
    if (r.meta.changes) return eventos(db);
    return await db.prepare('SELECT 1 FROM eventos WHERE id = ?').bind(Number(id)).first() ? falla('tope_bajo', 409) : falla('no_existe', 404);
  }
  const nueva = azar(28);
  const r = await db.prepare(`INSERT INTO eventos (nombre, limite, tope, clave_hash, sitio)
    SELECT ?1, ?2, ?3, ?4, ?5 WHERE ?5 = '' OR NOT EXISTS (SELECT 1 FROM eventos WHERE sitio = ?5)`).bind(nombre, c.limite, c.tope, await hash(nueva), sitio).run();
  if (!r.meta.changes) return falla('sitio_ocupado', 409);
  return json({ clave: nueva }, 201); // solo se muestra esta vez
}

// Solo números por evento: el estudio no ve nombres ni teléfonos de invitados
const eventos = async db => json({ eventos: (await db.prepare(`SELECT e.id, e.nombre, e.limite, e.tope, e.sitio, COUNT(f.id) AS familias,
  COALESCE(SUM(f.pases), 0) AS asignados, COALESCE(SUM(f.asistiran), 0) AS confirmados, COALESCE(SUM(CASE WHEN f.asistiran IS NULL THEN f.pases END), 0) AS pendientes
  FROM eventos e LEFT JOIN familias f ON f.evento_id = e.id GROUP BY e.id ORDER BY e.limite DESC, e.id DESC`).all()).results });

// ---------- Anfitrión ----------
async function anfitrion(db, metodo, ev, id, c) {
  const lista = async (status = 200) => json({ evento: { nombre: ev.nombre, limite: ev.limite, tope: ev.tope, sitio: ev.sitio },
    familias: (await db.prepare('SELECT id, codigo, nombre, telefono, pases, asistiran FROM familias WHERE evento_id = ? ORDER BY nombre COLLATE NOCASE').bind(ev.id).all()).results }, status);
  if (metodo === 'GET') return lista();
  if (metodo === 'DELETE') {
    const r = await db.prepare('DELETE FROM familias WHERE id = ? AND evento_id = ?').bind(id, ev.id).run();
    return r.meta.changes ? lista() : falla('no_existe', 404);
  }
  const nombre = texto(c.nombre, 80), tel = texto(c.telefono, 20).replace(/\D/g, '');
  if (!nombre || !entero(c.pases, 1, 20)) return falla('datos_invalidos');
  if (metodo === 'POST') {
    const r = await db.prepare(`INSERT INTO familias (evento_id, codigo, nombre, telefono, pases)
      SELECT ?1, ?2, ?3, ?4, ?5 WHERE (SELECT COALESCE(SUM(pases), 0) FROM familias WHERE evento_id = ?1) + ?5 <= ?6`)
      .bind(ev.id, azar(10), nombre, tel, c.pases, ev.tope).run();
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
