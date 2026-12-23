import { DATA_VERSION, ITEMS, TASKS, PROJECTS, UNIR, TAI, TAI_TEMAS } from './data.js';
import { PIELES, escena, enfoque } from './hoy.js';
import { anillo, columnas, linea } from './graficos.js';
import { crearTarjetas } from './tarjetas.js';
import { pullTarjetas, getToken, getRepo, setToken, clearToken, pull, push, readTaiCampus, DEFAULT_REPO } from './sync.js';
const taiTit = k => { const x = TAI_TEMAS[k - 1]; return x ? `Bloque ${x.b} · T${x.t} ${x.tit}` : 'Tema ' + k; };

// ───────────── Estado (solo overrides sobre el catálogo; nada sale del navegador) ─────────────
const VERSION = '3.7.0';
const KEY = 'cyberRoadmap.v1';
const WIP_LIMIT = 3;
const ESTADOS = { todo: 'Pendiente', doing: 'En curso', done: 'Hecho', parked: 'Aparcado' };
const blank = () => ({ v: DATA_VERSION, items: {}, tasks: {}, unir: {}, tai: { temas: {}, tests: [] }, log: {}, mins: {}, timer: null, cfg: {}, taiCampus: null, hansei: {}, proy: {}, hab: {}, escr: {}, inbox: {}, sellos: {}, foto: null, fc: {} });
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); return { ...blank(), ...s, tai: { ...blank().tai, ...(s.tai || {}) }, v: DATA_VERSION }; }
  catch { return blank(); }
}
let st = load();
const saveLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} };
const save = () => { saveLocal(); schedulePush(); };

// ───────────── Sincronización con el repo privado ─────────────
let perfil = null, sha = null, syncState = getToken() ? 'pendiente' : 'off', syncAt = null, pushT = null;
const syncLabel = () => ({ off: 'Solo este dispositivo', pendiente: 'Sincronizando…', ok: 'Sincronizado ' + (syncAt || ''), error: 'Error de sincronización' }[syncState]);
function setSync(s) { syncState = s; if (s === 'ok') syncAt = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }); const n = document.getElementById('sync'); if (n) { n.textContent = syncLabel(); n.className = 'sync ' + s; n.title = syncLabel(); } }
function schedulePush() { if (!getToken() || !perfil) return; clearTimeout(pushT); setSync('pendiente'); pushT = setTimeout(doPush, 2500); }
async function doPush(retry = true) {
  try { sha = await push({ formato: 'cyber-roadmap-data/1', perfil, estado: st, actualizado: new Date().toISOString() }, sha); setSync('ok'); }
  catch (e) {
    if (e.conflict && retry) { try { const r = await pull(); sha = r.sha; if (r.data?.perfil) { perfil = r.data.perfil; applyPerfil(perfil); } if (r.data?.estado) st = merge(st, r.data.estado); saveLocal(); return doPush(false); } catch {} }
    console.warn('sync', e.message); setSync('error');
  }
}
// Fusión sin pérdidas entre dispositivos: uniones y máximos, nunca borrado
const uniq = a => [...new Set(a)];
function merge(a, b) {
  const o = { ...blank(), ...a };
  for (const [k, v] of Object.entries(b.items || {})) if (!o.items[k] || (v.fecha || '') > (o.items[k].fecha || '')) o.items[k] = v;
  for (const [k, v] of Object.entries(b.tasks || {})) o.tasks[k] = !!(o.tasks[k] || v);
  for (const [as, temas] of Object.entries(b.unir || {})) for (const [k, ds] of Object.entries(temas)) { o.unir[as] ||= {}; const x = o.unir[as][k] || []; o.unir[as][k] = x.length >= ds.length ? x : ds; }
  o.tai = { temas: { ...(b.tai?.temas || {}), ...(a.tai?.temas || {}) }, tests: uniq([...(a.tai?.tests || []), ...(b.tai?.tests || [])].map(JSON.stringify)).map(JSON.parse).sort((x, y) => x.f < y.f ? -1 : 1) };
  for (const [d, v] of Object.entries(b.log || {})) o.log[d] = { ...v, ...(o.log[d] || {}) };
  for (const [d, v] of Object.entries(b.mins || {})) { o.mins[d] ||= {}; for (const [ar, m] of Object.entries(v)) o.mins[d][ar] = Math.max(o.mins[d][ar] || 0, m); }
  o.cfg = { ...(b.cfg || {}), ...(a.cfg || {}) };
  o.hansei = { ...(b.hansei || {}), ...(a.hansei || {}) };
  o.proy = { ...(b.proy || {}) }; for (const [k, v] of Object.entries(a.proy || {})) if (!o.proy[k] || (v.f || '') >= (o.proy[k].f || '')) o.proy[k] = v;
  o.hab = { ...(b.hab || {}) }; for (const [p, v] of Object.entries(a.hab || {})) { o.hab[p] ||= {}; for (const [k, n] of Object.entries(v)) o.hab[p][k] = Math.max(o.hab[p][k] || 0, n); }
  o.escr = { ...(b.escr || {}) }; for (const [ob, v] of Object.entries(a.escr || {})) { const x = o.escr[ob] || {}; o.escr[ob] = { pal: { ...(x.pal || {}), ...(v.pal || {}) }, ideas: uniq([...(x.ideas || []), ...(v.ideas || [])].map(JSON.stringify)).map(JSON.parse), pj: uniq([...(x.pj || []), ...(v.pj || [])].map(JSON.stringify)).map(JSON.parse) }; }
  o.inbox = { ...(b.inbox || {}) }; for (const [k, v] of Object.entries(a.inbox || {})) o.inbox[k] = { ...(o.inbox[k] || {}), ...v, ...(v.h || o.inbox[k]?.h ? { h: true } : {}) };
  o.sellos = { ...(b.sellos || {}) }; for (const [d, v] of Object.entries(a.sellos || {})) if (!o.sellos[d] || v.f >= o.sellos[d].f) o.sellos[d] = v;
  o.fc = { ...(b.fc || {}) }; for (const [k, v] of Object.entries(a.fc || {})) if (!o.fc[k] || (v[6] || '') >= (o.fc[k][6] || '')) o.fc[k] = v;
  o.foto = (b.foto?.f || '') > (a.foto?.f || '') ? b.foto : a.foto || null;
  const ca = a.taiCampus, cb = b.taiCampus;
  if (ca || cb) o.taiCampus = { ...(cb || {}), ...(ca || {}), check: { ...(cb?.check || {}), ...(ca?.check || {}) }, hist: uniq([...(cb?.hist || []), ...(ca?.hist || [])].map(JSON.stringify)).map(JSON.parse).sort((x, y) => x.f < y.f ? -1 : 1).slice(-120) };
  return o;
}
function applyPerfil(p) {
  if (!p) return;
  if (p.unir?.material && typeof p.unir.material === 'object') UNIR.material = p.unir.material;
  if (p.unir?.grabaciones && typeof p.unir.grabaciones === 'object') UNIR.grabaciones = p.unir.grabaciones;
  if (typeof p.unir?.grabacionesAt === 'string') UNIR.grabacionesAt = p.unir.grabacionesAt;
  const clean = s => String(s).replace(/^["“”'«]+|["“”'»]+$/g, '').trim();
  for (const k of ['entregas', 'eventos']) for (const e of (p.unir?.[k] || [])) e.t = clean(e.t);
  if (p.unir) for (const k of ['entregas', 'clases', 'hitos', 'clasesFechadas', 'tests', 'eventos']) if (Array.isArray(p.unir[k])) { UNIR[k] ||= []; UNIR[k].splice(0, UNIR[k].length, ...p.unir[k]); }
  if (p.unir?.temas) for (const as of UNIR.asignaturas) if (Number.isInteger(p.unir.temas[as.id]) && p.unir.temas[as.id] > 0 && p.unir.temas[as.id] <= 30) as.temas = p.unir.temas[as.id];
  if (p.notas) for (const it of ITEMS) if (typeof p.notas[it.id] === 'string') it.nota = p.notas[it.id];
  if (Array.isArray(p.tareas)) for (const t of p.tareas) if (!TASKS.some(x => x.id === t.id)) TASKS.unshift({ id: String(t.id), t: String(t.t), hecho: !!t.hecho });
  if (p.tai?.convocatoria) TAI.convocatoria = String(p.tai.convocatoria);
  if (Array.isArray(p.proyectos)) PROY.splice(0, PROY.length, ...p.proyectos);
  if (p.pendientes && typeof p.pendientes === 'object') PEND = p.pendientes;
  if (Array.isArray(p.habitos)) HAB.splice(0, HAB.length, ...p.habitos);
}
const TJ = 'cyberRoadmap.tarjetas';
async function cargaTarjetas(v) { // copia local para repasar sin conexión; solo se descarga si cambia la versión
  let loc = null; try { loc = JSON.parse(localStorage.getItem(TJ)); } catch { /* sin copia */ }
  if (loc && !FC.total()) FC.carga(loc.j); if (!v || loc?.v === v) return;
  try { const j = await pullTarjetas(); if (FC.carga(j)) localStorage.setItem(TJ, JSON.stringify({ v, j })); } catch (e) { console.warn('tarjetas', e.message); }
}
async function connect() {
  if (!getToken()) return setSync('off');
  setSync('pendiente');
  try {
    const r = await pull(); sha = r.sha;
    perfil = r.data?.perfil || { unir: {}, notas: {}, tareas: [] };
    applyPerfil(perfil);
    if (r.data?.estado) st = merge(st, r.data.estado);
    await cargaTarjetas(perfil.tarjetasV); absorbTai(); saveLocal(); render(); await doPush();
  } catch (e) { console.warn('sync', e.message); setSync('error'); }
}
// Progreso de TAI Campus (mismo origen): se une al de otros dispositivos ya guardado
function absorbTai() { const t = readTaiCampus(); if (t) st = merge(st, { taiCampus: t }); }
const taiStudied = () => { const s = new Set(Object.keys(st.tai.temas).map(Number)); for (const k of Object.keys(st.taiCampus?.check || {})) { const [b, t] = k.split('-'); const i = TAI_TEMAS.findIndex(x => x.b === b && x.t === +t); if (i >= 0) s.add(i + 1); } return s; };
const taiTests = () => uniq([...st.tai.tests.map(t => JSON.stringify({ f: t.f, n: t.n, src: 'manual' })), ...(st.taiCampus?.hist || []).map(t => JSON.stringify({ f: t.f, n: t.n, src: 'TAI Campus', tit: t.tit }))]).map(JSON.parse).sort((x, y) => x.f < y.f ? -1 : 1);

// ───────────── Utilidades ─────────────
const iso = d => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 10); };
const today = () => iso(new Date());
const days = f => Math.round((new Date(f + 'T00:00') - new Date(today() + 'T00:00')) / 864e5);
const el = (tag, props = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) k.includes('-') ? n.setAttribute(k, v) : (n[k] = v); kids.flat().forEach(k => k != null && k !== false && n.append(k)); return n; };
const safeUrl = u => { try { const x = new URL(u); return x.protocol === 'https:' ? x.href : null; } catch { return null; } };
const link = (u, txt) => { if (/^#tarjetas/.test(u || '')) { const a = el('a', { href: u, textContent: txt }), [, m, t] = u.split('/'); a.onclick = ev => { ev.preventDefault(); FC.abrir(m, t ? +t : undefined); }; return a; } const s = safeUrl(u); return s ? el('a', { href: s, target: '_blank', rel: 'noopener noreferrer', textContent: txt }) : txt; };
// Iconos de trazo (estilo Lucide, ISC) dibujados con createElementNS: sin innerHTML ni recursos externos
const ICONS = {
  proy: ['M12 3c3 2 5 5 5 9l-2 3H9l-2-3c0-4 2-7 5-9z', 'c12,10,1.6', 'M9 15l-2.5 3.5L9 18M15 15l2.5 3.5L15 18', 'M10.5 19.5h3'],
  hoy: ['c12,12,4', 'M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41'],
  semana: ['r3,4,18,18,2', 'M16 2v4M8 2v4M3 10h18'],
  unir: ['M22 10 12 5 2 10l10 5 10-5z', 'M6 12v5c3 3 9 3 12 0v-5'],
  tai: ['M3 22h18M6 18v-7M10 18v-7M14 18v-7M18 18v-7', 'M12 2l8 5H4z'],
  ruta: ['c6,19,3', 'M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15', 'c18,5,3'],
  cv: ['r2,7,20,14,2', 'M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16'],
  play: ['fM7 4.5v15l12.5-7.5z'], stop: ['fM6 6h12v12H6z'],
  light: ['c12,12,4', 'M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41'],
  dark: ['M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z'],
  auto: ['c12,12,9', 'fM12 3a9 9 0 0 1 0 18z'],
  bell: ['M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9', 'M10.3 21a1.94 1.94 0 0 0 3.4 0'],
  check: ['M20 6 9 17l-5-5'],
  ext: ['M15 3h6v6M10 14 21 3', 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6'],
  search: ['c11,11,7', 'M21 21l-4.3-4.3'],
  pluma: ['M20.2 3.8a5 5 0 0 0-7 0L6 11v7h7l7.2-7.2a5 5 0 0 0 0-7z', 'M16 8 3 21M17.5 13H10'],
  codigo: ['M8 6l-6 6 6 6M16 6l6 6-6 6'], matraz: ['M9 3h6M10 3v6L4.6 18.4A2 2 0 0 0 6.3 21h11.4a2 2 0 0 0 1.7-2.6L14 9V3', 'M7.5 14.5h9'],
  video: ['r2,5,14,14,2', 'M16 10l6-3v10l-6-3'], llave: ['M14.7 6.3a4 4 0 0 0 5 5L12 19a2.8 2.8 0 0 1-4-4l7.7-7.7'],
  mas: ['M12 5v14M5 12h14'], menos: ['M5 12h14'], cerrar: ['M6 6l12 12M18 6 6 18'],
  amplia: ['M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7'], reduce: ['M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7'],
  compass: ['c12,12,10', 'M16.24 7.76l-2.12 6.36-6.36 2.12 2.12-6.36z'],
};
const SVGNS = 'http://www.w3.org/2000/svg';
function icon(name) {
  const s = document.createElementNS(SVGNS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'i'); s.setAttribute('aria-hidden', 'true');
  for (const d of ICONS[name] || []) {
    let n;
    if (d[0] === 'c') { const [cx, cy, r] = d.slice(1).split(','); n = document.createElementNS(SVGNS, 'circle'); n.setAttribute('cx', cx); n.setAttribute('cy', cy); n.setAttribute('r', r); }
    else if (d[0] === 'r') { const [x, y, w, h, rx] = d.slice(1).split(','); n = document.createElementNS(SVGNS, 'rect'); Object.entries({ x, y, width: w, height: h, rx }).forEach(([k, v]) => n.setAttribute(k, v)); }
    else { n = document.createElementNS(SVGNS, 'path'); n.setAttribute('d', d[0] === 'f' ? d.slice(1) : d); if (d[0] === 'f') n.setAttribute('class', 'fill'); }
    s.append(n);
  }
  return s;
}
const asigName = id => UNIR.asignaturas.find(a => a.id === id)?.t || ({ general: 'TFG / Campus' }[id] || id);
// Clave estable por contenido: la posición en la lista cambia cada vez que el robot del campus la actualiza
const clave = (pre, ...x) => pre + ':' + x.join('-').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70);
const kEnt = e => clave('ent', e.asig, e.t), kHito = h => clave('hito', h.t);
const estado = it => st.items[it.id]?.estado || it.estado;
const isDone = k => !!st.log[today()]?.[k];
const setDone = (k, v) => { const d = today(); st.log[d] ||= {}; if (v) st.log[d][k] = true; else delete st.log[d][k]; save(); };
const nTemas = a => +(st.cfg['temas_' + a.id] || a.temas);
const taiExamen = () => st.cfg.taiExamen || st.taiCampus?.examDate || TAI.examen;

// ───────────── Motor del plan diario ─────────────
function modo() {
  const t = today();
  if (t >= iso(new Date(UNIR.examenes.desde + 'T00:00').getTime() - 14 * 864e5) && t <= UNIR.examenes.hasta) return 'examenes';
  const te = taiExamen(); if (te && days(te) >= 0 && days(te) <= 30) return 'tai';
  return 'normal';
}
function rondaUnir() {
  // Ronda de repaso = mínimo de repasos de cualquier tema. Siguiente tema = el primero que aún no tenga esa ronda en todas las asignaturas.
  let ronda = Infinity;
  for (const a of UNIR.asignaturas) for (let k = 1; k <= nTemas(a); k++) ronda = Math.min(ronda, (st.unir[a.id]?.[k] || []).length);
  const tema = a => { for (let k = 1; k <= nTemas(a); k++) if ((st.unir[a.id]?.[k] || []).length <= ronda) return k; return null; };
  return { ronda: ronda + 1, tema };
}
function planHoy() {
  const m = modo(), out = [], dow = new Date().getDay() || 7;
  // 1. Entregas en los próximos 10 días
  UNIR.entregas.forEach((e, i) => {
    const d = days(e.f); const k = kEnt(e);
    if (d >= 0 && d <= 10 && (!st.tasks[k] || isDone(k))) out.push({ k, area: 'UNIR', asig: e.asig, urg: d <= 3, t: `Entrega ${d === 0 ? 'HOY' : 'en ' + d + ' días'}: ${e.t}`, sub: asigName(e.asig) + ' · ' + e.f + (e.h ? ' ' + e.h : ''), perm: true });
  });
  // 2. Clases de hoy
  const clasesHoy = UNIR.clasesFechadas?.length ? UNIR.clasesFechadas.filter(c => c.f === today()) : UNIR.clases.filter(c => c.dow === dow);
  clasesHoy.forEach(c => out.push({ k: 'clase:' + c.asig, area: 'UNIR', asig: c.asig, t: `Clase ${c.h}: ${asigName(c.asig)}`, sub: c.nota || 'En directo o grabada' }));
  (UNIR.eventos || []).filter(e => e.f === today()).forEach((e, i) => out.push({ k: 'evt:' + e.f + i, area: 'UNIR', urg: true, t: `${e.h} · ${e.t}`, sub: 'Evento del campus' }));
  (UNIR.tests || []).filter(x => days(x.f) >= 0 && days(x.f) <= 3 && (!st.tasks[`test:${x.asig}:${x.tema}`] || isDone(`test:${x.asig}:${x.tema}`))).forEach(x => out.push({ k: `test:${x.asig}:${x.tema}`, perm: true, area: 'UNIR', asig: x.asig, urg: days(x.f) <= 1, t: `Test Tema ${x.tema} cierra ${days(x.f) === 0 ? 'HOY' : 'en ' + days(x.f) + ' d'}: ${asigName(x.asig)}`, sub: x.f + ' ' + x.h }));
  // 3. Repaso UNIR: el tema que toca en cada asignatura
  const { ronda } = rondaUnir();
  // Tema del bloque = el primero con alguna asignatura sin repasar en esta ronda; se muestra en todas las que lo tengan
  const r0 = ronda - 1, revs = (a, k) => (st.unir[a.id]?.[k] || []).length;
  const maxT = Math.max(...UNIR.asignaturas.map(nTemas));
  let K = null; for (let k = 1; k <= maxT && K === null; k++) if (UNIR.asignaturas.some(a => k <= nTemas(a) && revs(a, k) <= r0)) K = k;
  // Si hoy se ha cerrado un tema en todas las asignaturas, ese es el cupo del día: el siguiente llega mañana
  const cerradoHoy = k => { const as = UNIR.asignaturas.filter(a => k <= nTemas(a)); return as.length > 0 && as.every(a => revs(a, k) > r0) && as.some(a => (st.unir[a.id]?.[k] || []).at(-1) === today()); };
  if (m !== 'examenes') for (let k = (K || maxT + 1) - 1; k >= 1; k--) if (cerradoHoy(k)) { K = k; break; }
  if (K) {
    const reps = UNIR.asignaturas.filter(a => K <= nTemas(a));
    out.push({ group: true, area: 'UNIR', t: `Repaso UNIR (ronda ${ronda}): te toca el Tema ${K} de todas las asignaturas`,
      sub: m === 'examenes' ? 'Modo exámenes: hazlos todos hoy' : 'Es una cola: lo que no termines hoy sigue mañana',
      items: reps.map(a => ({ asig: a.id, k: `rep:${a.id}:${K}:${ronda}`, t: `${a.t} · Tema ${K}`, ...(FC.hay(a.id, K) ? { url: `#tarjetas/${a.id}/${K}`, sub: `${FC.hay(a.id, K)} tarjetas de este tema` } : {}), checked: revs(a, K) > r0,
        onDone: () => { st.unir[a.id] ||= {}; (st.unir[a.id][K] ||= []).push(today()); },
        onUndo: () => { st.unir[a.id]?.[K]?.pop(); } })) });
  }
  { const fcs = FC.tarea(); if (fcs) out.push(fcs); }
  // 4. TAI
  const studied = taiStudied(), taiHoy = Object.keys(st.log[today()] || {}).find(k => k.startsWith('tai-tema:')); const nextTai = taiHoy ? +taiHoy.split(':')[1] : (() => { for (let k = 1; k <= TAI.temas; k++) if (!studied.has(k)) return k; return null; })();
  if (m !== 'examenes' && nextTai) out.push({ k: 'tai-tema:' + nextTai, area: 'TAI', t: `TAI: ${taiTit(nextTai)}`, sub: 'Lectura en TAI Campus + audio de NotebookLM', url: TAI.app, onDone: () => { st.tai.temas[nextTai] = today(); }, onUndo: () => { delete st.tai.temas[nextTai]; } });
  const tHoy = taiTests().filter(t => t.f === today());
  out.push({ k: 'tai-test', area: 'TAI', t: `TAI: test de ${m === 'tai' ? 50 : TAI.testDiario} preguntas`, sub: tHoy.length ? `Hecho en TAI Campus: ${tHoy.map(t => t.n.toFixed(1)).join(', ')}` : 'Se marca solo al hacerlo en TAI Campus', url: TAI.app, ...(tHoy.length ? { checked: true } : {}) });
  // 5. Certificación en curso (pausada en modo exámenes)
  if (m === 'normal') {
    const c = ITEMS.find(i => estado(i) === 'doing');
    if (c) out.push({ k: 'cert:' + c.id, area: 'Ruta', t: `45 min: ${c.t}`, sub: c.area, url: c.url });
  }
  // 5b. Proyecto del día (días temáticos), solo fuera del modo exámenes
  if (m !== 'examenes') { const pd = proyectoDelDia(); if (pd) out.push(pd); }
  // 6. Inglés
  out.push({ k: 'ingles', area: 'Inglés', t: 'Inglés C1: 20 min', sub: 'Reading/Use of English o listening en el metro' });
  return { m, out, K, r0 };
}

// ───────────── Temporizador en tiempo real ─────────────
function toggleTimer(k, area, t) {
  const now = Date.now();
  if (st.timer) {
    const min = Math.round((now - st.timer.start) / 60000);
    const d = today(); st.mins[d] ||= {}; st.mins[d][st.timer.area] = (st.mins[d][st.timer.area] || 0) + min;
    const same = st.timer.k === k; st.timer = null; save();
    if (same) return render();
  }
  st.timer = { k, area, t: t || '', start: now }; save(); render(); abrirFoco();
  try { if (window.Notification && Notification.permission === 'default') Notification.requestPermission(); } catch {}
}
setInterval(() => {
  tickFoco();
  const n = document.getElementById('clock'); if (!n) return;
  if (!st.timer) { document.title = 'Cyber Roadmap'; n.className = 'clock'; return (n.textContent = ''); }
  const s = Math.floor((Date.now() - st.timer.start) / 1000);
  const P = 25 * 60, B = 5 * 60, cyc = s % (P + B), focus = cyc < P, left = focus ? P - cyc : P + B - cyc, n2 = Math.floor(s / (P + B)) + 1;
  n.textContent = `${focus ? 'Foco' : 'Descanso'} ${n2}: ${st.timer.area}, quedan ${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')} (total ${Math.floor(s / 60)} min)`;
  n.className = 'clock ' + (focus ? 'focus' : 'break');
  document.title = st.timer ? `${focus ? 'Foco' : 'Descanso'} ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} - Cyber Roadmap` : 'Cyber Roadmap';
  const phase = focus ? 'f' + n2 : 'b' + n2;
  if (phase !== st.timer.phase) { if (st.timer.phase) { toast(focus ? 'Vuelve al foco: otro pomodoro' : 'Descanso de 5 min: levántate y bebe agua'); try { if (Notification.permission === 'granted') new Notification('Cyber Roadmap', { body: focus ? 'Vuelve al foco' : 'Toca descanso' }); } catch {} } st.timer.phase = phase; saveLocal(); }
}, 1000);

// ───────────── Movimiento con propósito (se desactiva con «reducir movimiento») ─────────────
const calma = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const vt = fn => (document.startViewTransition && !calma()) ? document.startViewTransition(fn) : fn();
let recienHecho = null, pctPrevio = null, reglaVista = false;

const FRASES = ['Hecho', 'Uno menos', 'Así se avanza', 'Sigue así', 'Bien jugado'];
function toast(msg) { const t = document.getElementById('toast'); if (!t) return; t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 1600); }

// ───────────── Proyectos (catálogo privado; nada personal en el código público) ─────────────
const temaActual = () => { const r0 = rondaUnir().ronda - 1; for (let k = 1; k <= 20; k++) if (UNIR.asignaturas.some(a => k <= nTemas(a) && (st.unir[a.id]?.[k] || []).length <= r0)) return rondaUnir().ronda > 1 ? 20 : k; return 20; };
const FC = crearTarjetas({ el, icon, confetti: () => confetti(), toast: t => toast(t), getEstado: () => st, guardar: () => save(), pinta: () => render(), asigs: () => UNIR.asignaturas, topeTema: temaActual, examen: () => UNIR.examenes.hasta,
  temaHecho: (a, t) => (st.unir[a]?.[t] || []).at(-1) === today(), anotaTema: (a, t) => { st.unir[a] ||= {}; (st.unir[a][t] ||= []).push(today()); save(); toast('Repaso anotado'); } });
cargaTarjetas(); // la copia de este equipo, sin esperar a la red
const PROY = [], HAB = []; let PEND = {};
const PEST = [['activo', 'Activo'], ['fecha', 'Con fecha'], ['secundario', 'Secundario'], ['pausa', 'Pausa'], ['hecho', 'Hecho']];
const PWIP = 3; // proyectos personales activos a la vez
const pState = p => ({ ...p, ...(st.proy[p.id] || {}) });
const setP = (id, patch) => { st.proy[id] = { ...(st.proy[id] || {}), ...patch, f: new Date().toISOString() }; save(); render(); };
const semana = () => { const d = new Date(); const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return t.getUTCFullYear() + '-W' + String(Math.ceil(((t - y) / 864e5 + 1) / 7)).padStart(2, '0'); };
const periodo = per => per === 'mes' ? today().slice(0, 7) : semana();
// Días temáticos: un foco fijo por día para no decidir cada día (Lun..Dom)
const TEMAS_DIA = { 1: 'escritos', 2: 'nightcore', 3: 'lab-ia', 4: 'escritos', 5: '*', 6: 'canal', 0: 'revision' };
function proyectoDelDia() {
  const t = TEMAS_DIA[new Date().getDay()];
  if (t === 'revision') return { k: 'proy:revision', area: 'Proyectos', t: 'Revisión semanal (GTD): repasa Proyectos y elige la siguiente acción de cada uno', sub: 'Domingo, 20 min' };
  if (t === 'canal') { const h = HAB.find(x => x.id === 'yt-short'); return { k: 'proy:canal', area: 'Proyectos', t: 'Día de canal: graba o programa tu short y los tweets de la semana', sub: h ? 'Hábitos: ' + HAB.filter(x => x.per === 'semana').map(x => x.t).join(', ') : '' }; }
  const act = PROY.map(pState).filter(p => p.estado === 'activo' || p.estado === 'fecha').sort((x, y) => (x.prio || 9) - (y.prio || 9));
  const p = t === '*' ? act.find(x => !['escritos', 'nightcore', 'lab-ia'].includes(x.id)) || act[0] : act.find(x => x.id === t) || act[0];
  if (!p) return null;
  return { k: 'proy:' + p.id, area: 'Proyectos', t: `${p.t}: ${corto(p.next) || 'define la siguiente acción'}`, sub: 'Foco del día: 1 pomodoro como mínimo' };
}
const TIPO = { obra: ['pluma', 'var(--g-TAI)', 'Escritura'], app: ['codigo', 'var(--g-UNIR)', 'App'], lab: ['matraz', 'var(--g-Ruta)', 'Laboratorio'], canal: ['video', 'var(--g-CV)', 'Canal'], util: ['llave', 'var(--mut)', 'Utilidad'] };
const DIAS = [['L', 1, 'Escritura'], ['M', 2, 'Nightcore'], ['X', 3, 'Laboratorio'], ['J', 4, 'Escritura'], ['V', 5, 'Resto'], ['S', 6, 'Canal'], ['D', 0, 'Revisión']];
// Pasos del catálogo privado (clave = índice) más los que se añaden desde la app (clave = x + índice)
const corto = t => { t = String(t || '').trim(); const l = t.split('\n')[0]; return l.length > 140 ? l.slice(0, 137).trimEnd() + '…' : l; };
const LARGO = 8000; // tope por texto: solo protege el tamaño del archivo de datos
// Pasos de un proyecto: los del perfil, los tuyos y los que vuelcan los robots y las conversaciones (perfil.pendientes).
// `ed` guarda tus cambios de texto y tu prompt, `no` los que has quitado y `env` cuándo se mandó cada uno a Claude.
const pasos = p => { const x = st.proy[p.id] || {}, ed = x.ed || {}, no = x.no || {};
  return [...(x.extra || []).map((t, i) => ({ k: 'x' + i, t })), ...(p.backlog || []).map((t, i) => ({ k: String(i), t })),
    ...(PEND[p.id] || []).map(q => ({ k: 'c' + q.k, t: q.t, q: q.q || '', g: q.g || '', o: q.o, f: q.f, ok: !!q.ok }))]
    .filter(q => !no[q.k]).map(q => ({ ...q, ...(ed[q.k] || {}) })); };
const pasoOk = (p, x) => st.proy[p.id]?.bk?.[x.k] ?? !!x.ok;
const bkDone = p => { const bk = pasos(p); return { n: bk.length, ok: bk.filter(x => pasoOk(p, x)).length }; };
const fechaCorta = f => new Date(f + 'T00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long', ...(f.slice(0, 4) !== today().slice(0, 4) ? { year: 'numeric' } : {}) });
// Proyectos programados: siguen en Pausa hasta su fecha «desde» y entonces la app propone activarlos
const toca = () => PROY.map(pState).filter(p => p.desde && p.estado === 'pausa' && days(p.desde) <= 0).sort((x, y) => x.desde < y.desde ? -1 : 1).slice(0, 1).map(p => {
  const b = el('button', { className: 'btn', textContent: 'Activar' }); b.onclick = () => { setP(p.id, { estado: 'activo' }); toast('Activo: ' + p.t); };
  return el('div', { className: 'aviso' }, icon('proy'), el('div', { className: 'grow' }, el('b', { textContent: 'Ya puedes empezar: ' }), p.t), b); });
const ordenP = (x, y) => (x.orden ?? 99) - (y.orden ?? 99) || (x.prio || 9) - (y.prio || 9);
let abierto = null;
function vProyectos() {
  if (!PROY.length) return [el('div', { className: 'vacio' }, icon('proy'), el('b', { textContent: 'Aquí van tus proyectos' }), el('p', { textContent: 'Son privados, así que este dispositivo necesita tu token una sola vez para cargarlos.' }), (() => { const b = el('button', { className: 'btn', textContent: 'Conectar este dispositivo' }); b.onclick = () => { location.hash = 'cv'; }; return b; })())];
  const all = PROY.map(pState), act = all.filter(p => p.estado === 'activo'), hoyD = new Date().getDay(), out = [];
  const tot = all.reduce((s2, p) => { const b = bkDone(p); return [s2[0] + b.ok, s2[1] + b.n]; }, [0, 0]);
  out.push(el('section', { className: 'phead' },
    el('div', { className: 'pstat' }, anillo(tot[1] ? tot[0] / tot[1] : 0, 64), el('div', {}, el('b', { className: 'num', textContent: `${tot[0]}/${tot[1]}` }), el('small', { textContent: 'pasos hechos' }))),
    el('div', { className: 'pstat' }, el('div', {}, el('b', { className: 'num' + (act.length > PWIP ? ' mal' : ''), textContent: `${act.length}/${PWIP}` }), el('small', { textContent: 'proyectos activos' }))),
    el('div', { className: 'week7' }, ...DIAS.map(([l, d, t]) => el('div', { className: 'wd' + (d === hoyD ? ' now' : '') }, el('b', { textContent: l }), el('small', { textContent: t }))))));
  if (act.length > PWIP) out.push(el('div', { className: 'mode tai', textContent: `Tienes ${act.length} proyectos activos. Arrastra a «Secundario» los que no toquen esta temporada.` }));
  out.push(...toca(), ...vBandeja(all));
  out.push(el('h2', { textContent: 'Tablero' }), el('p', { className: 'nota', textContent: 'Arrastra para mover u ordenar (en el móvil, mantén pulsado). Pulsa una tarjeta para abrirla.' }));
  const board = el('div', { className: 'kboard' });
  for (const [e, l] of PEST) {
    const ps = all.filter(p => p.estado === e).sort(ordenP);
    const lista = el('div', { className: 'klist' }, ...ps.map(pCard)); lista.dataset.e = e;
    board.append(el('section', { className: 'kcol', 'aria-label': `${l}: ${ps.length}` }, el('div', { className: 'kh' }, el('span', { textContent: l }), el('span', { className: 'num', textContent: ps.length })), lista));
  }
  out.push(board); arrastrable(board.querySelectorAll('.klist'), 'proyectos', soltarProyecto);
  out.push(el('h2', { textContent: 'Hábitos' }), el('div', { className: 'habits' }, ...HAB.map(h => {
    const per = periodo(h.per), n = st.hab[per]?.[h.id] || 0;
    const plus = el('button', { className: 'tb', 'aria-label': 'Sumar ' + h.t }, icon('mas')); plus.onclick = () => { st.hab[per] ||= {}; st.hab[per][h.id] = n + 1; save(); if (n + 1 === h.meta) { toast('Hábito cumplido'); confetti(); } render(); };
    const minus = el('button', { className: 'tb', 'aria-label': 'Restar ' + h.t, disabled: !n }, icon('menos')); minus.onclick = () => { if (!n) return; st.hab[per][h.id] = n - 1; save(); render(); };
    return el('div', { className: 'habit' }, el('div', { className: 'hring' }, anillo(n / h.meta, 48, n >= h.meta ? 'var(--ok)' : 'var(--ac)'), el('b', { className: 'num', textContent: `${n}/${h.meta}` })),
      el('span', { className: 'grow' }, h.url ? el('a', { href: /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(h.url) || safeUrl(h.url) ? h.url : '#', target: '_blank', rel: 'noopener noreferrer', textContent: h.t }) : h.t, el('small', { textContent: h.nota || (h.per === 'mes' ? 'Este mes' : 'Esta semana') })), minus, plus);
  })));
  out.push(el('h2', { textContent: 'Taller de escritura' }), taller());
  return out;
}
// Bandeja de entrada (GTD): se captura desde cualquier vista y aquí se decide a qué proyecto va
const capturar = t => { t = t.trim().slice(0, LARGO); if (!t) return; st.inbox[Date.now().toString(36)] = { t, f: today() }; save(); render(); toast('Guardado en la bandeja'); };
function vBandeja(all) {
  const pend = Object.entries(st.inbox).filter(([, x]) => !x.h).sort((a, b) => a[0] < b[0] ? 1 : -1);
  const inp = el('input', { type: 'text', className: 'grow', placeholder: 'Apunta una idea o tarea y decide luego', maxLength: LARGO, 'aria-label': 'Nueva entrada en la bandeja' });
  const f = el('form', { className: 'row' }, inp, el('button', { textContent: 'Guardar' })); f.onsubmit = ev => { ev.preventDefault(); capturar(inp.value); };
  return [el('h2', { textContent: pend.length ? `Bandeja (${pend.length})` : 'Bandeja' }), f, ...pend.map(([id, x]) => {
    const fin = el('button', { className: 'tb', 'aria-label': 'Descartar: ' + x.t, title: 'Descartar o hecho' }, icon('check')); fin.onclick = () => { st.inbox[id] = { ...x, h: true }; save(); render(); };
    const a = el('select', { 'aria-label': 'Mover a un proyecto: ' + x.t }, el('option', { value: '', textContent: 'Mover a…' }), ...all.filter(p => p.estado !== 'hecho').map(p => el('option', { value: p.id, textContent: p.t })));
    a.onchange = () => { if (!a.value) return; st.inbox[id] = { ...x, h: true }; const p = all.find(q => q.id === a.value); toast('Añadido a ' + p.t); setP(p.id, { extra: [...(st.proy[p.id]?.extra || []), x.t] }); };
    return el('div', { className: 'entrada' }, el('span', { className: 'grow', textContent: x.t }), a, fin);
  })];
}
// Arrastrar y soltar con SortableJS (MIT, servido desde el propio repositorio): ratón y táctil
function arrastrable(listas, grupo, alSoltar) {
  if (!window.Sortable) return;
  listas.forEach(l => window.Sortable.create(l, { group: grupo, draggable: '[data-id]', filter: 'button,select,a,input', preventOnFilter: false, animation: calma() ? 0 : 180, delay: 180, delayOnTouchOnly: true, touchStartThreshold: 5, ghostClass: 'fantasma', chosenClass: 'cogida', scrollSensitivity: 80, onEnd: ev => { if (ev.from !== ev.to || ev.oldIndex !== ev.newIndex) alSoltar(ev.item.dataset.id, ev.to); } }));
}
function soltarProyecto(id, lista) {
  const e = lista.dataset.e, ahora = new Date().toISOString(), antes = pState(PROY.find(p => p.id === id)).estado;
  [...lista.querySelectorAll('[data-id]')].forEach((n, i) => { const k = n.dataset.id, x = st.proy[k] || {}; if (k === id || x.orden !== i) st.proy[k] = { ...x, orden: i, ...(k === id ? { estado: e } : {}), f: ahora }; });
  save(); render(); if (antes !== e) { toast('Movido a ' + PEST.find(x => x[0] === e)[1]); if (e === 'hecho') confetti(); }
}
const abrirProyecto = id => { abierto = id; pintarPanel(); };
function pCard(p) {
  const [ic, col] = TIPO[p.tipo] || TIPO.util, b = bkDone(p), d = p.fecha ? days(p.fecha) : null, espera = p.desde && p.estado === 'pausa' && days(p.desde) > 0;
  const t = el('button', { className: 'kt', textContent: p.t }); t.onclick = () => abrirProyecto(p.id);
  const c = el('article', { className: 'kcard' }, el('div', { className: 'kr' }, el('span', { className: 'kic' }, icon(ic)), t, b.n ? el('span', { className: 'kan', title: `${b.ok} de ${b.n} pasos` }, anillo(b.ok / b.n, 22, 'var(--tc)', 3)) : null),
    p.next ? el('p', { textContent: corto(p.next) }) : null,
    (d !== null || espera || (p.prio <= 2 && p.estado === 'activo')) ? el('div', { className: 'meta' }, p.prio <= 2 && p.estado === 'activo' ? el('span', { className: 'tag badge', textContent: 'Prioridad ' + p.prio }) : null, espera ? el('span', { textContent: 'Empieza el ' + fechaCorta(p.desde) }) : null, d !== null ? el('span', { textContent: d >= 0 ? `Quedan ${d} días` : `Venció hace ${-d} días` }) : null) : null);
  c.dataset.id = p.id; c.style.setProperty('--tc', col); c.onclick = ev => { if (!ev.target.closest('button,a')) abrirProyecto(p.id); };
  return c;
}
// Panel lateral con <dialog>: el foco queda dentro y se cierra con Escape o pulsando fuera
const panel = el('dialog', { className: 'panel', 'aria-label': 'Detalle del proyecto' }); document.body.append(panel);
panel.addEventListener('close', () => { abierto = pasoAb = null; render(); }); panel.addEventListener('click', ev => { if (ev.target === panel) panel.close(); });
let pasoAb = null;
// Guarda mientras se escribe, sin repintar: así no se pierde el cursor ni el clic siguiente
const anota = (id, patch) => { st.proy[id] = { ...(st.proy[id] || {}), ...patch, f: new Date().toISOString() }; save(); };
const area = (f, value, placeholder, etiqueta, alEscribir, rows = 1) => { const a = el('textarea', { value, placeholder, rows, maxLength: LARGO, 'aria-label': etiqueta }); a.dataset.f = f; a.oninput = () => alEscribir(a.value); return a; };
// Mandar a Claude: abre la conversación con el texto escrito (el Intro final es tuyo) y lo deja también copiado
const enApp = () => { try { return localStorage.getItem('cyberRoadmap.enApp') === '1'; } catch { return false; } }; // por dispositivo: el móvil no tiene esa app
const CHAT = /^https:\/\/claude\.ai\/[\w\-/]+$/;
const paraClaude = (p, x, enSuChat) => [`Proyecto: ${p.t}`, p.repo ? `Repositorio: ${p.repo}` : '', !enSuChat && CHAT.test(st.proy[p.id]?.chat || '') ? `Conversación anterior de este proyecto: ${st.proy[p.id].chat} (consúltala si puedes buscar en mis chats; si no, dímelo y sigue con el repositorio)` : '', `Tarea: ${x.t.trim()}`, '', x.q?.trim() || 'Revisa cómo está ahora, dime el plan en pocas líneas y empieza. Trabaja en ciclo PDCA, con QA y la versión anterior a mano por si hay que revertir.', '',
  'Al terminar, apunta en mi Cyber Roadmap lo que quede pendiente con la skill volcar-pendientes. Si no la tienes, dame la lista con «- » delante de cada tarea para pegarla.'].filter((l, i, a) => l || a[i - 1]).join('\n');
// Copia con la página todavía en primer plano. El respaldo síncrono cubre los navegadores que rechazan el portapapeles moderno.
async function copiar(txt, dentro = document.body) {
  try { await navigator.clipboard.writeText(txt); return true; } catch { /* respaldo */ }
  const t = el('textarea', { value: txt, className: 'sr', 'aria-hidden': 'true' }); dentro.append(t); t.select(); let ok = false;
  try { ok = document.execCommand('copy'); } catch { /* sin permiso */ } t.remove(); return ok;
}
const abreClaude = u => { if (enApp() && /ai\/(new|chat|project)\b/.test(u)) el('a', { href: u.replace('https:', 'claude:') }).click(); else window.open(u, '_blank', 'noopener'); };
const envio = el('dialog', { className: 'envio', 'aria-label': 'Enviar a Claude' }); document.body.append(envio);
envio.addEventListener('click', ev => { if (ev.target === envio) envio.close(); });
// Con la extensión de extension/ instalada, el play escribe en la conversación vinculada. La tarea viaja en el fragmento de la
// dirección, que no se envía a ningún servidor, y la extensión comprueba que la visita viene de aquí. Sin ella, abre un chat nuevo ya escrito.
const puente = () => document.documentElement.dataset.puente === '1';
const abreEnSuChat = (chat, txt) => { const a = el('a', { href: chat + '#cyber-roadmap=' + encodeURIComponent(txt), target: '_blank', rel: 'noopener', referrerPolicy: 'origin' }); document.body.append(a); a.click(); a.remove(); };
async function aClaude(p, x, pegar) {
  const chat = CHAT.test(st.proy[p.id]?.chat || '') ? st.proy[p.id].chat : '', directo = chat && puente() && !pegar, txt = paraClaude(p, x, directo || pegar), cabe = txt.length <= 13500, nueva = 'https://claude.ai/new' + (cabe ? '?q=' + encodeURIComponent(txt) : '');
  const hecho = () => { envio.close(); setP(p.id, { env: { ...(st.proy[p.id]?.env || {}), [x.k]: today() } }); };
  if (directo) { abreEnSuChat(chat, txt); hecho(); return toast('Abierto en su conversación: revisa y pulsa Intro'); }
  if (cabe && !(pegar && chat)) { abreClaude(nueva); hecho(); return toast('Abierto en Claude con el texto escrito: pulsa Intro'); }
  // Claude no deja escribir desde fuera en una conversación ya empezada: primero se copia y, con el texto asegurado, se abre
  const tx = el('textarea', { value: txt, readOnly: true, rows: 7, 'aria-label': 'Texto para Claude' }), est = el('p', { role: 'status', textContent: 'Copiando el texto…' });
  const ab = el('button', { className: 'pri' }, icon('play'), chat ? 'Abrir la conversación' : 'Abrir Claude'); ab.onclick = () => { abreClaude(chat || nueva); hecho(); };
  const no = el('button', { textContent: 'Cancelar' }); no.onclick = () => envio.close();
  envio.replaceChildren(el('h2', { textContent: chat ? 'Enviar a la conversación del proyecto' : 'Enviar a Claude' }), est, tx, el('div', { className: 'row' }, ab, no));
  if (!envio.open) envio.showModal(); ab.focus();
  const ok = await copiar(txt, envio); est.textContent = ok ? 'Texto copiado. Abre la conversación, haz clic donde se escribe y pega con Ctrl+V.' : 'El navegador no me ha dejado copiar. Copia el texto de abajo con Ctrl+C y pégalo en la conversación.';
  if (!ok) { tx.focus(); tx.select(); } else ab.focus();
}
function pasoFila(p, x) {
  const ok = pasoOk(p, x), ab = pasoAb === x.k, cb = el('input', { type: 'checkbox', checked: ok, 'aria-label': 'Hecho: ' + x.t.slice(0, 80) }); cb.dataset.f = 'b' + x.k;
  cb.onchange = () => { const n = bkDone(p), si = cb.checked; setP(p.id, { bk: { ...(st.proy[p.id]?.bk || {}), [x.k]: si } }); if (si) { if (n.ok + 1 === n.n) { confetti(); toast('Todos los pasos hechos'); } else toast('Paso completado'); } };
  const env = st.proy[p.id]?.env?.[x.k], pie = [x.o === 'chat' ? 'De una conversación' + (x.f ? ', ' + fechaCorta(x.f) : '') : '', env ? 'Enviado a Claude el ' + fechaCorta(env) : '', x.q?.trim() && !ab ? 'Con prompt' : ''].filter(Boolean).join('. ');
  const tt = el('span', { className: 'tt', textContent: x.t }), tx = el('button', { className: 'ptxt', 'aria-expanded': String(ab), title: ab ? 'Cerrar' : 'Editar tarea y prompt' }, tt, pie ? el('small', { textContent: pie }) : null); if (!pie) tx.replaceChildren(tt);
  tx.dataset.f = 't' + x.k; tx.onclick = () => { pasoAb = ab ? null : x.k; pintarPanel(); };
  const go = el('button', { className: 'tb', 'aria-label': 'Enviar a Claude: ' + x.t.slice(0, 80), title: 'Enviar a Claude' }, icon('play')); go.dataset.f = 'g' + x.k; go.onclick = () => aClaude(p, { ...x, ...(st.proy[p.id]?.ed?.[x.k] || {}) });
  const fila = el('div', { className: 'paso' + (ok ? ' ok' : '') + (ab ? ' ab' : '') }, el('label', { className: 'task' }, cb), tx, go);
  if (ab) {
    const ed = c => { anota(p.id, { ed: { ...(st.proy[p.id]?.ed || {}), [x.k]: { t: x.t, q: x.q || '', ...(st.proy[p.id]?.ed?.[x.k] || {}), ...c } } }); if (c.t !== undefined) tt.textContent = c.t; };
    const sig = el('button', { textContent: 'Poner como siguiente' }); sig.onclick = () => { setP(p.id, { next: tt.textContent }); toast('Es tu siguiente acción'); };
    const env2 = el('button', { className: 'pri' }, icon('play'), 'Enviar a Claude'); env2.onclick = go.onclick;
    const pega = !puente() && CHAT.test(st.proy[p.id]?.chat || '') ? el('button', { textContent: 'Copiar y abrir su conversación' }) : null; if (pega) pega.onclick = () => aClaude(p, { ...x, ...(st.proy[p.id]?.ed?.[x.k] || {}) }, true);
    const fuera = el('button', { textContent: 'Quitar' }); fuera.onclick = () => { pasoAb = null; setP(p.id, { no: { ...(st.proy[p.id]?.no || {}), [x.k]: true } }); toast('Quitado. Puedes recuperarlo abajo'); };
    fila.append(el('div', { className: 'pedit' }, el('h3', { textContent: 'Tarea' }), area('et' + x.k, x.t, 'Qué hay que hacer', 'Texto de la tarea', v => ed({ t: v }), 2),
      el('h3', { textContent: 'Prompt para Claude' }), area('eq' + x.k, x.q || '', 'Opcional. Si lo dejas vacío, se envía la tarea con el nombre del proyecto y tu forma de trabajar', 'Prompt para Claude', v => ed({ q: v }), 4),
      el('div', { className: 'row' }, ...[env2, pega, sig, fuera].filter(Boolean))));
  }
  return fila;
}
function pintarPanel() {
  const raw = abierto && PROY.find(x => x.id === abierto); if (!raw) { if (panel.open) panel.close(); return; }
  const p = pState(raw), [ic, col, tipo] = TIPO[p.tipo] || TIPO.util, b = bkDone(p), act = panel.contains(document.activeElement) ? document.activeElement : null, foco = act?.dataset.f, cur = act?.tagName === 'TEXTAREA' ? [act.selectionStart, act.selectionEnd] : null, borrador = panel.dataset.p === p.id ? panel.querySelector('[data-f="nuevo"]')?.value || '' : '';
  const close = el('button', { className: 'tb', 'aria-label': 'Cerrar' }, icon('cerrar')); close.onclick = () => panel.close();
  const max = el('button', { className: 'tb maxi', 'aria-label': 'Pantalla completa', 'aria-pressed': String(!!st.cfg.panelMax), title: st.cfg.panelMax ? 'Reducir' : 'Pantalla completa' }, icon(st.cfg.panelMax ? 'reduce' : 'amplia')); max.dataset.f = 'max'; max.onclick = () => { st.cfg.panelMax = !st.cfg.panelMax; save(); pintarPanel(); };
  const est = el('div', { className: 'seggroup', role: 'group', 'aria-label': 'Estado' }, ...PEST.map(([v, l]) => { const x = el('button', { className: v === p.estado ? 'on' : '', textContent: l, 'aria-pressed': String(v === p.estado) }); x.dataset.f = 'e' + v; x.onclick = () => { setP(p.id, { estado: v }); if (v === 'hecho') confetti(); }; return x; }));
  const nx = area('next', p.next || '', 'Un paso concreto que puedas empezar ya', 'Siguiente acción', v => anota(p.id, { next: v }), 2);
  const foc = el('button', { className: 'pri' }, icon('play'), 'Empezar 25 min'); foc.onclick = () => { panel.close(); if (st.timer?.k !== 'proy:' + p.id) toggleTimer('proy:' + p.id, 'Proyectos', p.t); };
  const hecha = el('button', {}, icon('check'), 'Hecha'); hecha.onclick = () => { if (!nx.value.trim()) return; setDone('pa:' + p.id + ':' + Date.now().toString(36), true); const q = pasos(p).find(x => !pasoOk(p, x) && x.t !== nx.value); toast(q ? 'Hecha. Te propongo el siguiente paso' : 'Hecha'); setP(p.id, { next: q ? q.t : '' }); };
  const ps = pasos(p), faltan = ps.filter(x => !pasoOk(p, x)), hechos = ps.filter(x => pasoOk(p, x)), resto = []; let g = '';
  const ya = faltan.filter(x => x.t !== p.next), luego = ya.slice(0, 3); // a la vista, solo los tres siguientes
  for (const x of ya.slice(3)) { const y = x.k[0] === 'c' ? x.g || 'De tus conversaciones' : ''; if (y !== g) { g = y; resto.push(el('h4', { textContent: y })); } resto.push(pasoFila(p, x)); }
  const nv = area('nuevo', borrador, 'Añadir una tarea', 'Nueva tarea', () => {}, 1); 
  nv.title = 'Tan larga como quieras. Si pegas una lista con guiones, se crea un paso por línea';
  const fn = el('form', { className: 'nuevo' }, nv, el('div', { className: 'row' }, el('button', { textContent: 'Añadir' })));
  fn.onsubmit = ev => { ev.preventDefault(); const v = nv.value.trim(); if (!v) return; const li = v.split('\n').filter(l => l.trim()), varios = li.length > 1 && li.every(l => /^\s*[-*•]\s/.test(l)); nv.value = '';
    setP(p.id, { extra: [...(st.proy[p.id]?.extra || []), ...(varios ? li.map(l => l.replace(/^\s*[-*•]\s+(\[[ x]\]\s*)?/, '')) : [v])] }); toast(varios ? `${li.length} pasos añadidos` : 'Paso añadido'); };
  nv.onkeydown = ev => { if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); fn.requestSubmit(); } };
  const nota = area('nota', st.proy[p.id]?.nota || '', 'Decisiones, enlaces, dudas', 'Notas', v => anota(p.id, { nota: v }), 6); nota.maxLength = 20000;
  const chat = el('input', { type: 'url', value: st.proy[p.id]?.chat || '', placeholder: 'https://claude.ai/chat/…', 'aria-label': 'Conversación de Claude del proyecto' }); chat.dataset.f = 'chat';
  chat.onchange = () => { const v = chat.value.trim().split(/[?#]/)[0]; if (v && !CHAT.test(v)) return toast('Pega un enlace de claude.ai'); setP(p.id, { chat: v }); };
  const app = el('input', { type: 'checkbox', checked: enApp() }); app.dataset.f = 'app'; app.onchange = () => { try { localStorage.setItem('cyberRoadmap.enApp', app.checked ? '1' : ''); } catch { /* sin almacenamiento */ } };
  const nq = Object.keys(st.proy[p.id]?.no || {}).length, rec = nq ? el('button', { textContent: nq === 1 ? 'Recuperar el paso quitado' : `Recuperar ${nq} pasos quitados` }) : null; if (rec) rec.onclick = () => setP(p.id, { no: {} });
  const abre = c => panel.dataset.p === p.id && !!panel.querySelector('.' + c)?.open, pliega = (c, t, ...h) => el('details', { className: 'pliega ' + c, open: abre(c) || h.some(n => n.classList?.contains('ab')) }, el('summary', { textContent: t }), ...h);
  panel.style.setProperty('--tc', col); panel.classList.toggle('max', !!st.cfg.panelMax); const y = panel.scrollTop, n = (...a) => a.filter(Boolean);
  panel.replaceChildren(
    el('div', { className: 'row ptop' }, el('h2', { className: 'grow' }, p.url ? link(p.url, p.t) : p.t), max, close),
    el('div', { className: 'pcuerpo' }, ...n(
      el('h3', { textContent: 'Ahora' }), nx, el('div', { className: 'row' }, foc, hecha),
      luego.length ? el('h3', { textContent: 'Después' }) : null, ...luego.map(x => pasoFila(p, x)), fn,
      resto.length ? pliega('resto', `Más adelante (${ya.length - 3})`, ...resto) : null,
      hechos.length || rec ? pliega('hechos', `Hechos (${hechos.length})`, ...hechos.map(x => pasoFila(p, x)), ...n(rec)) : null,
      pliega('notas', 'Notas', nota),
      pliega('ajustes', 'Estado y conversación de Claude', ...n(el('small', { textContent: tipo + (p.fecha ? `, para el ${p.fecha}` : '') + (p.obj ? `. ${p.obj}` : '') }), est,
        el('h3', { textContent: 'Conversación de Claude' }), chat, el('small', { textContent: puente() ? 'La extensión está instalada: el play escribe la tarea en esta conversación.' : 'El play abre un chat nuevo con todo escrito. Para que escriba en esta conversación, instala en este navegador la extensión de Cyber Roadmap.' }), el('label', { className: 'enapp' }, app, 'En este equipo, abrir en la app de escritorio de Claude'),
        p.tiene ? el('h3', { textContent: 'Lo que ya tiene' }) : null, p.tiene ? el('p', { textContent: p.tiene }) : null, Array.isArray(p.obras) ? el('h3', { textContent: 'Obras' }) : null, Array.isArray(p.obras) ? el('p', { textContent: p.obras.join(', ') }) : null)))));
  panel.dataset.p = p.id; if (!panel.open) panel.showModal(); panel.scrollTop = y;
  if (foco) { const q = panel.querySelector(`[data-f="${foco}"]`); q?.focus({ preventScroll: true }); if (cur && q?.setSelectionRange) q.setSelectionRange(...cur); }
}
// Taller: palabras por día, bandeja de ideas y fichas de personajes por obra
function taller() {
  const obras = PROY.find(p => p.id === 'escritos')?.obras || [];
  if (!obras.length) return el('p', { className: 'empty', textContent: 'Sin obras.' });
  const sel = obras.includes(st.cfg.obra) ? st.cfg.obra : obras[0], META = 1500;
  const tabs = el('div', { className: 'seggroup', role: 'group', 'aria-label': 'Obra' }, ...obras.map(o => { const b = el('button', { className: o === sel ? 'on' : '', textContent: o, 'aria-pressed': String(o === sel) }); b.onclick = () => { st.cfg.obra = o; save(); render(); }; return b; }));
  const E = st.escr[sel] ||= { pal: {}, ideas: [], pj: [] };
  const dias = [...Array(14)].map((_, i) => { const x = new Date(); x.setDate(x.getDate() - 13 + i); return x; });
  const tot = dias.slice(7).reduce((s, d) => s + (E.pal[iso(d)] || 0), 0), max = Math.max(500, ...dias.map(d => E.pal[iso(d)] || 0));
  const barras = el('div', { className: 'palabras', role: 'img', 'aria-label': `${tot} palabras en los últimos 7 días` }, ...dias.map(d => { const v = E.pal[iso(d)] || 0, i = el('i', { title: `${iso(d)}: ${v} palabras` }); i.style.height = Math.max(2, v / max * 100) + '%'; if (v) i.className = 'si'; return i; }));
  const pal = el('input', { type: 'number', min: 0, max: 20000, placeholder: 'Palabras de hoy', className: 'num2', 'aria-label': 'Palabras de hoy' });
  const fp = el('form', { className: 'row' }, pal, el('button', { textContent: 'Sumar' }), ...[100, 250].map(n => { const b = el('button', { type: 'button', textContent: '+' + n }); b.onclick = () => sumar(n); return b; }));
  const sumar = v => { v = Math.max(0, Math.min(20000, Math.round(v) || 0)); if (!v) return; E.pal[today()] = (E.pal[today()] || 0) + v; save(); toast(`${v} palabras más`); if (tot < META && tot + v >= META) confetti(); render(); };
  fp.onsubmit = ev => { ev.preventDefault(); sumar(+pal.value); };
  const idea = el('input', { type: 'text', placeholder: 'Una escena, una frase, un giro', maxLength: 300, className: 'grow', 'aria-label': 'Idea' }), fi = el('form', { className: 'row' }, idea, el('button', { textContent: 'Guardar idea' }));
  fi.onsubmit = ev => { ev.preventDefault(); const v = idea.value.trim(); if (!v) return; E.ideas.unshift({ f: today(), t: v }); save(); render(); };
  const pjn = el('input', { type: 'text', placeholder: 'Personaje', maxLength: 60, className: 'num2', 'aria-label': 'Nombre del personaje' }), pjd = el('input', { type: 'text', placeholder: 'Deseo, miedo, herida y cómo cambia', maxLength: 300, className: 'grow', 'aria-label': 'Descripción del personaje' }), fj = el('form', { className: 'row' }, pjn, pjd, el('button', { textContent: 'Añadir ficha' }));
  fj.onsubmit = ev => { ev.preventDefault(); const n = pjn.value.trim(); if (!n) return; E.pj.push({ n, d: pjd.value.trim() }); save(); render(); };
  return el('div', {}, tabs, el('div', { className: 'taller' },
    el('div', {}, el('div', { className: 'pstat' }, anillo(tot / META, 64, tot >= META ? 'var(--ok)' : 'var(--ac)'), el('div', {}, el('b', { className: 'num', textContent: tot.toLocaleString('es-ES') }), el('small', { textContent: `de ${META.toLocaleString('es-ES')} palabras esta semana` })), barras), fp, el('p', { className: 'nota', textContent: 'Truco de Hemingway: para a mitad de frase y mañana arrancas solo.' })),
    el('div', {}, el('h3', { textContent: 'Ideas' }), fi, ...E.ideas.slice(0, 12).map(x => el('div', { className: 'entrada' }, el('span', { className: 'grow', textContent: x.t }), el('small', { className: 'mono', textContent: x.f.slice(5) }))),
      el('h3', { textContent: 'Personajes' }), fj, el('div', { className: 'fichas' }, ...E.pj.map(x => el('div', { className: 'ficha' }, el('b', { textContent: x.n }), x.d ? el('p', { textContent: x.d }) : null))))));
}

// ───────────── Modo foco: pantalla completa con cuenta atrás ─────────────
const focoD = el('dialog', { className: 'foco', 'aria-label': 'Modo foco' }); document.body.append(focoD);
const ciclo = () => { const s = Math.floor((Date.now() - st.timer.start) / 1000), P = 1500, B = 300, c = s % (P + B), foco = c < P; return { s, foco, left: foco ? P - c : P + B - c, dur: foco ? P : B, n: Math.floor(s / (P + B)) + 1 }; };
const mmss = n => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
function abrirFoco() {
  if (!st.timer) return;
  const fin = el('button', { className: 'pri', textContent: 'Terminar y anotar' }); fin.onclick = () => { focoD.close(); toggleTimer(st.timer.k, st.timer.area); };
  const seguir = el('button', { textContent: 'Seguir en segundo plano' }); seguir.onclick = () => focoD.close();
  focoD.replaceChildren(el('div', { className: 'fin' }, el('p', { id: 'focoE' }), el('div', { className: 'freloj' }, el('div', { id: 'focoR' }), el('b', { id: 'focoT', className: 'num' })), el('h2', { textContent: st.timer.t || st.timer.area }), el('div', { className: 'row' }, fin, seguir)));
  tickFoco(); if (!focoD.open) focoD.showModal();
}
function tickFoco() {
  if (!st.timer || !document.getElementById('focoT')) return; const c = ciclo();
  document.getElementById('focoT').textContent = mmss(c.left); document.getElementById('focoE').textContent = `${c.foco ? 'Foco' : 'Descanso'} ${c.n}`;
  document.getElementById('focoR').replaceChildren(anillo(c.left / c.dur, 260, c.foco ? 'var(--ac)' : 'var(--ok)', 8));
}

// ───────────── Buscador y captura rápida (Ctrl+K) ─────────────
const busca = el('dialog', { className: 'busca', 'aria-label': 'Buscar y capturar' }); document.body.append(busca);
busca.addEventListener('click', ev => { if (ev.target === busca) busca.close(); });
const llano = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function abrirBusca() {
  if (busca.open) return busca.close();
  document.querySelectorAll('dialog[open]').forEach(d => d.close());
  const ir = v => () => { location.hash = v; }, plan = planHoy().out.flatMap(x => x.group ? x.items.map(i => ({ ...i, area: x.area })) : [x]);
  const ops = [...VISTAS.map(([v, l]) => ({ ic: v, t: l, s: 'Ir a', f: ir(v) })),
    ...plan.filter(x => !('checked' in x ? x.checked : x.perm ? st.tasks[x.k] : isDone(x.k))).map(x => ({ ic: 'play', t: x.t, s: 'Empezar 25 min', f: () => { if (st.timer?.k !== x.k) toggleTimer(x.k, x.area || 'Otros', x.t); } })),
    ...PROY.map(pState).map(p => ({ ic: (TIPO[p.tipo] || TIPO.util)[0], t: p.t, s: 'Proyecto', f: () => { location.hash = 'proy'; setTimeout(() => abrirProyecto(p.id), 60); } })),
    ...ITEMS.map(i => ({ ic: 'ruta', t: i.t, s: ESTADOS[estado(i)], f: () => { fase = '*'; location.hash = 'ruta'; setTimeout(() => { const n = document.querySelector(`[data-id="${CSS.escape(i.id)}"]`); n?.scrollIntoView({ block: 'center' }); n?.classList.add('senal'); }, 80); } })),
    { ic: 'auto', t: 'Cambiar tema claro u oscuro', s: 'Ajuste', f: () => document.getElementById('theme').click() }];
  const inp = el('input', { type: 'text', placeholder: 'Busca, o escribe una idea para guardarla', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'buscaL', 'aria-label': 'Buscar o capturar', autocomplete: 'off', maxLength: 300 });
  const ul = el('div', { id: 'buscaL', role: 'listbox', 'aria-label': 'Resultados' }); let vis = [], pos = 0;
  const marca = () => { [...ul.children].forEach((n, i) => n.setAttribute('aria-selected', String(i === pos))); ul.children[pos]?.scrollIntoView({ block: 'nearest' }); inp.setAttribute('aria-activedescendant', 'bo' + pos); };
  const pinta = () => { const q = llano(inp.value.trim()), pal = q.split(/\s+/);
    vis = q ? ops.filter(o => pal.every(w => llano(o.t + ' ' + o.s).includes(w))).slice(0, 12) : ops.slice(0, 12); if (q) vis.push({ ic: 'mas', t: inp.value.trim(), s: 'Guardar en la bandeja', f: () => capturar(inp.value) });
    pos = 0; ul.replaceChildren(...vis.map((o, i) => { const n = el('div', { id: 'bo' + i, role: 'option', className: 'bop' }, icon(o.ic), el('span', { className: 'grow', textContent: o.t }), el('small', { textContent: o.s })); n.onclick = () => { busca.close(); o.f(); }; n.onpointermove = () => { if (pos !== i) { pos = i; marca(); } }; return n; })); marca(); };
  inp.oninput = pinta; inp.onkeydown = ev => { if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); pos = (pos + (ev.key === 'ArrowDown' ? 1 : -1) + vis.length) % vis.length; marca(); } else if (ev.key === 'Enter') { ev.preventDefault(); const o = vis[pos]; if (o) { busca.close(); o.f(); } } };
  busca.replaceChildren(inp, ul); pinta(); busca.showModal(); inp.focus();
}
document.getElementById('buscar').onclick = abrirBusca;
document.addEventListener('keydown', ev => { if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') { ev.preventDefault(); abrirBusca(); } });

// ───────────── Vistas ─────────────
// [id, etiqueta, etiqueta corta en la barra inferior del móvil]
const VISTAS = [['hoy', 'Hoy', 'Hoy'], ['semana', 'Semana', 'Semana'], ['unir', 'UNIR', 'UNIR'], ['tai', 'TAI', 'TAI'], ['ruta', 'Certificaciones', 'Certif.'], ['proy', 'Proyectos', 'Proyectos'], ['cv', 'CV y portfolio', 'CV']];
let vista = location.hash.slice(1) || 'hoy';
const card = (v, l, extra) => el('div', { className: 'kpi' }, el('b', { textContent: v }), el('span', { textContent: l }), extra);

function racha() { let n = 0; const d = new Date(); if (!Object.keys(st.log[today()] || {}).length) d.setDate(d.getDate() - 1); while (Object.keys(st.log[iso(d)] || {}).length) { n++; d.setDate(d.getDate() - 1); } return n; }

const hecha = x => 'checked' in x ? x.checked : x.perm ? !!st.tasks[x.k] : isDone(x.k);
function marcar(x, v) {
  if (x.perm) st.tasks[x.k] = v;
  setDone(x.k, v); if (v) toast(FRASES[Math.floor(Math.random() * FRASES.length)]);
  if (v && x.onDone) x.onDone(); if (!v && x.onUndo) x.onUndo();
  recienHecho = v ? x.k : null; save(); render();
}
function taskRow(x, parentArea) {
  const done = hecha(x);
  const cb = el('input', { type: 'checkbox', checked: done, 'aria-label': 'Hecho' });
  cb.onchange = () => marcar(x, cb.checked);
  const run = st.timer?.k === x.k;
  const tb = el('button', { className: 'tb' + (run ? ' on' : ''), title: run ? 'Parar' : 'Empezar', 'aria-label': (run ? 'Parar cronómetro: ' : 'Empezar cronómetro: ') + x.t }, icon(run ? 'stop' : 'play')); tb.onclick = () => toggleTimer(x.k, x.area || parentArea || 'Otros', x.t);
  return el('label', { className: 'task' + (done ? ' ok' : '') + (x.urg ? ' urg' : '') + (recienHecho === x.k ? ' just' : '') }, cb,
    el('span', { className: 'grow' }, el('span', { className: 'tt' }, (x.area || parentArea) ? el('span', { className: 'chip ' + (x.area || parentArea), textContent: x.area || parentArea }) : null, x.url ? link(x.url, x.t) : x.t), x.sub ? el('small', { textContent: x.sub }) : null), tb);
}

// Vista de Hoy elegida: la clásica o una de las tres pieles de hoy.js, con los mismos datos
const estrena = () => { if (!st.cfg.enfoque) { st.cfg.enfoque = 1; st.cfg.hoyVista = 'enfoque'; } }; // se aplica una vez; después manda lo que elijas
const pielHoy = () => PIELES.some(p => p[0] === st.cfg.hoyVista) ? st.cfg.hoyVista : 'enfoque';
const eligePiel = () => el('div', { className: 'seggroup elige', role: 'group', 'aria-label': 'Aspecto de Hoy' }, ...PIELES.map(([v, t]) => { const on = v === pielHoy(), b = el('button', { className: on ? 'on' : '', textContent: t, 'aria-pressed': String(on) }); b.onclick = () => { if (on) return; st.cfg.hoyVista = v; save(); vt(render); }; return b; }));
const CORTO = { apt: 'Amenazas (APT)', arq: 'Arquitecturas', mov: 'Móviles', bbdd: 'Bases de datos', wifi: 'Redes wifi' };
function ponFoto(file) { // se reduce a 560 px y se guarda en el repositorio privado, nunca en el público
  const lee = new FileReader(), im = new Image(), mal = () => toast('No se puede leer esa imagen');
  lee.onerror = im.onerror = mal; lee.onload = () => { im.src = lee.result; };
  im.onload = () => { const e = Math.min(1, 560 / Math.max(im.width, im.height)), c = el('canvas', { width: Math.round(im.width * e), height: Math.round(im.height * e) }); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); st.foto = { d: c.toDataURL('image/jpeg', .72), f: new Date().toISOString() }; save(); render(); };
  lee.readAsDataURL(file);
}
function datosPiel({ out, K, r0 }) {
  const plano = out.flatMap(x => x.group ? x.items.map(i => ({ ...i, area: x.area })) : [x]).map(x => ({ ...x, hecha: hecha(x) }));
  const studied = taiStudied(); let sig = null; for (let k = 1; k <= TAI.temas && !sig; k++) if (!studied.has(k)) sig = k;
  const reps = (a, k) => st.unir[a.id]?.[k] || [], ks = a => Array.from({ length: nTemas(a) }, (_, i) => i + 1);
  return { el, icon, link, days, iso, calma, tareas: plano, corre: st.timer?.k, marcar, pinta: render,
    tiempo: x => toggleTimer(x.k, x.area || 'Otros', x.t), asig: asigName, entregas: UNIR.entregas.filter(e => !st.tasks[kEnt(e)]), clases: UNIR.clasesFechadas || [], tests: UNIR.tests || [],
    U: { K, desde: UNIR.examenes.desde, hasta: UNIR.examenes.hasta, asignaturas: UNIR.asignaturas.map(a => ({ id: a.id, corto: CORTO[a.id] || a.t, total: nTemas(a), hechos: ks(a).filter(k => reps(a, k).length > r0).length, hoy: ks(a).filter(k => reps(a, k).at(-1) === today()), pend: ks(a).filter(k => reps(a, k).length <= r0 || reps(a, k).at(-1) === today()) })) },
    tai: { sig, total: TAI.temas, hechos: studied.size, examen: taiExamen(), hastaPausa: Math.max(0, days(UNIR.examenes.desde) - 14) }, proyectos: PROY.map(pState).filter(p => p.estado !== 'hecho'),
    sellos: st.sellos, sellar: v => { st.sellos[today()] = { v, f: new Date().toISOString() }; save(); render(); }, actividad: f => Object.keys(st.log[f] || {}).length > 0,
    foto: /^data:image\/jpeg;base64,/.test(st.foto?.d || '') ? st.foto.d : null, ponFoto };
}
function vHoy() {
  estrena();
  const plan = planHoy(), { m, out } = plan, piel = pielHoy();
  const hechas = Object.keys(st.log[today()] || {}).length;
  const mins = Object.values(st.mins[today()] || {}).reduce((a, b) => a + b, 0);
  const dEx = days(UNIR.examenes.desde), te = taiExamen();
  const fecha = new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  const banner = { normal: 'Modo normal: UNIR + TAI + 1 certificación', examenes: 'Modo exámenes UNIR: las certificaciones quedan en pausa y del TAI solo haces el test', tai: 'Modo TAI: falta menos de un mes para el examen' }[m];
  const total = out.reduce((n, x) => n + (x.group ? x.items.length : 1), 0);
  const ok = out.reduce((n, x) => n + (x.group ? x.items.filter(i => i.checked).length : hecha(x) ? 1 : 0), 0);
  const pct = total ? Math.round(ok / total * 100) : 100;
  const h = new Date().getHours(), saludo = h < 14 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches';
  const ring = el('div', { className: 'ring' }, el('b', { textContent: pct + '%' })); ring.style.setProperty('--p', pctPrevio ?? 0); requestAnimationFrame(() => requestAnimationFrame(() => ring.style.setProperty('--p', pct))); pctPrevio = pct;
  if (pct === 100 && total && st.cfg.confetti !== today()) { st.cfg.confetti = today(); saveLocal(); setTimeout(confetti, 300); }
  const avisos = [...(perfil?.avisos || []).filter(v => !v.visto && !st.tasks['aviso:' + v.id]).map(v => {
      const ok = el('button', { className: 'tb', title: 'Marcar como visto', 'aria-label': 'Marcar como visto' }, icon('check')); ok.onclick = () => { st.tasks['aviso:' + v.id] = true; save(); render(); };
      return el('div', { className: 'aviso' }, icon('bell'), el('div', { className: 'grow' }, el('b', { textContent: `${v.fuente} ${v.f}: ` }), link(v.url, v.t)), ok);
    })];
  if (piel === 'enfoque') { const nov = [...avisos, ...(m === 'normal' ? toca() : [])].filter(Boolean); // una sola cosa a la vista; el resto, a un clic
    return [el('div', { id: 'clock', className: 'clock' }), enfoque(datosPiel(plan)), el('div', { className: 'enf-pie' },
      ...(nov.length ? [el('details', { className: 'mas' }, el('summary', { textContent: nov.length === 1 ? '1 aviso' : `${nov.length} avisos` }), ...nov)] : []),
      el('details', { className: 'mas' }, el('summary', { textContent: 'Reflexión del día' }), hanseiBox(), heat()),
      el('details', { className: 'mas' }, el('summary', { textContent: 'Cambiar de vista' }), eligePiel()))]; }
  if (piel !== 'clasica') return [eligePiel(), ...avisos, ...(m === 'normal' ? toca() : []), el('div', { id: 'clock', className: 'clock' }), escena(piel, datosPiel(plan)),
    el('details', { className: 'mas' }, el('summary', { textContent: 'Reflexión del día y últimos 14 días' }), hanseiBox(), heat())];
  return [eligePiel(),
    el('div', { className: 'hero' }, el('div', { className: 'hero-top' }, ring, el('div', {}, el('h2', { textContent: `${saludo}, Alberto` }),
      el('p', { textContent: fecha.charAt(0).toUpperCase() + fecha.slice(1) + `: ${ok} de ${total} tareas del plan de hoy` }),
      el('p', { textContent: pct === 100 ? 'Plan del día completado.' : pct >= 50 ? 'Vas por buen camino, no pares.' : 'Empieza por lo que está en rojo.' }))), regla()),
    el('div', { className: 'mode ' + m, textContent: banner }),
    focusCard(out),
    ...(m === 'normal' ? toca() : []),
    ...avisos,
    el('section', { className: 'kpis' },
      card(dEx > 0 ? dEx + ' d' : 'Ya', 'Exámenes UNIR (15–28 feb)'),
      card(te ? days(te) + ' d' : '¿?', te ? 'Examen TAI' : 'TAI: fecha sin publicar'),
      card(hechas, 'Hechas hoy'),
      card(mins + ' min', 'Cronometrado hoy'),
      card(racha() + ' d', 'Días seguidos')),
    el('div', { id: 'clock', className: 'clock' }),
    ...out.map(x => x.group
      ? el('div', { className: 'group' }, el('div', { className: 'gt', textContent: x.t }), el('small', { textContent: x.sub }), ...x.items.map(i => taskRow(i, x.area)))
      : taskRow(x)),
    el('h2', { textContent: '反省 Hansei · reflexión del día' }), hanseiBox(),
    el('h2', { textContent: 'Últimos 14 días' }), heat(),
  ];
}
// Siguiente acción: lo urgente primero, luego el primer pendiente (one-piece flow)
function focusCard(out) {
  const flat = out.flatMap(x => x.group ? x.items.map(i => ({ ...i, area: x.area })) : [x]);
  const done = x => 'checked' in x ? x.checked : x.perm ? !!st.tasks[x.k] : isDone(x.k);
  const nx = flat.find(x => x.urg && !done(x)) || flat.find(x => !done(x));
  if (!nx) return el('div', { className: 'focus doneall' }, el('b', { textContent: 'Todo el plan de hoy está hecho' }), el('small', { textContent: 'Escribe tu Hansei y descansa: mañana más.' }));
  const run = st.timer?.k === nx.k;
  const go = el('button', { className: 'go' }, icon(run ? 'stop' : 'play'), run ? 'Parar' : 'Empezar 25 min'); go.onclick = () => toggleTimer(nx.k, nx.area || 'Otros', nx.t);
  return el('div', { className: 'focus' + (nx.urg ? ' urg' : '') }, el('span', { className: 'lab', textContent: 'Siguiente acción' }), el('b', { textContent: nx.t }), nx.sub ? el('small', { textContent: nx.sub }) : null, go);
}
function confetti() { const c = el('div', { className: 'confetti', 'aria-hidden': 'true' }); for (let i = 0; i < 40; i++) { const s = el('i'); s.style.background = ['var(--ac)', 'var(--c-UNIR)', 'var(--c-TAI)', 'var(--c-Ruta)', 'var(--c-Ingles)'][i % 5]; s.style.left = Math.random() * 100 + '%'; s.style.animationDelay = Math.random() * .6 + 's'; c.append(s); } document.body.append(c); setTimeout(() => c.remove(), 2600); }

// Regla de campaña: de hoy a los próximos exámenes e hitos. Tocar una marca la describe y lleva a su vista.
function regla() {
  const t0 = today(), marks = [];
  const add = (f, t, go, major = false) => { if (f && f >= t0) marks.push({ f, t, go, major }); };
  const ex = UNIR.examenes;
  add(ex.desde >= t0 ? ex.desde : ex.hasta >= t0 ? t0 : null, 'Exámenes UNIR', 'unir', true);
  add(ex.extra, 'Extraordinaria UNIR', 'unir', true);
  add(taiExamen(), 'Examen TAI', 'tai', true);
  UNIR.hitos.forEach(h => add(h.f, h.t, 'unir'));
  UNIR.entregas.forEach(e => { if (!st.tasks[kEnt(e)]) add(e.f, 'Entrega: ' + e.t, 'unir'); });
  (UNIR.tests || []).forEach(x => add(x.f, `Test T${x.tema}: ${asigName(x.asig)}`, 'semana'));
  (UNIR.eventos || []).forEach(e => add(e.f, e.t, 'semana'));
  const span = Math.min(400, Math.max(90, ...marks.map(m => days(m.f) + 12)));
  const pos = f => Math.max(0, Math.min(100, days(f) / span * 100)) + '%';
  const fmt = f => new Date(f + 'T00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }).replace('.', '');
  const track = el('div', { className: 'rtrack' }, el('div', { className: 'rail' }));
  // Meses
  const d = new Date(t0 + 'T00:00'); d.setDate(1); let alt = false;
  for (d.setMonth(d.getMonth() + 1); days(iso(d)) <= span; d.setMonth(d.getMonth() + 1)) {
    const m = el('div', { className: 'rmes' + (alt ? ' alt' : ''), 'aria-hidden': 'true' }, el('span', { textContent: d.toLocaleDateString('es-ES', { month: 'short' }).replace('.', '') }));
    m.style.left = pos(iso(d)); track.append(m); alt = !alt;
  }
  if (ex.hasta >= t0) { const b = el('div', { className: 'rband', 'aria-hidden': 'true' }); b.style.left = pos(ex.desde < t0 ? t0 : ex.desde); b.style.width = `calc(${pos(ex.hasta)} - ${pos(ex.desde < t0 ? t0 : ex.desde)})`; track.append(b); }
  track.append(el('div', { className: 'rhoy', 'aria-hidden': 'true' }, el('span', { textContent: 'Hoy' })));
  const info = el('div', { className: 'rinfo', 'aria-live': 'polite' });
  const VN = Object.fromEntries(VISTAS.map(([v, l]) => [v, l]));
  const show = (m, btn, g = [m]) => {
    track.querySelectorAll('.rmk.sel').forEach(x => x.classList.remove('sel')); btn?.classList.add('sel');
    const n = days(m.f), cuando = n === 0 ? 'hoy' : n === 1 ? 'mañana' : `en ${n} días`;
    const rango = m.t === 'Exámenes UNIR' ? `${fmt(ex.desde)} al ${fmt(ex.hasta)}` : fmt(m.f);
    const go = el('button', { textContent: 'Abrir ' + VN[m.go] }); go.onclick = () => { location.hash = m.go; };
    const otros = g.filter(x => x !== m).map(x => `${x.t} (${fmt(x.f)})`).join('; ');
    info.replaceChildren(el('b', { textContent: m.t }), el('span', { textContent: `${rango}, ${cuando}` }), go, ...(otros ? [el('small', { className: 'nota', textContent: 'También: ' + otros })] : []));
  };
  // Marcas a menos del 8 % del ancho se agrupan en una sola, para que cada una sea tocable (≥ 24 px)
  const grupos = [];
  marks.sort((a, b) => a.f < b.f ? -1 : 1).forEach(m => { const g = grupos.at(-1); if (g && (days(m.f) - days(g[0].f)) / span < .08) g.push(m); else grupos.push([m]); });
  grupos.forEach(g => {
    const m = g.find(x => x.major) || g[0], txt = g.map(x => `${x.t} (${fmt(x.f)})`).join('; ');
    const b = el('button', { className: 'rmk' + (m.major ? ' major' : ''), 'aria-label': g.length > 1 ? `${g.length} fechas: ${txt}` : `${m.t}, ${fmt(m.f)}, en ${days(m.f)} días`, title: txt });
    if (m.major) b.append(el('span', { className: 'lbl' + (days(m.f) / span > .7 ? ' der' : ''), textContent: m.t.replace(' UNIR', '') }));
    b.style.left = pos(g[0].f); b.style.setProperty('--i', track.querySelectorAll('.rmk').length); b.onclick = () => show(m, b, g); track.append(b);
  });
  const prox = marks.find(m => m.major) || marks[0];
  if (prox) show(prox, null); else info.append(el('span', { className: 'nota', textContent: 'Sin exámenes ni hitos con fecha. Se añaden desde el calendario o el perfil privado.' }));
  const r = el('div', { className: 'regla' + (reglaVista ? '' : ' intro'), role: 'group', 'aria-label': 'Regla de campaña: próximos exámenes e hitos' }, track, info); reglaVista = true; return r;
}
function hanseiBox() {
  const d = today(), h = st.hansei[d] || {};
  const mk = (k, lb, ph) => { const t = el('textarea', { value: h[k] || '', placeholder: ph, rows: 2, maxLength: 500 }); t.onchange = () => { st.hansei[d] = { ...(st.hansei[d] || {}), [k]: t.value.slice(0, 500) }; save(); toast('Reflexión guardada'); }; return el('label', {}, lb, t); };
  return el('div', { className: 'group hansei' }, mk('bien', 'Qué ha ido bien hoy', '¿Qué ha ido bien hoy?'), mk('mejora', 'Qué mejoro mañana (kaizen: un cambio pequeño)', '¿Qué mejoro mañana?'));
}

// ───────────── Semana: agenda + Kaizen ─────────────
function vSemana() {
  const dias = [...Array(7)].map((_, i) => { const x = new Date(); x.setDate(x.getDate() + i); return x; });
  const agenda = el('div', { className: 'week' }, ...dias.map(x => {
    const f = iso(x), dow = x.getDay() || 7;
    const ev = [...UNIR.entregas.map((e, i) => ({ ...e, i })).filter(e => e.f === f && !st.tasks[kEnt(e)]).map(e => ({ c: 'urg', t: 'Entrega: ' + e.t, s: asigName(e.asig) })),
      ...(UNIR.clasesFechadas?.length ? UNIR.clasesFechadas.filter(c => c.f === f) : UNIR.clases.filter(c => c.dow === dow)).map(c => ({ c: 'cls', t: `${c.h} ${asigName(c.asig)}` })),
      ...(UNIR.eventos || []).filter(e => e.f === f).map(e => ({ c: 'urg', t: `${e.h} ${e.t}` })),
      ...(UNIR.tests || []).filter(x => x.f === f).map(x => ({ c: 'hito', t: `Test T${x.tema} ${asigName(x.asig)}` })),
      ...UNIR.hitos.filter(h => h.f === f).map(h => ({ c: 'hito', t: h.t }))];
    if (f >= UNIR.examenes.desde && f <= UNIR.examenes.hasta) ev.unshift({ c: 'urg', t: 'Periodo de exámenes UNIR' });
    if (taiExamen() === f) ev.unshift({ c: 'urg', t: 'Examen TAI' });
    return el('div', { className: 'day' + (f === today() ? ' now' : '') }, el('div', { className: 'dh', textContent: x.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric' }) }),
      ...(ev.length ? ev.map(e => el('div', { className: 'ev ' + e.c, title: e.s || '', textContent: e.t })) : [el('div', { className: 'ev free', textContent: 'Libre: repaso y TAI' })]));
  }));
  // Kaizen: esta semana vs la anterior
  const rango = off => [...Array(7)].map((_, i) => { const x = new Date(); x.setDate(x.getDate() - i - off); return iso(x); });
  const sum = ds => { const m = {}; let t = 0; for (const d of ds) { t += Object.keys(st.log[d] || {}).length; for (const [a2, v] of Object.entries(st.mins[d] || {})) { const k2 = a2 === 'undefined' ? 'Otros' : a2; m[k2] = (m[k2] || 0) + v; } } return { t, m, min: Object.values(m).reduce((x, y) => x + y, 0) }; };
  const A = sum(rango(0)), Bw = sum(rango(7));
  const delta = (x, y) => y ? (x >= y ? `▲ +${x - y}` : `▼ ${x - y}`) : '';
  const mejoras = rango(0).map(d => [d, st.hansei[d]?.mejora]).filter(x => x[1]);
  return [
    el('h2', { textContent: 'Próximos 7 días' }), agenda,
    el('h2', { textContent: '改善 Kaizen · revisión semanal' }),
    el('section', { className: 'kpis' }, card(A.t, `Tareas hechas ${delta(A.t, Bw.t)}`), card(A.min + ' min', `Tiempo medido ${delta(A.min, Bw.min)}`), card(racha() + ' d', 'Racha actual'), card(rango(0).filter(d => st.hansei[d]).length + '/7', 'Días con reflexión')),
    minutos14(),
    el('div', { className: 'group' }, el('div', { className: 'gt', textContent: 'Tus propuestas de mejora esta semana' }),
      ...(mejoras.length ? mejoras.map(([d, t]) => el('div', { className: 'nota', textContent: `${d.slice(5)} · ${t}` })) : [el('small', { textContent: 'Escribe cada día en Hansei qué mejorarías: aquí verás el patrón.' })])),
  ];
}

const AREAS_G = ['UNIR', 'TAI', 'Inglés', 'Ruta', 'CV', 'Proyectos', 'Otros'].map(a => ({ id: a, t: a === 'Ruta' ? 'Certificaciones' : a, c: `var(--g-${a === 'Inglés' ? 'Ingles' : a})` }));
function minutos14() {
  const dias = [...Array(14)].map((_, i) => { const x = new Date(); x.setDate(x.getDate() - 13 + i); const f = iso(x), v = {};
    for (const [a, m] of Object.entries(st.mins[f] || {})) { const k = AREAS_G.some(g => g.id === a) ? a : 'Otros'; v[k] = (v[k] || 0) + m; }
    return { et: String(x.getDate()), titulo: x.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }), v, hoy: i === 13 }; });
  const t = dias.reduce((s, d) => s + Object.values(d.v).reduce((a, b) => a + b, 0), 0);
  return el('div', {}, el('h2', { textContent: 'Tiempo por área, 14 días' }), t ? columnas('Minutos por área en los últimos 14 días', dias, AREAS_G, `${fmtHoras(t)} en total. Señala un día para ver el desglose.`) : el('p', { className: 'empty', textContent: 'Pulsa el botón de cronómetro de una tarea y aquí verás en qué se va tu tiempo.' }));
}
function heat() {
  const row = el('div', { className: 'heat', role: 'list' }); let tt = 0, tm = 0, activos = 0;
  for (let i = 13; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = iso(d); const n = Object.keys(st.log[k] || {}).length; const m = Object.values(st.mins[k] || {}).reduce((a, b) => a + b, 0);
    tt += n; tm += m; if (n) activos++;
    row.append(el('div', { className: 'cell l' + Math.min(4, n) + (i === 0 ? ' hoy' : ''), role: 'listitem', title: `${k}: ${n} tareas, ${m} min`, 'aria-label': `${k}: ${n} tareas, ${m} min` }, el('span', { textContent: k.slice(8) }))); }
  return el('div', {}, row, el('p', { className: 'nota', textContent: `${activos} de 14 días con actividad: ${tt} tareas y ${tm} min cronometrados.` }));
}

function fmtHoras(mins) {
  const m = Math.max(0, Math.round(mins || 0));
  const h = Math.floor(m / 60), r = m % 60;
  return h ? (r ? `${h} h ${r} min` : `${h} h`) : `${r} min`;
}
function grabStats() {
  const byAsig = {};
  let total = 0, vistas = 0, pendientes = 0, enCurso = 0, minsPend = 0;
  for (const a of UNIR.asignaturas) {
    const g = UNIR.grabaciones?.[a.id];
    const raw = Array.isArray(g?.items) ? g.items : [];
    const items = raw.map(x => {
      const vista = !!x.vista || !!st.tasks['grab:' + x.id];
      const quedan = !vista && Number.isFinite(x.quedan) && x.quedan > 0 ? x.quedan : 0;
      return { ...x, vista, quedan };
    });
    const t = items.length, v = items.filter(x => x.vista).length, p = t - v;
    const ec = items.filter(x => x.quedan > 0).length;
    const mp = items.reduce((s, x) => s + (x.vista ? 0 : (x.quedan || x.dur || 60)), 0);
    byAsig[a.id] = { url: g?.url || null, items, total: t, vistas: v, pendientes: p, enCurso: ec, minsPend: mp };
    total += t; vistas += v; pendientes += p; enCurso += ec; minsPend += mp;
  }
  return { byAsig, total, vistas, pendientes, enCurso, minsPend };
}

function vUnir() {
  const t = today();
  const prox = UNIR.entregas.map((e, i) => ({ ...e, i })).filter(e => e.f >= t);
  const gs = grabStats();
  const syncFecha = UNIR.grabacionesAt ? UNIR.grabacionesAt.slice(0, 16).replace('T', ' ') : null;
  return [
    el('div', { className: 'mode normal', textContent: `Exámenes: del ${UNIR.examenes.desde} al ${UNIR.examenes.hasta} (eliges el día y la sede en el campus). Extraordinaria: semana del ${UNIR.examenes.extra}.` }),
    ...FC.seccion(),
    el('h2', { textContent: 'Clases grabadas (Campus UNIR)' }),
    gs.total ? el('section', { className: 'kpis' },
      card(gs.pendientes, 'Clases por ver'),
      card(`${gs.vistas}/${gs.total}`, 'Clases vistas', el('div', { className: 'bar' }, el('i', { style: `width:${Math.round(gs.vistas / gs.total * 100)}%` }))),
      card(gs.enCurso, 'Empezadas (seguir viendo)'),
      card(fmtHoras(gs.minsPend), 'Tiempo pendiente'))
      : el('p', { className: 'empty', textContent: 'Sin datos de clases grabadas todavía. Se cargan desde el perfil privado al sincronizar.' }),
    gs.total ? el('p', { className: 'nota', textContent: (syncFecha ? `Última lectura del Campus Online: ${syncFecha}. ` : '') + 'Despliega cada asignatura abajo para ver qué clases te faltan y marcarlas al terminarlas.' }) : null,
    el('h2', { textContent: 'Entregas pendientes' }),
    prox.length ? null : el('p', { className: 'empty', textContent: 'No hay entregas pendientes. Llegan desde el perfil privado al sincronizar.' }),
    ...prox.map(e => taskRow({ k: kEnt(e), perm: true, area: 'UNIR', urg: days(e.f) <= 3, t: e.t, sub: `${asigName(e.asig)} · ${e.f} (${days(e.f)} días)` })),
    el('h2', { textContent: 'Repaso por temas' }), el('p', { className: 'nota', textContent: 'Pulsa un tema para anotar un repaso hoy. El color se intensifica con cada ronda.' }),
    el('div', { className: 'legend' }, ...[['r0', 'Sin repasar'], ['r1', '1 repaso'], ['r2', '2 repasos'], ['r3', '3 o más'], ['def', 'Apuntes definitivos'], ['int', 'Material interactivo']].map(([c, l]) => el('span', {}, el('i', { className: 'sw tema ' + c, 'aria-hidden': 'true' }), l))),
    ...UNIR.asignaturas.map(a => {
      const n = nTemas(a), exam = st.cfg['exam_' + a.id] || '';
      const inp = el('input', { type: 'date', value: exam, 'aria-label': 'Fecha de examen' }); inp.onchange = () => { st.cfg['exam_' + a.id] = inp.value; save(); render(); };
      const nt = el('input', { type: 'number', min: 1, max: 20, value: n, className: 'num', 'aria-label': 'Número de temas' }); nt.onchange = () => { st.cfg['temas_' + a.id] = Math.max(1, Math.min(20, +nt.value || a.temas)); save(); render(); };
      const temas = el('div', { className: 'temas' });
      let rep = 0, defs = 0;
      for (let k = 1; k <= n; k++) { const r = (st.unir[a.id]?.[k] || []).length; if (r) rep++; const mt = UNIR.material?.[a.id]?.[k] || {}; if (mt.definitivo) defs++;
        const desc = `${mt.titulo || 'Tema ' + k}. ${mt.definitivo ? 'Apuntes definitivos listos' : 'Sin apuntes definitivos aún'}${mt.interactivo ? '. Material interactivo' : ''}. Repasos: ${(st.unir[a.id]?.[k] || []).join(', ') || 'ninguno'}`;
        const b = el('button', { className: 'tema r' + Math.min(3, r) + (mt.definitivo ? ' def' : '') + (mt.interactivo ? ' int' : ''), textContent: `T${k}${r ? ' ×' + r : ''}`, title: desc, 'aria-label': `T${k}${r ? ' ×' + r : ''}: ${desc}` });
        b.onclick = () => { st.unir[a.id] ||= {}; (st.unir[a.id][k] ||= []).push(today()); save(); render(); toast(`Repaso anotado: ${mt.titulo || a.t + ', tema ' + k}`); }; temas.append(b); }
      const pr = Math.round(rep / n * 100);
      const ga = gs.byAsig[a.id];
      let clasesBox = null;
      if (ga?.total) {
        const pend = ga.items.filter(x => !x.vista), seen = ga.items.filter(x => x.vista);
        const campusLnk = ga.url ? link(ga.url, 'Abrir Clases en Campus UNIR') : null;
        if (campusLnk instanceof Element) campusLnk.append(icon('ext'));
        const sumTxt = ga.pendientes
          ? `${ga.pendientes} ${ga.pendientes === 1 ? 'clase pendiente' : 'clases pendientes'} (${fmtHoras(ga.minsPend)})`
          : 'Todas las clases vistas';
        clasesBox = el('details', { className: 'clases-det' },
          el('summary', {},
            el('span', { className: ga.pendientes ? 'cl-pend' : 'cl-ok', textContent: sumTxt }),
            el('span', { textContent: `${ga.vistas}/${ga.total} vistas${ga.enCurso ? ` · ${ga.enCurso} empezadas` : ''}` })),
          campusLnk ? el('p', { className: 'cl-link' }, campusLnk) : null,
          ...pend.map(x => taskRow({
            k: 'grab:' + x.id, perm: true, area: 'UNIR',
            t: x.t,
            sub: `${x.f}${x.h ? ' · ' + x.h : ''}${x.dur ? ' · ' + x.dur + ' min' : ''}${x.quedan ? ' · quedan ' + x.quedan + ' min' : ''}`
          })),
          seen.length ? el('div', { className: 'cl-vistas' },
            el('small', { className: 'nota', textContent: `Ya vistas (${seen.length}):` }),
            el('ul', {}, ...seen.map(x => el('li', { className: 'mini' }, el('span', { className: 'mono', textContent: x.f + '  ' }), x.t)))) : null);
      }
      return el('div', { className: 'group subj' }, el('div', { className: 'gt', textContent: a.t }),
        el('div', { className: 'subjbar' }, el('div', { className: 'bar grow' }, el('i', { style: `width:${pr}%` })), el('small', { textContent: `${rep}/${n} temas repasados · ${defs}/${n} con apuntes definitivos` })),
        el('div', { className: 'row' }, el('small', { textContent: 'Examen:' }), inp, exam ? el('small', { textContent: `(${days(exam)} días)` }) : null, el('small', { textContent: 'Temas:' }), nt), temas, clasesBox);
    }),
    el('h2', { textContent: 'Hitos' }),
    UNIR.hitos.length ? null : el('p', { className: 'empty', textContent: 'Sin hitos registrados. Se añaden en el perfil privado.' }),
    ...UNIR.hitos.map(h => taskRow({ k: kHito(h), perm: true, t: h.t, sub: h.f })),
  ];
}

function vTai() {
  const studied = taiStudied(), hechos = studied.size, te = taiExamen();
  const f = el('input', { type: 'date', value: te || '', 'aria-label': 'Fecha examen TAI' }); f.onchange = () => { st.cfg.taiExamen = f.value || null; save(); render(); };
  const nota = el('input', { type: 'number', step: '0.01', min: 0, max: 10, placeholder: 'Nota del test (0–10)', className: 'grow' });
  const add = el('button', { className: 'pri', textContent: 'Guardar test' }); add.onclick = () => { const v = +nota.value; if (nota.value === '' || v < 0 || v > 10) return; st.tai.tests.push({ f: today(), n: v }); setDone('tai-test', true); save(); render(); };
  const all = taiTests(), ult = all.slice(-10); const media = ult.length ? (ult.reduce((a, b) => a + b.n, 0) / ult.length).toFixed(2) : '—';
  // Temario legible: los títulos se ven sin pasar el ratón, agrupados por bloque
  const temas = el('div', { className: 'bloques' }), bloques = {};
  for (let k = 1; k <= TAI.temas; k++) { const fromCampus = studied.has(k) && !st.tai.temas[k], x = TAI_TEMAS[k - 1];
    const estadoTxt = st.tai.temas[k] ? 'estudiado el ' + st.tai.temas[k] : fromCampus ? 'estudiado en TAI Campus' : 'sin estudiar';
    const b = el('button', { className: 'tema tl ' + (studied.has(k) ? (fromCampus ? 'r3' : 'r2') : 'r0'), title: `${taiTit(k)}: ${estadoTxt}`, 'aria-pressed': String(studied.has(k)) },
      el('span', { className: 'cod', textContent: x ? x.b + '.' + x.t : String(k) }), el('span', { className: 'tit', textContent: x ? x.tit : 'Tema ' + k }));
    b.onclick = () => { if (st.tai.temas[k]) delete st.tai.temas[k]; else st.tai.temas[k] = today(); save(); render(); };
    const bk = x ? x.b : '—'; if (!bloques[bk]) { bloques[bk] = el('div', { className: 'bloque' }, el('h3', { textContent: 'Bloque ' + bk })); temas.append(bloques[bk]); } bloques[bk].append(b); }
  const campus = link(TAI.app, 'Abrir TAI Campus'); if (campus instanceof Element) campus.append(icon('ext'));
  return [
    el('div', { className: 'mode normal', textContent: TAI.convocatoria }),
    el('section', { className: 'kpis' }, card(`${hechos}/${TAI.temas}`, 'Temas estudiados', el('div', { className: 'bar' }, el('i', { style: `width:${hechos / TAI.temas * 100}%` }))), card(media, 'Media de los últimos 10 tests'), card(all.length, 'Tests hechos'), card((st.taiCampus?.streak || 0) + ' d', 'Racha en TAI Campus')),
    el('div', { className: 'row' }, el('small', { textContent: 'Fecha de examen (cuando salga en BOE):' }), f),
    el('p', {}, campus),
    el('div', { className: 'row' }, nota, add),
    el('h2', { textContent: 'Temario' }), el('p', { className: 'nota', textContent: 'Pulsa un tema para marcarlo como estudiado. En color sólido, los que vienen de TAI Campus.' }), temas,
    all.length ? el('h2', { textContent: 'Evolución de tus tests' }) : null,
    all.length ? linea('Notas de los tests del TAI', all.slice(-30).map(t => ({ et: t.f.slice(8) + '/' + t.f.slice(5, 7), n: t.n, src: t.tit || t.src })), 7, `Media de los últimos 10: ${media}. Señala un punto para ver su nota.`) : null,
    el('h2', { textContent: 'Tests recientes' }),
    st.taiCampus ? el('p', { className: 'nota', textContent: `Conectado con TAI Campus. Última lectura: ${st.taiCampus.at?.slice(0, 16).replace('T', ' ')}.` }) : el('p', { className: 'nota', textContent: 'Abre TAI Campus en este navegador y su progreso aparecerá aquí.' }),
    all.length ? el('ul', {}, ...all.slice(-15).reverse().map(t => el('li', { className: 'mini' }, el('span', { className: 'mono', textContent: t.f + '  ' }), el('b', { className: 'mono', textContent: t.n.toFixed(1) }), el('span', { textContent: `  ${t.src}${t.tit ? ': ' + t.tit : ''}` })))) : el('p', { className: 'empty', textContent: 'Aún no hay tests. Guarda la nota arriba o haz uno en TAI Campus.' }),
  ];
}

let fase = '1';
const mover = (id, e) => { st.items[id] = { estado: e, fecha: today() }; if (e === 'done') { confetti(); toast('Certificación completada'); } save(); vt(render); };
const FASES = [['1', 'Ahora'], ['2', 'Año 2'], ['3', 'Año 3+'], ['0', 'Hecho'], ['A', 'Aparcado'], ['*', 'Todo']];
const ulE = (e, li) => { const u = el('ul', {}, ...(li.length ? li : [el('li', { className: 'empty', textContent: 'Nada aquí en esta fase.' })])); u.dataset.e = e; return u; };
function vRuta() {
  const act = ITEMS.filter(i => i.fase !== 'A'), done = act.filter(i => estado(i) === 'done').length, doing = ITEMS.filter(i => estado(i) === 'doing').length;
  const fb = el('nav', { className: 'sub' }, ...FASES.map(([v, l]) => { const b = el('button', { textContent: l, 'aria-pressed': String(v === fase) }); b.onclick = () => { fase = v; render(); }; return b; }));
  const rows = ITEMS.filter(i => fase === '*' || String(i.fase) === fase).map(i => {
    const e = estado(i);
    const sel = el('select', { 'aria-label': 'Estado: ' + i.t }, Object.entries(ESTADOS).map(([v, l]) => el('option', { value: v, textContent: l, selected: v === e })));
    sel.onchange = () => mover(i.id, sel.value);
    const li = el('li', { className: 'it ' + e }, sel, el('div', {}, el('div', { className: 't' }, link(i.url, i.t)),
      el('div', { className: 'meta' }, el('span', { className: 'tag', textContent: i.area }), el('span', { className: 'tag ' + i.coste, textContent: i.coste }), i.badge !== 'no' ? el('span', { className: 'tag badge', textContent: 'badge ' + i.badge }) : null, i.desde && e === 'todo' && days(i.desde) > 0 ? el('span', { textContent: 'Desde el ' + fechaCorta(i.desde) }) : null),
      i.nota ? el('div', { className: 'nota', textContent: i.nota }) : null,
      i.aporte && i.aporte !== '—' ? el('div', { className: 'aporte', textContent: i.aporte }) : null));
    li.dataset.e = e === 'parked' ? 'todo' : e; li.dataset.area = i.area; li.dataset.id = i.id; li.style.viewTransitionName = 'it-' + i.id.replace(/[^\w-]/g, '_'); return li;
  });
  queueMicrotask(() => { if (vista === 'ruta') arrastrable(document.querySelectorAll('.kanban ul'), 'ruta', (id, ul) => mover(id, ul.dataset.e)); });
  return [
    el('section', { className: 'kpis' }, card(Math.round(done / act.length * 100) + ' %', `Ruta activa (${done}/${act.length})`), card(doing, `En curso (límite ${WIP_LIMIT})`), card(ITEMS.filter(i => estado(i) === 'done' && i.badge !== 'no').length, 'Credenciales con badge')),
    doing > WIP_LIMIT ? el('div', { className: 'mode tai', textContent: `Tienes ${doing} cosas en curso. Cierra alguna antes de empezar otra: el máximo son ${WIP_LIMIT}.` }) : null,
    el('div', { className: 'seggroup', role: 'group', 'aria-label': 'Vista de la ruta' }, ...[['kanban', 'Kanban'], ['tema', 'Por temática']].map(([v, l]) => { const b = el('button', { className: 'seg' + ((st.cfg.rutaVista || 'kanban') === v ? ' on' : ''), textContent: l, 'aria-pressed': String((st.cfg.rutaVista || 'kanban') === v) }); b.onclick = () => { st.cfg.rutaVista = v; save(); render(); }; return b; })),
    botonesClaude(),
    el('div', { className: 'counts' }, ...['gratis', 'bonificable', 'pago'].map(c => el('span', { className: 'tag ' + c }, c + ': ', el('b', { textContent: ITEMS.filter(i => i.coste === c && i.fase !== 'A').length })))),
    fb, (st.cfg.rutaVista === 'tema') ? el('div', {}, ...[...new Set(rows.map(r => r.dataset.area))].sort((x, y) => (y.startsWith('IA') - x.startsWith('IA')) || x.localeCompare(y)).map(ar => el('div', { className: 'group' }, el('div', { className: 'gt', textContent: `${ar} · ${rows.filter(r => r.dataset.area === ar && r.dataset.e === 'done').length}/${rows.filter(r => r.dataset.area === ar).length}` }), el('ul', {}, ...rows.filter(r => r.dataset.area === ar))))) : fase === 'A' ? el('ul', {}, ...rows) : el('div', { className: 'kanban' }, ...[['todo', 'Pendiente'], ['doing', `En curso · WIP ${doing}/${WIP_LIMIT}`], ['done', 'Hecho']].map(([e, l]) =>
      el('div', { className: 'col' + (e === 'doing' && doing > WIP_LIMIT ? ' over' : '') }, el('div', { className: 'colh' }, el('span', { textContent: l }), el('span', { className: 'mono', textContent: rows.filter(r => r.dataset.e === e).length })), ulE(e, rows.filter(r => r.dataset.e === e))))),
  ];
}

function vCv() {
  return [
    el('h2', { textContent: 'Tareas de CV y marca personal' }),
    ...TASKS.map(t => taskRow({ k: t.id, perm: true, area: 'CV', t: t.t, checked: t.hecho || !!st.tasks[t.id] })),
    el('h2', { textContent: 'Proyectos de portfolio (GitHub)' }),
    el('ul', {}, ...PROJECTS.map(p => el('li', { className: 'it proj' }, el('div', {}, el('div', { className: 't', textContent: p.t }), el('div', { className: 'nota', textContent: p.stack }))))),
    el('h2', { textContent: 'Sincronización privada' }), vSync(),
    el('h2', { textContent: 'Copia de seguridad' }),
    el('div', { className: 'row' }, el('button', { textContent: 'Exportar JSON', onclick: exportar }), el('button', { textContent: 'Importar JSON', onclick: () => document.getElementById('file').click() })),
  ];
}

// ───────────── Optimizar con Claude: prompt con tu estado (sin secretos) ─────────────
function promptClaude(modo) {
  const by = s => ITEMS.filter(i => estado(i) === s).map(i => `- ${i.t} [${i.area}; ${i.coste}]`).join('\n') || '- (ninguna)';
  const tests = taiTests().slice(-5).map(t => `${t.f}: ${t.n.toFixed(1)}`).join(', ') || 'sin tests';
  const ctx = `Contexto (Cyber Roadmap, ${today()}):
Objetivo: Cybersecurity Engineer (Blue Team / Cloud Security / IA segura), remoto. Ya tengo ISO 27001 Auditor Interno y Auditor Líder (AENOR, IQNet).
Grado UNIR: exámenes ${UNIR.examenes.desde}–${UNIR.examenes.hasta}. Oposición TAI: ${taiStudied().size}/${TAI.temas} temas; últimos tests: ${tests}.
EN CURSO:\n${by('doing')}\nHECHO:\n${by('done')}\nPENDIENTE:\n${by('todo')}`;
  const pide = modo === 'buscar'
    ? 'Busca en la web certificaciones y cursos NUEVOS o actualizados (últimos 3 meses) de ciberseguridad e IA que sean GRATIS o con badge oficial y que no estén en mis listas. Para cada uno: nombre, emisor, gratis/pago, badge, horas, enlace oficial y qué aporta a mi stack. Descarta los de credibilidad dudosa.'
    : 'Revisa mi ruta y optimízala: qué recortar, qué reordenar y qué priorizar las próximas 4 semanas, teniendo en cuenta los exámenes de la UNIR y el TAI. Máximo 3 cosas en curso. Sé concreto.';
  return ctx + '\n\n' + pide;
}
function botonesClaude() {
  const mk = (ic, txt, modo) => { const b = el('button', {}, icon(ic), txt); b.onclick = async () => {
    const p = promptClaude(modo); try { await navigator.clipboard.writeText(p); } catch {}
    window.open('https://claude.ai/new?q=' + encodeURIComponent(p), '_blank', 'noopener'); toast('Abriendo Claude (prompt copiado también)'); }; return b; };
  return el('div', { className: 'row' }, mk('search', 'Buscar cursos nuevos con Claude', 'buscar'), mk('compass', 'Optimizar mi ruta con Claude', 'optimizar'));
}

function vSync() {
  const box = el('div', { className: 'group' });
  if (getToken()) {
    const off = el('button', { textContent: 'Desconectar este dispositivo' }); off.onclick = () => { clearToken(); setSync('off'); render(); };
    const now = el('button', { textContent: 'Sincronizar ahora' }); now.onclick = () => connect();
    box.append(el('div', { className: 'gt', textContent: syncLabel() }), el('small', { textContent: `Repositorio privado: ${getRepo()}. Tus datos personales y tu progreso se guardan ahí y se ven igual en todos tus dispositivos.` }), el('div', { className: 'row' }, now, off));
  } else {
    const tk = el('input', { type: 'password', placeholder: 'github_pat_…', autocomplete: 'off', spellcheck: false, className: 'grow', 'aria-label': 'Token' });
    const rp = el('input', { type: 'text', value: DEFAULT_REPO, 'aria-label': 'Repositorio de datos' });
    const go = el('button', { className: 'pri', textContent: 'Conectar' });
    const msg = el('small', {});
    go.onclick = async () => { try { setToken(tk.value.trim(), rp.value.trim()); tk.value = ''; msg.textContent = 'Conectando…'; await connect(); render(); } catch (e) { clearToken(); msg.textContent = e.message; } };
    box.append(el('div', { className: 'gt', textContent: 'Conecta este dispositivo (una sola vez)' }),
      el('small', { textContent: 'Crea un token fine-grained con acceso SOLO al repositorio de datos (Contents: Read and write) y pégalo aquí. Queda guardado únicamente en este navegador.' }),
      el('p', {}, (() => { const a = link('https://github.com/settings/personal-access-tokens/new', 'Crear token en GitHub'); if (a instanceof Element) a.append(icon('ext')); return a; })()),
      el('div', { className: 'row' }, tk, rp, go), msg);
  }
  return box;
}

// ───────────── Tema claro/oscuro ─────────────
const THEMES = ['auto', 'light', 'dark'], TN = { auto: 'automático', light: 'claro', dark: 'oscuro' };
const getTheme = () => { try { return localStorage.getItem('cyberRoadmap.theme') || 'auto'; } catch { return 'auto'; } };
function applyTheme() { const t = getTheme(); document.documentElement.dataset.theme = t; const b = document.getElementById('theme'); if (b) { b.replaceChildren(icon(t)); b.title = 'Tema: ' + TN[t]; b.setAttribute('aria-label', `Tema ${TN[t]}. Pulsa para cambiarlo`); }
  const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches); document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#101317' : '#f5f4ef'); }
document.getElementById('theme').onclick = () => { const t = THEMES[(THEMES.indexOf(getTheme()) + 1) % 3]; try { localStorage.setItem('cyberRoadmap.theme', t); } catch {} applyTheme(); toast('Tema: ' + TN[t]); };
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme); applyTheme();

function render() {
  document.getElementById('tabs').replaceChildren(...VISTAS.map(([v, l, sh]) => { const b = el('button', { className: 'tab', title: l, 'aria-pressed': String(v === vista) }, icon(v), el('span', { className: 'lb', textContent: l }), el('span', { className: 'sh', textContent: sh })); b.onclick = () => { if (v === vista) return; vt(() => { vista = v; history.pushState(null, '', '#' + v); render(); }); window.scrollTo({ top: 0, behavior: calma() ? 'auto' : 'smooth' }); }; return b; }));
  const f = { hoy: vHoy, semana: vSemana, proy: vProyectos, unir: vUnir, tai: vTai, ruta: vRuta, cv: vCv }[vista] || vHoy;
  document.getElementById('view').replaceChildren(...f().filter(Boolean));
  recienHecho = null;
  if (abierto) pintarPanel();
  setSync(syncState);
}

// ───────────── Exportar / importar (validado) ─────────────
function exportar() {
  const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(st, null, 2)], { type: 'application/json' })), download: `cyber-roadmap-${today()}.json` });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
document.getElementById('file').onchange = async ev => {
  const f = ev.target.files[0]; ev.target.value = '';
  if (!f || f.size > 1_000_000) return alert('Archivo no válido');
  try {
    const d = JSON.parse(await f.text()), n = blank();
    const ids = new Set(ITEMS.map(i => i.id));
    for (const [k, v] of Object.entries(d.items || {})) if (ids.has(k) && ESTADOS[v?.estado]) n.items[k] = { estado: v.estado, fecha: isDate(v.fecha) ? v.fecha : undefined };
    for (const [k, v] of Object.entries(d.tasks || {})) if (/^[\w:.-]{1,80}$/.test(k)) n.tasks[k] = v === true;
    for (const a of UNIR.asignaturas) for (const [k, v] of Object.entries(d.unir?.[a.id] || {})) if (/^\d{1,2}$/.test(k) && Array.isArray(v)) (n.unir[a.id] ||= {})[k] = v.filter(isDate);
    for (const [k, v] of Object.entries(d.tai?.temas || {})) if (/^\d{1,3}$/.test(k) && isDate(v)) n.tai.temas[k] = v;
    n.tai.tests = (d.tai?.tests || []).filter(t => isDate(t?.f) && typeof t.n === 'number' && t.n >= 0 && t.n <= 10).map(t => ({ f: t.f, n: t.n }));
    for (const [k, v] of Object.entries(d.log || {})) if (isDate(k) && v && typeof v === 'object') n.log[k] = Object.fromEntries(Object.keys(v).filter(x => /^[\w:.-]{1,80}$/.test(x)).map(x => [x, true]));
    for (const [k, v] of Object.entries(d.mins || {})) if (isDate(k) && v && typeof v === 'object') n.mins[k] = Object.fromEntries(Object.entries(v).filter(([a, m]) => /^[\wÁ-úñ ]{1,20}$/.test(a) && Number.isFinite(m)).map(([a, m]) => [a, Math.max(0, Math.round(m))]));
    for (const [k, v] of Object.entries(d.cfg || {})) if (/^(taiExamen|exam_\w+)$/.test(k) && (v === null || isDate(v))) n.cfg[k] = v; else if (/^temas_\w+$/.test(k) && Number.isInteger(v) && v > 0 && v <= 20) n.cfg[k] = v;
    st = n; save(); render();
  } catch { alert('JSON no válido'); }
};

window.addEventListener('hashchange', () => { vista = location.hash.slice(1) || 'hoy'; render(); });
absorbTai(); saveLocal(); render(); connect();
// Al volver a la pestaña (p. ej. desde TAI Campus) se relee el progreso y se sincroniza
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { absorbTai(); saveLocal(); render(); if (getToken() && perfil) connect(); } });
// A medianoche cambia el plan sin recargar
let lastDay = today(); setInterval(() => { if (today() !== lastDay) { lastDay = today(); render(); } }, 60000);
document.getElementById('ver').textContent = 'Versión ' + VERSION;
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
