// Tarjetas de repaso con repetición espaciada (FSRS, ts-fsrs alojado en vendor/).
// El contenido vive en el repositorio privado (tarjetas.json); aquí solo está el motor y la vista.
// Progreso por tarjeta en estado.fc[id] = [vence, estabilidad, dificultad, repasos, fallos, fase, último, intervalo, pasos, primera vez]
import { fsrs, createEmptyCard, generatorParameters, Rating } from './vendor/fsrs.min.js';
const NUEVAS = 15; // tarjetas nuevas al día, para que el repaso siga cabiendo en un rato
const dia = d => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const fuera = v => { const n = new Date(); return v ? { due: new Date(v[0]), stability: v[1], difficulty: v[2], reps: v[3], lapses: v[4], state: v[5], last_review: v[6] ? new Date(v[6]) : undefined, scheduled_days: v[7], learning_steps: v[8], elapsed_days: 0 } : createEmptyCard(n); };
const dentro = (c, primera) => [c.due.toISOString(), +c.stability.toFixed(3), +c.difficulty.toFixed(3), c.reps, c.lapses, c.state, c.last_review?.toISOString() || '', c.scheduled_days, c.learning_steps || 0, primera];
export const plazo = (due, ahora = new Date()) => { const m = Math.max(1, Math.round((due - ahora) / 60000)); return m < 60 ? `${m} min` : m < 1440 ? `${Math.round(m / 60)} h` : m < 2880 ? '1 día' : `${Math.round(m / 1440)} días`; };

/** c: { el, icon, confetti, toast, getEstado, guardar, pinta, asigs, topeTema, examen, anotaTema } */
export function crearTarjetas(c) {
  const { el, icon } = c; let mazo = [], sesion = null;
  const d = el('dialog', { className: 'foco mazo', 'aria-label': 'Tarjetas de repaso' }); document.body.append(d);
  d.addEventListener('close', () => { sesion = null; c.pinta(); });
  const fc = () => (c.getEstado().fc ||= {});
  // Antes del examen ningún intervalo pasa de tres semanas: todo se vuelve a ver a tiempo
  const motor = () => fsrs(generatorParameters({ request_retention: .9, maximum_interval: c.examen() > dia(new Date()) ? 21 : 365, enable_fuzz: false, enable_short_term: true }));
  const filtra = (a, t) => mazo.filter(x => (!a || x.a === a) && (!t || x.t === t));
  const vence = x => { const v = fc()[x.id]; return v && dia(v[0]) <= dia(new Date()); };
  const nuevasHoy = () => { const h = dia(new Date()); return Object.values(fc()).filter(v => v[9] === h).length; };
  function cola(a, t) {
    const xs = filtra(a, t), rep = xs.filter(vence).sort((p, q) => fc()[p.id][0] < fc()[q.id][0] ? -1 : 1), nue = xs.filter(x => !fc()[x.id]);
    if (t) return [...rep, ...nue]; // al abrir un tema concreto entra entero
    // Del plan general: solo temas a los que ya has llegado, y alternando asignaturas (mezclar ayuda a distinguirlas)
    const por = c.asigs().map(s => nue.filter(x => x.a === s.id && (a || x.t <= c.topeTema()))), mix = [];
    for (let i = 0; por.some(l => i < l.length); i++) for (const l of por) if (l[i]) mix.push(l[i]);
    return [...rep, ...mix.slice(0, Math.max(0, NUEVAS - nuevasHoy()))];
  }
  const hechasHoy = () => { const h = dia(new Date()); return Object.values(fc()).filter(v => v[6] && dia(v[6]) === h).length; };
  function abrir(a, t) {
    const q = cola(a, t); document.querySelectorAll('dialog[open]').forEach(x => x.close());
    if (!q.length) return c.toast(filtra(a, t).length ? 'Nada que repasar hoy en este mazo' : 'Todavía no hay tarjetas de este tema');
    sesion = { q, a, t, ini: q.length, ok: 0, mal: new Map(), vista: false }; pinta(); d.showModal(); d.querySelector('.mver')?.focus();
  }
  function nota(g) {
    if (!sesion?.vista) return; const s = sesion, x = s.q.shift(), v = fc()[x.id], ahora = new Date(), r = motor().next(fuera(v), ahora, g).card;
    fc()[x.id] = dentro(r, v?.[9] || dia(ahora)); c.guardar();
    if (g === Rating.Again) s.mal.set(x.id, x);
    if (r.due - ahora < 20 * 60000) s.q.splice(Math.min(s.q.length, g === Rating.Again ? 4 : 8), 0, x); else s.ok++; // vuelve dentro de unas cuantas tarjetas
    s.vista = false; pinta(); d.querySelector('.mver')?.focus();
  }
  function pinta() {
    const s = sesion; if (!s) return; const salir = el('button', { className: 'tb', 'aria-label': 'Cerrar tarjetas' }, icon('cerrar')); salir.onclick = () => d.close();
    if (!s.q.length) {
      const fin = el('button', { className: 'pri', textContent: 'Terminar' }); fin.onclick = () => d.close();
      const an = s.t && !c.temaHecho(s.a, s.t) ? el('button', { textContent: 'Anotar el repaso del tema' }) : null; if (an) an.onclick = () => { c.anotaTema(s.a, s.t); d.close(); };
      if (!s.mal.size) c.confetti();
      return d.replaceChildren(el('div', { className: 'mfin' }, ...[el('h2', { textContent: s.ini === 1 ? 'Una tarjeta repasada' : `${s.ini} tarjetas repasadas` }),
        s.mal.size ? el('p', { textContent: s.mal.size === 1 ? 'Esta se te ha resistido. Vuelve pronto:' : `Estas ${s.mal.size} se te han resistido. Vuelven pronto:` }) : el('p', { textContent: 'Sin fallos. Las verás cuando estés a punto de olvidarlas.' }),
        s.mal.size ? el('ul', {}, ...[...s.mal.values()].slice(0, 8).map(x => el('li', { textContent: x.q }))) : null, el('div', { className: 'row' }, ...[fin, an].filter(Boolean))].filter(Boolean)));
    }
    const x = s.q[0], as = c.asigs().find(q => q.id === x.a), ahora = new Date();
    const cuerpo = [el('p', { className: 'mq', textContent: x.q })]; let pie;
    if (s.vista) {
      cuerpo.push(el('p', { className: 'ma', textContent: x.r }));
      const p = motor().repeat(fuera(fc()[x.id]), ahora);
      pie = el('div', { className: 'mnotas', role: 'group', 'aria-label': '¿Cómo te ha ido?' }, ...[[Rating.Again, 'No la sabía'], [Rating.Hard, 'Me ha costado'], [Rating.Good, 'La sabía'], [Rating.Easy, 'Muy fácil']].map(([g, l], i) => { const b = el('button', { className: 'n' + g }, l, el('small', { textContent: plazo(p[g].card.due, ahora) })); b.onclick = () => nota(g); b.title = 'Tecla ' + (i + 1); return b; }));
    } else { const v = el('button', { className: 'pri mver', textContent: 'Ver la respuesta' }); v.onclick = ver; pie = el('div', { className: 'row' }, v); }
    d.replaceChildren(el('div', { className: 'mcab' }, el('span', { className: 'grow', textContent: `${as?.t || x.a}, tema ${x.t}` }), el('span', { className: 'num', textContent: s.q.length === 1 ? 'Queda 1' : `Quedan ${s.q.length}` }), salir),
      el('div', { className: 'bar' }, el('i', { style: `width:${s.ok / Math.max(s.ini, s.ok + s.q.length) * 100}%` })), el('div', { className: 'mcarta', 'aria-live': 'polite' }, ...cuerpo), pie);
  }
  const ver = () => { sesion.vista = true; pinta(); d.querySelector('.n3')?.focus(); };
  d.addEventListener('keydown', ev => { if (!sesion?.q.length || ev.ctrlKey || ev.metaKey || ev.altKey) return; if (sesion.vista && /^[1-4]$/.test(ev.key)) { ev.preventDefault(); nota(+ev.key); } });
  return {
    abrir, hay: (a, t) => filtra(a, t).length, total: () => mazo.length,
    carga(j) { if (j?.formato !== 'tarjetas/1' || !Array.isArray(j.t)) return false; mazo = j.t.filter(x => x && typeof x.q === 'string' && typeof x.r === 'string').map(x => ({ id: String(x.id), a: String(x.a), t: +x.t, q: x.q, r: x.r })); return true; },
    tarea() { if (!mazo.length) return null; const n = cola().length, h = hechasHoy(); if (!n && !h) return null; return { k: 'tarjetas', area: 'UNIR', t: n ? `Tarjetas de repaso: ${n} para hoy` : `Tarjetas de repaso: ${h} hechas`, sub: n ? `Unos ${Math.max(1, Math.round(n * .4))} min${h ? `, llevas ${h} hoy` : ''}` : 'Al día', url: '#tarjetas', ...(n ? {} : { checked: true }) }; },
    seccion() {
      if (!mazo.length) return [];
      const todo = el('button', { className: 'pri' }, icon('play'), 'Repasar lo de hoy'); todo.onclick = () => abrir();
      return [el('h2', { textContent: 'Tarjetas' }), el('p', { className: 'nota', textContent: `${mazo.length} preguntas de tus apuntes definitivos. Cada una vuelve justo antes de que la olvides, y nunca pasa de tres semanas antes de los exámenes.` }), el('div', { className: 'row' }, todo),
        ...c.asigs().filter(a => filtra(a.id).length).map(a => { const xs = filtra(a.id), v = xs.filter(x => fc()[x.id]), fijas = v.filter(x => fc()[x.id][1] >= 10).length, ts = [...new Set(xs.map(x => x.t))].sort((p, q) => p - q);
          return el('div', { className: 'mfila' }, el('div', { className: 'grow' }, el('b', { textContent: a.t }), el('small', { textContent: `${v.length} de ${xs.length} vistas, ${fijas} bien fijadas` }), el('div', { className: 'bar' }, el('i', { style: `width:${v.length / xs.length * 100}%` }))),
            ...ts.map(t => { const n = cola(a.id, t).length, b = el('button', { textContent: `Tema ${t}` + (n ? `: ${n}` : ''), 'aria-label': `${a.t}, tema ${t}: ${n} tarjetas para hoy` }); b.onclick = () => abrir(a.id, t); return b; })); })];
    },
  };
}
