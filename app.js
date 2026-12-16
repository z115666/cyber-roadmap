import { DATA_VERSION, ITEMS, TASKS, PROJECTS, UNIR, TAI, TAI_TEMAS } from './data.js';
import { getToken, getRepo, setToken, clearToken, pull, push, readTaiCampus, DEFAULT_REPO } from './sync.js';
const taiTit = k => { const x = TAI_TEMAS[k - 1]; return x ? `Bloque ${x.b} · T${x.t} ${x.tit}` : 'Tema ' + k; };

// ───────────── Estado (solo overrides sobre el catálogo; nada sale del navegador) ─────────────
const KEY = 'cyberRoadmap.v1';
const WIP_LIMIT = 3;
const ESTADOS = { todo: 'Pendiente', doing: 'En curso', done: 'Hecho', parked: 'Aparcado' };
const blank = () => ({ v: DATA_VERSION, items: {}, tasks: {}, unir: {}, tai: { temas: {}, tests: [] }, log: {}, mins: {}, timer: null, cfg: {}, taiCampus: null, hansei: {} });
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); return { ...blank(), ...s, tai: { ...blank().tai, ...(s.tai || {}) }, v: DATA_VERSION }; }
  catch { return blank(); }
}
let st = load();
const saveLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} };
const save = () => { saveLocal(); schedulePush(); };

// ───────────── Sincronización con el repo privado ─────────────
let perfil = null, sha = null, syncState = getToken() ? 'pendiente' : 'off', syncAt = null, pushT = null;
const syncLabel = () => ({ off: '○ Solo este dispositivo', pendiente: '◌ Sincronizando…', ok: '● Sincronizado ' + (syncAt || ''), error: '⚠ Error de sincronización' }[syncState]);
function setSync(s) { syncState = s; if (s === 'ok') syncAt = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }); const n = document.getElementById('sync'); if (n) { n.textContent = syncLabel(); n.className = 'sync ' + s; } }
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
  const ca = a.taiCampus, cb = b.taiCampus;
  if (ca || cb) o.taiCampus = { ...(cb || {}), ...(ca || {}), check: { ...(cb?.check || {}), ...(ca?.check || {}) }, hist: uniq([...(cb?.hist || []), ...(ca?.hist || [])].map(JSON.stringify)).map(JSON.parse).sort((x, y) => x.f < y.f ? -1 : 1).slice(-120) };
  return o;
}
function applyPerfil(p) {
  if (!p) return;
  if (p.unir?.material && typeof p.unir.material === 'object') UNIR.material = p.unir.material;
  const clean = s => String(s).replace(/^["“”'«]+|["“”'»]+$/g, '').trim();
  for (const k of ['entregas', 'eventos']) for (const e of (p.unir?.[k] || [])) e.t = clean(e.t);
  if (p.unir) for (const k of ['entregas', 'clases', 'hitos', 'clasesFechadas', 'tests', 'eventos']) if (Array.isArray(p.unir[k])) { UNIR[k] ||= []; UNIR[k].splice(0, UNIR[k].length, ...p.unir[k]); }
  if (p.unir?.temas) for (const as of UNIR.asignaturas) if (Number.isInteger(p.unir.temas[as.id]) && p.unir.temas[as.id] > 0 && p.unir.temas[as.id] <= 30) as.temas = p.unir.temas[as.id];
  if (p.notas) for (const it of ITEMS) if (typeof p.notas[it.id] === 'string') it.nota = p.notas[it.id];
  if (Array.isArray(p.tareas)) for (const t of p.tareas) if (!TASKS.some(x => x.id === t.id)) TASKS.unshift({ id: String(t.id), t: String(t.t), hecho: !!t.hecho });
  if (p.tai?.convocatoria) TAI.convocatoria = String(p.tai.convocatoria);
}
async function connect() {
  if (!getToken()) return setSync('off');
  setSync('pendiente');
  try {
    const r = await pull(); sha = r.sha;
    perfil = r.data?.perfil || { unir: {}, notas: {}, tareas: [] };
    applyPerfil(perfil);
    if (r.data?.estado) st = merge(st, r.data.estado);
    absorbTai(); saveLocal(); render(); await doPush();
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
const link = (u, txt) => { const s = safeUrl(u); return s ? el('a', { href: s, target: '_blank', rel: 'noopener noreferrer', textContent: txt }) : txt; };
const asigName = id => UNIR.asignaturas.find(a => a.id === id)?.t || ({ general: 'TFG / Campus' }[id] || id);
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
    const d = days(e.f); const k = 'ent:' + i;
    if (d >= 0 && d <= 10 && !st.tasks[k]) out.push({ k, area: 'UNIR', urg: d <= 3, t: `Entrega ${d === 0 ? 'HOY' : 'en ' + d + ' días'}: ${e.t}`, sub: asigName(e.asig) + ' · ' + e.f + (e.h ? ' ' + e.h : ''), perm: true });
  });
  // 2. Clases de hoy
  const clasesHoy = UNIR.clasesFechadas?.length ? UNIR.clasesFechadas.filter(c => c.f === today()) : UNIR.clases.filter(c => c.dow === dow);
  clasesHoy.forEach(c => out.push({ k: 'clase:' + c.asig, area: 'UNIR', t: `Clase ${c.h}: ${asigName(c.asig)}`, sub: c.nota || 'En directo o grabada' }));
  (UNIR.eventos || []).filter(e => e.f === today()).forEach((e, i) => out.push({ k: 'evt:' + e.f + i, area: 'UNIR', urg: true, t: `${e.h} · ${e.t}`, sub: 'Evento del campus' }));
  (UNIR.tests || []).filter(x => days(x.f) >= 0 && days(x.f) <= 3 && !st.tasks[`test:${x.asig}:${x.tema}`]).forEach(x => out.push({ k: `test:${x.asig}:${x.tema}`, perm: true, area: 'UNIR', urg: days(x.f) <= 1, t: `Test Tema ${x.tema} cierra ${days(x.f) === 0 ? 'HOY' : 'en ' + days(x.f) + ' d'}: ${asigName(x.asig)}`, sub: x.f + ' ' + x.h }));
  // 3. Repaso UNIR: el tema que toca en cada asignatura
  const { ronda } = rondaUnir();
  // Tema del bloque = el primero con alguna asignatura sin repasar en esta ronda; se muestra en todas las que lo tengan
  const r0 = ronda - 1, revs = (a, k) => (st.unir[a.id]?.[k] || []).length;
  const maxT = Math.max(...UNIR.asignaturas.map(nTemas));
  let K = null; for (let k = 1; k <= maxT && K === null; k++) if (UNIR.asignaturas.some(a => k <= nTemas(a) && revs(a, k) <= r0)) K = k;
  if (K) {
    const reps = UNIR.asignaturas.filter(a => K <= nTemas(a));
    out.push({ group: true, area: 'UNIR', t: `Repaso UNIR (ronda ${ronda}): te toca el Tema ${K} de todas las asignaturas`,
      sub: m === 'examenes' ? 'Modo exámenes: hazlos todos hoy' : 'Es una cola: lo que no termines hoy sigue mañana',
      items: reps.map(a => ({ k: `rep:${a.id}:${K}:${ronda}`, t: `${a.t} · Tema ${K}`, checked: revs(a, K) > r0,
        onDone: () => { st.unir[a.id] ||= {}; (st.unir[a.id][K] ||= []).push(today()); },
        onUndo: () => { st.unir[a.id]?.[K]?.pop(); } })) });
  }
  // 4. TAI
  const studied = taiStudied(); const nextTai = (() => { for (let k = 1; k <= TAI.temas; k++) if (!studied.has(k)) return k; return null; })();
  if (m !== 'examenes' && nextTai) out.push({ k: 'tai-tema:' + nextTai, area: 'TAI', t: `TAI: ${taiTit(nextTai)}`, sub: 'Lectura en TAI Campus + audio de NotebookLM', url: TAI.app, onDone: () => { st.tai.temas[nextTai] = today(); } });
  const tHoy = taiTests().filter(t => t.f === today());
  out.push({ k: 'tai-test', area: 'TAI', t: `TAI: test de ${m === 'tai' ? 50 : TAI.testDiario} preguntas`, sub: tHoy.length ? `Hecho en TAI Campus: ${tHoy.map(t => t.n.toFixed(1)).join(', ')}` : 'Se marca solo al hacerlo en TAI Campus', url: TAI.app, ...(tHoy.length ? { checked: true } : {}) });
  // 5. Certificación en curso (pausada en modo exámenes)
  if (m === 'normal') {
    const c = ITEMS.find(i => estado(i) === 'doing');
    if (c) out.push({ k: 'cert:' + c.id, area: 'Ruta', t: `45 min: ${c.t}`, sub: c.area, url: c.url });
  }
  // 6. Inglés
  out.push({ k: 'ingles', area: 'Inglés', t: 'Inglés C1: 20 min', sub: 'Reading/Use of English o listening en el metro' });
  return { m, out };
}

// ───────────── Temporizador en tiempo real ─────────────
function toggleTimer(k, area) {
  const now = Date.now();
  if (st.timer) {
    const min = Math.round((now - st.timer.start) / 60000);
    const d = today(); st.mins[d] ||= {}; st.mins[d][st.timer.area] = (st.mins[d][st.timer.area] || 0) + min;
    const same = st.timer.k === k; st.timer = null; save();
    if (same) return render();
  }
  st.timer = { k, area, start: now }; save(); render();
  try { if (window.Notification && Notification.permission === 'default') Notification.requestPermission(); } catch {}
}
setInterval(() => {
  const n = document.getElementById('clock'); if (!n) return;
  if (!st.timer) { document.title = 'Cyber Roadmap'; n.className = 'clock'; return (n.textContent = ''); }
  const s = Math.floor((Date.now() - st.timer.start) / 1000);
  const P = 25 * 60, B = 5 * 60, cyc = s % (P + B), focus = cyc < P, left = focus ? P - cyc : P + B - cyc, n2 = Math.floor(s / (P + B)) + 1;
  n.textContent = `${focus ? '🍅 Foco' : '☕ Descanso'} ${n2} · ${st.timer.area} · quedan ${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')} · total ${Math.floor(s / 60)} min`;
  n.className = 'clock ' + (focus ? 'focus' : 'break');
  document.title = st.timer ? `${focus ? '🍅' : '☕'} ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} · Cyber Roadmap` : 'Cyber Roadmap';
  const phase = focus ? 'f' + n2 : 'b' + n2;
  if (phase !== st.timer.phase) { if (st.timer.phase) { toast(focus ? '🍅 ¡A por otro pomodoro!' : '☕ Descanso de 5 min: levántate y bebe agua'); try { if (Notification.permission === 'granted') new Notification('Cyber Roadmap', { body: focus ? 'Vuelve al foco 🍅' : 'Toca descanso ☕' }); } catch {} } st.timer.phase = phase; saveLocal(); }
}, 1000);

const FRASES = ['¡Hecho! 💪', 'Uno menos 🔥', 'Así se avanza ✨', 'Sigue así 🚀', 'Bien jugado 🎯'];
function toast(msg) { const t = document.getElementById('toast'); if (!t) return; t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 1600); }

// ───────────── Vistas ─────────────
const VISTAS = [['hoy', 'Hoy', '☀️'], ['semana', 'Semana', '🗓️'], ['unir', 'UNIR', '🎓'], ['tai', 'TAI', '🏛️'], ['ruta', 'Certificaciones', '🏅'], ['cv', 'CV y portfolio', '💼']];
let vista = location.hash.slice(1) || 'hoy';
const card = (v, l, extra) => el('div', { className: 'kpi' }, el('b', { textContent: v }), el('span', { textContent: l }), extra);

function racha() { let n = 0; const d = new Date(); if (!Object.keys(st.log[today()] || {}).length) d.setDate(d.getDate() - 1); while (Object.keys(st.log[iso(d)] || {}).length) { n++; d.setDate(d.getDate() - 1); } return n; }

function taskRow(x, parentArea) {
  const done = 'checked' in x ? x.checked : x.perm ? !!st.tasks[x.k] : isDone(x.k);
  const cb = el('input', { type: 'checkbox', checked: done, 'aria-label': 'Hecho' });
  cb.onchange = () => { if (x.perm) { st.tasks[x.k] = cb.checked; } setDone(x.k, cb.checked); if (cb.checked) toast(FRASES[Math.floor(Math.random() * FRASES.length)]); if (cb.checked && x.onDone) x.onDone(); if (!cb.checked && x.onUndo) x.onUndo(); save(); render(); };
  const run = st.timer?.k === x.k;
  const tb = el('button', { className: 'tb' + (run ? ' on' : ''), textContent: run ? '■' : '▶', title: run ? 'Parar' : 'Empezar' }); tb.onclick = () => toggleTimer(x.k, x.area || parentArea || 'Otros');
  return el('label', { className: 'task' + (done ? ' ok' : '') + (x.urg ? ' urg' : '') }, cb,
    el('span', { className: 'grow' }, el('span', { className: 'tt' }, (x.area || parentArea) ? el('span', { className: 'chip ' + (x.area || parentArea), textContent: x.area || parentArea }) : null, x.url ? link(x.url, x.t) : x.t), x.sub ? el('small', { textContent: x.sub }) : null), tb);
}

function vHoy() {
  const { m, out } = planHoy();
  const hechas = Object.keys(st.log[today()] || {}).length;
  const mins = Object.values(st.mins[today()] || {}).reduce((a, b) => a + b, 0);
  const dEx = days(UNIR.examenes.desde), te = taiExamen();
  const fecha = new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  const banner = { normal: 'Modo normal: UNIR + TAI + 1 certificación', examenes: 'MODO EXÁMENES UNIR: las certificaciones quedan en pausa y del TAI solo haces el test', tai: 'MODO TAI: falta menos de un mes para el examen' }[m];
  const total = out.reduce((n, x) => n + (x.group ? x.items.length : 1), 0);
  const ok = out.reduce((n, x) => n + (x.group ? x.items.filter(i => i.checked).length : ((x.perm ? st.tasks[x.k] : isDone(x.k)) ? 1 : 0)), 0);
  const pct = total ? Math.round(ok / total * 100) : 100;
  const h = new Date().getHours(), saludo = h < 14 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches';
  const ring = el('div', { className: 'ring' }, el('b', { textContent: pct + '%' })); ring.style.setProperty('--p', pct);
  if (pct === 100 && total && st.cfg.confetti !== today()) { st.cfg.confetti = today(); saveLocal(); setTimeout(confetti, 300); }
  return [
    el('div', { className: 'hero' }, ring, el('div', {}, el('h2', { textContent: `${saludo}, Alberto` }),
      el('p', { textContent: fecha.charAt(0).toUpperCase() + fecha.slice(1) + ` · ${ok} de ${total} tareas del plan de hoy` }),
      el('p', { textContent: pct === 100 ? 'Plan del día completado 🎉' : pct >= 50 ? 'Vas por buen camino, no pares.' : 'Empieza por lo que está en rojo.' }))),
    el('div', { className: 'mode ' + m, textContent: banner }),
    focusCard(out),
    ...(perfil?.avisos || []).filter(v => !v.visto && !st.tasks['aviso:' + v.id]).map(v => {
      const ok = el('button', { className: 'tb', textContent: '✓', title: 'Marcar como visto' }); ok.onclick = () => { st.tasks['aviso:' + v.id] = true; save(); render(); };
      return el('div', { className: 'aviso' }, el('span', { textContent: '🔔' }), el('div', { className: 'grow' }, el('b', { textContent: `${v.fuente} ${v.f}: ` }), link(v.url, v.t)), ok);
    }),
    el('section', { className: 'kpis' },
      card(dEx > 0 ? dEx + ' d' : 'Ya', 'Exámenes UNIR (15–28 feb)'),
      card(te ? days(te) + ' d' : '¿?', te ? 'Examen TAI' : 'TAI: fecha sin publicar'),
      card(hechas, 'Hechas hoy'),
      card(mins + ' min', 'Cronometrado hoy'),
      card(racha() + ' 🔥', 'Días seguidos')),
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
  if (!nx) return el('div', { className: 'focus doneall' }, el('b', { textContent: '🎉 Todo el plan de hoy está hecho' }), el('small', { textContent: 'Escribe tu Hansei y descansa: mañana más.' }));
  const run = st.timer?.k === nx.k;
  const go = el('button', { className: 'go', textContent: run ? '■ Parar' : '▶ Empezar 25 min' }); go.onclick = () => toggleTimer(nx.k, nx.area || 'Otros');
  return el('div', { className: 'focus' + (nx.urg ? ' urg' : '') }, el('small', { textContent: 'SIGUIENTE ACCIÓN' }), el('b', { textContent: nx.t }), nx.sub ? el('small', { textContent: nx.sub }) : null, go);
}
function confetti() { const c = el('div', { className: 'confetti', 'aria-hidden': 'true' }); for (let i = 0; i < 40; i++) { const s = el('i', { textContent: ['🎉', '✨', '🔥', '⭐'][i % 4] }); s.style.left = Math.random() * 100 + '%'; s.style.animationDelay = Math.random() * .6 + 's'; c.append(s); } document.body.append(c); setTimeout(() => c.remove(), 2600); }

function hanseiBox() {
  const d = today(), h = st.hansei[d] || {};
  const mk = (k, ph) => { const t = el('textarea', { value: h[k] || '', placeholder: ph, rows: 2, maxLength: 500 }); t.onchange = () => { st.hansei[d] = { ...(st.hansei[d] || {}), [k]: t.value.slice(0, 500) }; save(); toast('Reflexión guardada'); }; return t; };
  return el('div', { className: 'group hansei' }, mk('bien', '✅ ¿Qué ha ido bien hoy?'), mk('mejora', '🔧 ¿Qué mejoro mañana? (kaizen: un cambio pequeño)'));
}

// ───────────── Semana: agenda + Kaizen ─────────────
function vSemana() {
  const dias = [...Array(7)].map((_, i) => { const x = new Date(); x.setDate(x.getDate() + i); return x; });
  const agenda = el('div', { className: 'week' }, ...dias.map(x => {
    const f = iso(x), dow = x.getDay() || 7;
    const ev = [...UNIR.entregas.map((e, i) => ({ ...e, i })).filter(e => e.f === f && !st.tasks['ent:' + e.i]).map(e => ({ c: 'urg', t: '📌 ' + e.t, s: asigName(e.asig) })),
      ...(UNIR.clasesFechadas?.length ? UNIR.clasesFechadas.filter(c => c.f === f) : UNIR.clases.filter(c => c.dow === dow)).map(c => ({ c: 'cls', t: `🎓 ${c.h} ${asigName(c.asig)}` })),
      ...(UNIR.eventos || []).filter(e => e.f === f).map(e => ({ c: 'urg', t: `📅 ${e.h} ${e.t}` })),
      ...(UNIR.tests || []).filter(x => x.f === f).map(x => ({ c: 'hito', t: `✏️ Test T${x.tema} ${asigName(x.asig)}` })),
      ...UNIR.hitos.filter(h => h.f === f).map(h => ({ c: 'hito', t: '⭐ ' + h.t }))];
    if (f >= UNIR.examenes.desde && f <= UNIR.examenes.hasta) ev.unshift({ c: 'urg', t: '📝 Periodo de exámenes UNIR' });
    if (taiExamen() === f) ev.unshift({ c: 'urg', t: '📝 EXAMEN TAI' });
    return el('div', { className: 'day' + (f === today() ? ' now' : '') }, el('div', { className: 'dh', textContent: x.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric' }) }),
      ...(ev.length ? ev.map(e => el('div', { className: 'ev ' + e.c, title: e.s || '', textContent: e.t })) : [el('div', { className: 'ev free', textContent: 'Libre · repaso + TAI' })]));
  }));
  // Kaizen: esta semana vs la anterior
  const rango = off => [...Array(7)].map((_, i) => { const x = new Date(); x.setDate(x.getDate() - i - off); return iso(x); });
  const sum = ds => { const m = {}; let t = 0; for (const d of ds) { t += Object.keys(st.log[d] || {}).length; for (const [a2, v] of Object.entries(st.mins[d] || {})) { const k2 = a2 === 'undefined' ? 'Otros' : a2; m[k2] = (m[k2] || 0) + v; } } return { t, m, min: Object.values(m).reduce((x, y) => x + y, 0) }; };
  const A = sum(rango(0)), Bw = sum(rango(7));
  const delta = (x, y) => y ? (x >= y ? `▲ +${x - y}` : `▼ ${x - y}`) : '';
  const maxM = Math.max(1, ...Object.values(A.m));
  const bars = el('div', { className: 'group' }, el('div', { className: 'gt', textContent: 'Minutos por área (7 días)' }),
    ...(Object.keys(A.m).length ? Object.entries(A.m).sort((x, y) => y[1] - x[1]).map(([ar, v]) => el('div', { className: 'hbar' }, el('span', { className: 'chip ' + ar, textContent: ar }), el('div', { className: 'bar grow' }, el('i', { style: `width:${v / maxM * 100}%` })), el('b', { textContent: v + ' min' })))
      : [el('small', { textContent: 'Usa ▶ en las tareas para medir tu tiempo.' })]));
  const mejoras = rango(0).map(d => [d, st.hansei[d]?.mejora]).filter(x => x[1]);
  return [
    el('h2', { textContent: 'Próximos 7 días' }), agenda,
    el('h2', { textContent: '改善 Kaizen · revisión semanal' }),
    el('section', { className: 'kpis' }, card(A.t, `Tareas hechas ${delta(A.t, Bw.t)}`), card(A.min + ' min', `Tiempo medido ${delta(A.min, Bw.min)}`), card(racha() + ' 🔥', 'Racha actual'), card(rango(0).filter(d => st.hansei[d]).length + '/7', 'Días con reflexión')),
    bars,
    el('div', { className: 'group' }, el('div', { className: 'gt', textContent: 'Tus propuestas de mejora esta semana' }),
      ...(mejoras.length ? mejoras.map(([d, t]) => el('div', { className: 'nota', textContent: `${d.slice(5)} · ${t}` })) : [el('small', { textContent: 'Escribe cada día en Hansei qué mejorarías: aquí verás el patrón.' })])),
  ];
}

function heat() {
  const row = el('div', { className: 'heat' });
  for (let i = 13; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = iso(d); const n = Object.keys(st.log[k] || {}).length; const m = Object.values(st.mins[k] || {}).reduce((a, b) => a + b, 0);
    row.append(el('div', { className: 'cell l' + Math.min(4, n), title: `${k}: ${n} tareas, ${m} min` }, el('span', { textContent: k.slice(8) }))); }
  return row;
}

function vUnir() {
  const t = today();
  const prox = UNIR.entregas.map((e, i) => ({ ...e, i })).filter(e => e.f >= t);
  return [
    el('div', { className: 'mode normal', textContent: `Exámenes: del ${UNIR.examenes.desde} al ${UNIR.examenes.hasta} (eliges el día y la sede en el campus). Extraordinaria: semana del ${UNIR.examenes.extra}.` }),
    el('h2', { textContent: 'Entregas pendientes' }),
    ...prox.map(e => taskRow({ k: 'ent:' + e.i, perm: true, area: 'UNIR', urg: days(e.f) <= 3, t: e.t, sub: `${asigName(e.asig)} · ${e.f} (${days(e.f)} días)` })),
    el('h2', { textContent: 'Repaso por temas' }), el('p', { className: 'nota', textContent: 'Pulsa un tema para anotar un repaso hoy · 📗 apuntes definitivos · 🧩 material interactivo · pasa el ratón para ver el título' }),
    ...UNIR.asignaturas.map(a => {
      const n = nTemas(a), exam = st.cfg['exam_' + a.id] || '';
      const inp = el('input', { type: 'date', value: exam, 'aria-label': 'Fecha de examen' }); inp.onchange = () => { st.cfg['exam_' + a.id] = inp.value; save(); render(); };
      const nt = el('input', { type: 'number', min: 1, max: 20, value: n, className: 'num', 'aria-label': 'Número de temas' }); nt.onchange = () => { st.cfg['temas_' + a.id] = Math.max(1, Math.min(20, +nt.value || a.temas)); save(); render(); };
      const temas = el('div', { className: 'temas' });
      let rep = 0, defs = 0;
      for (let k = 1; k <= n; k++) { const r = (st.unir[a.id]?.[k] || []).length; if (r) rep++; const mt = UNIR.material?.[a.id]?.[k] || {}; if (mt.definitivo) defs++;
        const ic = (mt.definitivo ? '📗' : '') + (mt.interactivo ? '🧩' : '');
        const b = el('button', { className: 'tema r' + Math.min(3, r) + (mt.definitivo ? ' def' : ''), textContent: `T${k}${ic ? ' ' + ic : ''}${r ? ' ×' + r : ''}`, title: `${mt.titulo || 'Tema ' + k}\n${mt.definitivo ? '📗 Apuntes definitivos listos' : '⏳ Sin apuntes definitivos aún'}${mt.interactivo ? '\n🧩 Material interactivo' : ''}\nRepasos: ${(st.unir[a.id]?.[k] || []).join(', ') || 'ninguno'}` });
        b.onclick = () => { st.unir[a.id] ||= {}; (st.unir[a.id][k] ||= []).push(today()); save(); render(); }; temas.append(b); }
      const pr = Math.round(rep / n * 100);
      return el('div', { className: 'group subj' }, el('div', { className: 'gt', textContent: a.t }),
        el('div', { className: 'subjbar' }, el('div', { className: 'bar grow' }, el('i', { style: `width:${pr}%` })), el('small', { textContent: `${rep}/${n} temas repasados · ${defs}/${n} con apuntes definitivos` })),
        el('div', { className: 'row' }, el('small', { textContent: 'Examen:' }), inp, exam ? el('small', { textContent: `(${days(exam)} días)` }) : null, el('small', { textContent: 'Temas:' }), nt), temas);
    }),
    el('h2', { textContent: 'Hitos' }),
    ...UNIR.hitos.map((h, i) => taskRow({ k: 'hito:' + i, perm: true, t: h.t, sub: h.f })),
  ];
}

function vTai() {
  const studied = taiStudied(), hechos = studied.size, te = taiExamen();
  const f = el('input', { type: 'date', value: te || '', 'aria-label': 'Fecha examen TAI' }); f.onchange = () => { st.cfg.taiExamen = f.value || null; save(); render(); };
  const nota = el('input', { type: 'number', step: '0.01', min: 0, max: 10, placeholder: 'Nota del test (0–10)', className: 'grow' });
  const add = el('button', { textContent: 'Guardar test' }); add.onclick = () => { const v = +nota.value; if (nota.value === '' || v < 0 || v > 10) return; st.tai.tests.push({ f: today(), n: v }); setDone('tai-test', true); save(); render(); };
  const all = taiTests(), ult = all.slice(-10); const media = ult.length ? (ult.reduce((a, b) => a + b.n, 0) / ult.length).toFixed(2) : '—';
  const temas = el('div', { className: 'temas' });
  for (let k = 1; k <= TAI.temas; k++) { const fromCampus = studied.has(k) && !st.tai.temas[k];
    const b = el('button', { className: 'tema ' + (studied.has(k) ? (fromCampus ? 'r3' : 'r2') : 'r0'), textContent: (TAI_TEMAS[k - 1] ? TAI_TEMAS[k - 1].b + '.' + TAI_TEMAS[k - 1].t : k), title: taiTit(k) + (st.tai.temas[k] ? ' · ' + st.tai.temas[k] : ' · sin estudiar') });
    b.onclick = () => { if (st.tai.temas[k]) delete st.tai.temas[k]; else st.tai.temas[k] = today(); save(); render(); }; temas.append(b); }
  return [
    el('div', { className: 'mode normal', textContent: TAI.convocatoria }),
    el('section', { className: 'kpis' }, card(`${hechos}/${TAI.temas}`, 'Temas estudiados', el('div', { className: 'bar' }, el('i', { style: `width:${hechos / TAI.temas * 100}%` }))), card(media, 'Media de los últimos 10 tests'), card(all.length, 'Tests hechos'), card((st.taiCampus?.streak || 0) + ' 🔥', 'Racha en TAI Campus')),
    el('div', { className: 'row' }, el('small', { textContent: 'Fecha de examen (cuando salga en BOE):' }), f),
    el('p', {}, link(TAI.app, 'Abrir TAI Campus →')),
    el('div', { className: 'row' }, nota, add),
    el('h2', { textContent: 'Temario (pulsa un tema para marcarlo como estudiado)' }), temas,
    el('h2', { textContent: 'Tests recientes' }),
    st.taiCampus ? el('p', { className: 'nota', textContent: `Conectado con TAI Campus · última lectura ${st.taiCampus.at?.slice(0, 16).replace('T', ' ')} · los temas en degradado vienen de allí` }) : el('p', { className: 'nota', textContent: 'Abre TAI Campus en este navegador y su progreso aparecerá aquí.' }),
    el('ul', {}, ...all.slice(-15).reverse().map(t => el('li', { className: 'mini', textContent: `${t.f} · ${t.n.toFixed(1)} · ${t.src}${t.tit ? ' · ' + t.tit : ''}` }))),
  ];
}

let fase = '1';
const FASES = [['1', 'Ahora'], ['2', 'Año 2'], ['3', 'Año 3+'], ['0', 'Hecho'], ['A', 'Aparcado'], ['*', 'Todo']];
function vRuta() {
  const act = ITEMS.filter(i => i.fase !== 'A'), done = act.filter(i => estado(i) === 'done').length, doing = ITEMS.filter(i => estado(i) === 'doing').length;
  const fb = el('nav', { className: 'sub' }, ...FASES.map(([v, l]) => { const b = el('button', { textContent: l, 'aria-pressed': String(v === fase) }); b.onclick = () => { fase = v; render(); }; return b; }));
  const rows = ITEMS.filter(i => fase === '*' || String(i.fase) === fase).map(i => {
    const e = estado(i);
    const sel = el('select', { 'aria-label': 'Estado' }, Object.entries(ESTADOS).map(([v, l]) => el('option', { value: v, textContent: l, selected: v === e })));
    sel.onchange = () => { st.items[i.id] = { estado: sel.value, fecha: today() }; save(); render(); };
    const li = el('li', { className: 'it ' + e }, sel, el('div', {}, el('div', { className: 't' }, link(i.url, i.t)),
      el('div', { className: 'meta' }, el('span', { className: 'tag', textContent: i.area }), el('span', { className: 'tag ' + i.coste, textContent: i.coste }), i.badge !== 'no' ? el('span', { className: 'tag badge', textContent: 'badge ' + i.badge }) : null),
      i.nota ? el('div', { className: 'nota', textContent: i.nota }) : null,
      i.aporte && i.aporte !== '—' ? el('div', { className: 'aporte', textContent: '➜ ' + i.aporte }) : null));
    li.dataset.e = e === 'parked' ? 'todo' : e; li.dataset.area = i.area; return li;
  });
  return [
    el('section', { className: 'kpis' }, card(Math.round(done / act.length * 100) + ' %', `Ruta activa (${done}/${act.length})`), card(doing, `En curso (límite ${WIP_LIMIT})`), card(ITEMS.filter(i => estado(i) === 'done' && i.badge !== 'no').length, 'Credenciales con badge')),
    doing > WIP_LIMIT ? el('div', { className: 'mode tai', textContent: `Tienes ${doing} cosas en curso. Cierra alguna antes de empezar otra: el máximo son ${WIP_LIMIT}.` }) : null,
    el('div', { className: 'row' }, ...[['kanban', '▦ Kanban'], ['tema', '◫ Por temática']].map(([v, l]) => { const b = el('button', { className: 'seg' + ((st.cfg.rutaVista || 'kanban') === v ? ' on' : ''), textContent: l }); b.onclick = () => { st.cfg.rutaVista = v; save(); render(); }; return b; })),
    botonesClaude(),
    el('div', { className: 'row' }, ...['gratis', 'bonificable', 'pago'].map(c => el('span', { className: 'tag ' + c, textContent: `${c}: ${ITEMS.filter(i => i.coste === c && i.fase !== 'A').length}` }))),
    fb, (st.cfg.rutaVista === 'tema') ? el('div', {}, ...[...new Set(rows.map(r => r.dataset.area))].sort((x, y) => (y.startsWith('IA') - x.startsWith('IA')) || x.localeCompare(y)).map(ar => el('div', { className: 'group' }, el('div', { className: 'gt', textContent: `${ar} · ${rows.filter(r => r.dataset.area === ar && r.dataset.e === 'done').length}/${rows.filter(r => r.dataset.area === ar).length}` }), el('ul', {}, ...rows.filter(r => r.dataset.area === ar))))) : fase === 'A' ? el('ul', {}, ...rows) : el('div', { className: 'kanban' }, ...[['todo', 'Pendiente'], ['doing', `En curso · WIP ${doing}/${WIP_LIMIT}`], ['done', 'Hecho']].map(([e, l]) =>
      el('div', { className: 'col' + (e === 'doing' && doing > WIP_LIMIT ? ' over' : '') }, el('div', { className: 'colh', textContent: l }), el('ul', {}, ...rows.filter(r => r.dataset.e === e))))),
  ];
}

function vCv() {
  return [
    el('h2', { textContent: 'Tareas de CV y marca personal' }),
    ...TASKS.map(t => taskRow({ k: t.id, perm: true, area: 'CV', t: t.t, checked: t.hecho || !!st.tasks[t.id] })),
    el('h2', { textContent: 'Proyectos de portfolio (GitHub)' }),
    el('ul', {}, ...PROJECTS.map(p => el('li', { className: 'it' }, el('span', { textContent: '◆' }), el('div', {}, el('div', { className: 't', textContent: p.t }), el('div', { className: 'nota', textContent: p.stack }))))),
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
  const mk = (txt, modo) => { const b = el('button', { textContent: txt }); b.onclick = async () => {
    const p = promptClaude(modo); try { await navigator.clipboard.writeText(p); } catch {}
    window.open('https://claude.ai/new?q=' + encodeURIComponent(p), '_blank', 'noopener'); toast('Abriendo Claude (prompt copiado también)'); }; return b; };
  return el('div', { className: 'row' }, mk('🔎 Buscar cursos nuevos con Claude', 'buscar'), mk('🧭 Optimizar mi ruta con Claude', 'optimizar'));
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
    const go = el('button', { textContent: 'Conectar' });
    const msg = el('small', {});
    go.onclick = async () => { try { setToken(tk.value.trim(), rp.value.trim()); tk.value = ''; msg.textContent = 'Conectando…'; await connect(); render(); } catch (e) { clearToken(); msg.textContent = e.message; } };
    box.append(el('div', { className: 'gt', textContent: 'Conecta este dispositivo (una sola vez)' }),
      el('small', { textContent: 'Crea un token fine-grained con acceso SOLO al repositorio de datos (Contents: Read and write) y pégalo aquí. Queda guardado únicamente en este navegador.' }),
      el('p', {}, link('https://github.com/settings/personal-access-tokens/new', 'Crear token en GitHub →')),
      el('div', { className: 'row' }, tk, rp, go), msg);
  }
  return box;
}

// ───────────── Tema claro/oscuro ─────────────
const THEMES = ['auto', 'light', 'dark'], TI = { auto: '🌓', light: '☀️', dark: '🌙' };
const getTheme = () => { try { return localStorage.getItem('cyberRoadmap.theme') || 'auto'; } catch { return 'auto'; } };
function applyTheme() { const t = getTheme(); document.documentElement.dataset.theme = t; const b = document.getElementById('theme'); if (b) { b.textContent = TI[t]; b.title = 'Tema: ' + t; }
  const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches); document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#070b16' : '#f4f6fb'); }
document.getElementById('theme').onclick = () => { const t = THEMES[(THEMES.indexOf(getTheme()) + 1) % 3]; try { localStorage.setItem('cyberRoadmap.theme', t); } catch {} applyTheme(); toast('Tema: ' + { auto: 'automático', light: 'claro', dark: 'oscuro' }[t]); };
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme); applyTheme();

function render() {
  document.getElementById('tabs').replaceChildren(...VISTAS.map(([v, l, ic]) => { const b = el('button', { className: 'tab', title: l, 'aria-pressed': String(v === vista) }, el('span', { className: 'ic', textContent: ic }), el('span', { className: 'lb', textContent: l })); b.onclick = () => { vista = v; location.hash = v; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); }; return b; }));
  const f = { hoy: vHoy, semana: vSemana, unir: vUnir, tai: vTai, ruta: vRuta, cv: vCv }[vista] || vHoy;
  document.getElementById('view').replaceChildren(...f().filter(Boolean));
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
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
