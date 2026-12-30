// Las tres pieles de Hoy: línea, sello y baraja. Reciben datos y acciones de app.js y no guardan nada por su cuenta.
const NS = 'http://www.w3.org/2000/svg';
const dibujo = (d, cls, caja = '0 0 100 100', t) => { const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', caja); s.setAttribute('class', cls); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); p.setAttribute('fill-rule', 'evenodd'); if (t) p.setAttribute('transform', t); s.append(p); return s; };
const SUMI = 'M310 -79Q297 -58 276 -34Q254 -9 234 4Q287 30 320 62Q354 95 370 144Q386 192 386 265V342Q364 336 342 330Q321 324 298 318Q291 340 276 368Q261 396 243 415Q310 425 384 449Q458 473 525 510Q494 538 464 571Q434 604 405 644H296V714Q288 703 275 685Q262 667 250 650Q239 633 233 622Q215 638 185 660Q155 681 122 700Q90 720 64 730L124 824Q150 813 182 796Q214 778 244 758Q275 739 296 721V739H551V838H674V739H948V644H829Q770 565 707 511Q773 480 846 458Q918 437 987 429Q977 418 966 399Q955 380 946 360Q937 341 933 327Q913 332 894 336Q874 341 855 346V-72H741V100H474Q453 36 412 -7Q371 -50 310 -79ZM136 -68 34 5Q57 35 81 76Q105 117 128 162Q151 208 170 251Q188 294 198 328Q206 319 224 305Q241 291 260 278Q280 265 293 257Q282 222 264 178Q245 135 223 90Q201 44 178 3Q156 -38 136 -68ZM185 393Q168 410 138 431Q107 452 74 472Q42 491 16 502L75 598Q119 577 168 548Q218 518 251 492Q243 483 230 464Q216 444 204 424Q191 405 185 393ZM497 339H741V383Q708 396 676 411Q645 426 616 444Q559 408 497 383ZM494 193H741V246H497Q496 233 496 220Q495 206 494 193ZM613 565Q661 601 698 644H524Q542 622 564 602Q587 583 613 565Z'; // 済 (hecho), trazado de Zen Kaku Gothic New (OFL)
const sumi = () => dibujo(SUMI, 'sumi', '0 0 1000 1000', 'matrix(1 0 0 -1 0 880)');
const mayus = s => s.charAt(0).toUpperCase() + s.slice(1);
const plural = (n, uno, varios) => n === 1 ? uno : varios;

export const PIELES = [['enfoque', 'Enfoque'], ['clasica', 'Clásica'], ['linea', 'La línea'], ['sello', 'El sello'], ['baraja', 'La baraja']];
export const escena = (piel, c) => ({ linea, sello, baraja })[piel]?.(c) || null;

function botonTiempo(c, x) {
  const on = c.corre === x.k, b = c.el('button', { className: 'tb' + (on ? ' on' : ''), 'aria-label': (on ? 'Parar cronómetro: ' : 'Empezar cronómetro: ') + x.t }, c.icon(on ? 'stop' : 'play'));
  b.onclick = () => c.tiempo(x); return b;
}
const limpio = t => t.replace(/ · /g, ', '), titulo = (c, x) => x.url ? c.link(x.url, limpio(x.t)) : limpio(x.t);

// ───────────── 0. Enfoque: una sola tarea a la vista ─────────────
let tarde = [], elegida = '', filaDia = '';
export function enfoque(c) {
  const { el } = c, d = c.iso(new Date()), ahora = new Date().getHours() * 60 + new Date().getMinutes(); if (filaDia !== d) { tarde = []; elegida = ''; filaDia = d; }
  // Una clase o cita que aún no toca no compite por tu atención: se recuerda abajo hasta media hora antes
  const cita = x => { const m = /^(?:Clase )?(\d{2}):(\d{2})/.exec(x.t); return m && +m[1] * 60 + +m[2] - ahora > 30 ? m[1] + ':' + m[2] : ''; };
  const vivas = c.tareas.filter(x => !x.hecha), citas = vivas.filter(cita), listas = vivas.filter(x => !cita(x)), n = c.tareas.length, ok = n - vivas.length;
  // Manda el orden del plan (las entregas primero) aunque los datos lleguen tarde; solo lo cambian «Luego» y lo que elijas
  const hay = k => listas.some(x => x.k === k); tarde = tarde.filter(hay); if (!hay(elegida)) elegida = '';
  const fila = [...(elegida ? [elegida] : []), ...listas.map(x => x.k).filter(k => k !== elegida && !tarde.includes(k)), ...tarde.filter(k => k !== elegida)];
  const top = listas.find(x => x.k === fila[0]), cola = fila.slice(1).map(k => listas.find(x => x.k === k)), corre = top && c.corre === top.k;
  const recuerda = citas.length ? el('p', { className: 'enf-cita', textContent: citas.map(x => limpio(x.t)).join('. ') }) : null, avance = el('p', { className: 'enf-av', textContent: `${ok} de ${n} hechas hoy` });
  if (!top) return el('section', { className: 'enf' }, ...[avance, el('h2', { textContent: citas.length ? 'Nada más hasta la próxima cita' : 'Ya está todo por hoy' }), el('p', { textContent: 'Descansa: lo de mañana se prepara solo.' }), recuerda].filter(Boolean));
  const go = el('button', { className: 'pri' }, c.icon(corre ? 'stop' : 'play'), corre ? 'Parar' : 'Empezar 25 min'); go.onclick = () => c.tiempo(top);
  const si = el('button', {}, c.icon('check'), 'Hecha'); si.onclick = () => c.marcar(top, true);
  const no = el('button', { textContent: 'Luego', disabled: !cola.length }); no.onclick = () => { tarde = [...tarde.filter(k => k !== top.k), top.k]; elegida = ''; c.pinta(); };
  const elige = x => { const b = el('button', { className: 'enf-otra' }, el('span', { textContent: limpio(x.t) })); b.onclick = () => { elegida = x.k; c.pinta(); scrollTo(0, 0); }; return b; };
  return el('section', { className: 'enf' }, ...[avance, el('h2', {}, titulo(c, top)), top.sub ? el('p', { className: 'enf-sub', textContent: limpio(top.sub) }) : null, el('div', { className: 'row' }, go, si, no), recuerda,
    cola.length ? el('details', { className: 'mas' }, el('summary', { textContent: `Ver las otras ${cola.length}` }), ...cola.map(elige)) : null].filter(Boolean));
}

// ───────────── 1. La línea: plano de metro hasta los exámenes ─────────────
let diaTren = 0;
function linea(c) {
  const { el, U } = c, dIni = c.days(U.desde), dFin = c.days(U.hasta), hay = dFin >= 0, N = hay ? Math.max(14, dFin) : 60;
  const fecha = d => { const x = new Date(); x.setDate(x.getDate() + d); return x; }, iso = d => c.iso(fecha(d));
  const larga = d => mayus(fecha(d).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }));
  const corta = d => fecha(d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  const X = d => Math.max(0, Math.min(100, d / N * 100)) + '%', tope = Math.max(0, dIni - 4);
  diaTren = Math.min(diaTren, N);
  // Temas pendientes repartidos por igual entre hoy y los exámenes
  const reparto = U.asignaturas.map(a => { const n = a.pend.length; return a.pend.map((k, i) => ({ k, d: Math.round(tope * i / Math.max(1, n)) })); });
  const paradas = U.asignaturas.map((a, i) => ({ n: i + 1, t: a.corto, nota: `${a.hechos}/${a.total}`, fin: hay ? Math.max(0, dIni) : N,
    p: [...(hay && dIni > 0 ? reparto[i].map(x => ({ d: x.d, t: 'Tema ' + x.k, hecho: a.hoy.includes(x.k) })) : []), ...c.entregas.filter(e => e.asig === a.id && c.days(e.f) >= 0 && c.days(e.f) <= N).map(e => ({ d: c.days(e.f), t: e.t, cuadro: true }))] }));
  const nT = c.tai.sig ? Math.min(c.tai.total - c.tai.sig, c.tai.hastaPausa) : -1;
  paradas.push({ n: 6, t: 'Oposición TAI', nota: `${c.tai.hechos}/${c.tai.total}`, fin: N, p: [...Array.from({ length: Math.max(0, Math.floor(nT / 5) + 1) }, (_, i) => ({ d: i * 5, t: 'Tema ' + (c.tai.sig + i * 5) })), ...(c.tai.examen && c.days(c.tai.examen) >= 0 && c.days(c.tai.examen) <= N ? [{ d: c.days(c.tai.examen), t: 'Examen', cuadro: true }] : [])] });
  paradas.push({ n: 7, t: 'Proyectos', nota: '', fin: N, p: c.proyectos.flatMap(p => [p.fecha && { d: c.days(p.fecha), t: p.t + ', fecha límite', cuadro: true }, p.desde && { d: c.days(p.desde), t: p.t + ', empieza' }]).filter(x => x && x.d >= 0 && x.d <= N) });
  // Los círculos se apartan hacia la derecha lo justo para poder pulsarlos todos; su fecha no cambia
  for (const l of paradas) { const sep = N * .037, ocupado = l.p.filter(x => x.cuadro).map(x => x.d); for (const x of l.p.filter(q => !q.cuadro).sort((a, b) => a.d - b.d)) { let v = x.d, m; while ((m = ocupado.filter(d => Math.abs(d - v) < sep - 1e-6)).length) v = Math.max(...m) + sep; x.v = v; ocupado.push(v); } }

  const cuando = el('p', { className: 'ln-cuando' }), est = el('h2', { className: 'ln-est' }), aviso = el('p', { className: 'ln-aviso' });
  const tren = el('div', { className: 'ln-tren', 'aria-hidden': 'true' }), dia = el('section', { className: 'ln-dia', 'aria-live': 'polite' });
  const rango = el('input', { type: 'range', min: 0, max: N, step: 1, value: diaTren, id: 'tren', className: 'ln-rango' });
  const botones = [];
  const temaDe = d => { let k = null; reparto.forEach(r => r.forEach(x => { if (x.d <= d && (k === null || x.k > k)) k = x.k; })); return k; };
  function pinta() {
    const d = diaTren, exam = hay && d >= dIni, k = d === 0 && U.K ? U.K : temaDe(d), faltan = dIni - d;
    cuando.textContent = larga(d) + (exam ? '. Final de trayecto:' : '. Próxima estación:');
    const nuevo = exam ? 'Exámenes' : k && hay ? 'Tema ' + k : 'Todo repasado';
    if (est.textContent !== nuevo) { est.textContent = nuevo; if (!c.calma()) est.animate([{ transform: 'translateY(35%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'ease-out' }); }
    aviso.textContent = exam ? `Exámenes de la UNIR, hasta el ${corta(dFin)}.` : hay ? `Correspondencia con ${U.asignaturas.length} asignaturas. ${plural(faltan, 'Falta 1 día', `Faltan ${faltan} días`)} para los exámenes.` : 'Sin exámenes a la vista.';
    tren.style.left = X(d); rango.setAttribute('aria-valuetext', larga(d));
    botones.forEach(b => b.classList.toggle('pasada', +b.dataset.d < d));
    const f = iso(d), cosas = [...c.entregas.filter(e => e.f === f).map(e => ['Entrega', e.t + ', ' + c.asig(e.asig)]), ...c.clases.filter(x => x.f === f).map(x => ['Clase', x.h + ', ' + c.asig(x.asig)]), ...c.tests.filter(x => x.f === f).map(x => ['Test', `Tema ${x.tema}, ${c.asig(x.asig)}`])];
    const prox = c.entregas.filter(e => e.f >= f).sort((a, b) => a.f < b.f ? -1 : 1)[0];
    dia.replaceChildren(el('h3', { textContent: d ? larga(d) : 'Hoy en el campus' }),
      ...(cosas.length ? cosas.slice(0, 8).map(([q, t]) => el('p', {}, el('b', { textContent: q + ': ' }), t)) : [el('p', { textContent: 'Sin clases, entregas ni tests.' })]),
      ...(prox && prox.f !== f ? [el('h3', { textContent: 'Siguiente entrega' }), el('p', {}, el('b', { textContent: corta(c.days(prox.f)) + ': ' }), prox.t + ', ' + c.asig(prox.asig))] : []));
  }
  const ir = d => { const antes = tren.offsetLeft; diaTren = d; rango.value = d; pinta(); if (!c.calma()) tren.animate([{ transform: `translateX(${antes - tren.offsetLeft}px)` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.3,1.25,.5,1)' }); };
  rango.oninput = () => { diaTren = +rango.value; pinta(); };
  const meses = [[0, 'Hoy']]; for (let d = 6; d <= N - 3; d++) { const q = fecha(d).getDate(); if (q === 1 || q === 15) meses.push([d, corta(d)]); }
  const via = el('div', { className: 'ln-via' }, ...paradas.map(l => {
    const f = el('div', { className: 'ln-fila l' + l.n }, el('i', { className: 'ln-rail', style: `width:${X(l.fin)}` }));
    for (const p of l.p) { const b = el('button', { className: 'ln-p' + (p.cuadro ? ' cuadro' : '') + (p.hecho ? ' hecho' : ''), title: `${l.t}, ${p.t}, ${corta(p.d)}`, 'aria-label': `${l.t}, ${p.t}, ${corta(p.d)}` }); b.style.left = X(p.v ?? p.d); b.dataset.d = p.d; b.onclick = () => ir(p.d); botones.push(b); f.append(b); }
    return f; }));
  if (hay && dIni > 0) via.append(el('div', { className: 'ln-nudo', style: `left:${X(dIni)};height:${U.asignaturas.length * 46 - 12}px`, 'aria-hidden': 'true' }), el('div', { className: 'ln-fin', style: `right:${100 - dIni / N * 100}%` }, 'Exámenes'));
  via.append(tren);
  const n = c.tareas.filter(x => !x.hecha).length;
  const raiz = el('div', { className: 'piel ln' },
    el('div', { className: 'ln-cab' }, el('div', { className: 'ln-tit' }, cuando, est), aviso),
    el('div', { className: 'ln-scroll', tabIndex: 0, role: 'group', 'aria-label': 'Plano de líneas hasta los exámenes' }, el('div', { className: 'ln-plano' },
      el('span'), el('div', { className: 'ln-meses' }, ...meses.map(([d, t]) => el('span', { textContent: t, style: `left:${X(d)}` }))),
      el('div', { className: 'ln-nombres' }, ...paradas.map(l => el('div', { className: 'l' + l.n }, el('b', { textContent: l.n }), el('span', { textContent: l.t }), l.nota ? el('small', { textContent: l.nota }) : null))), via,
      el('label', { htmlFor: 'tren', textContent: 'Mueve el tren' }), el('div', { className: 'ln-mando' }, rango))),
    el('p', { className: 'ln-ley', textContent: 'Círculos, temas; cuadrados, entregas y fechas límite. Pulsa cualquiera para ir a ese día.' }),
    el('div', { className: 'ln-abajo' },
      el('section', {}, el('h3', { textContent: n ? `Paradas de hoy: ${plural(n, 'queda 1', `quedan ${n}`)}` : 'Has llegado a todas las paradas de hoy' }), ...c.tareas.map(x => {
        const b = el('button', { className: 'ln-ok' + (x.hecha ? ' on' : ''), 'aria-pressed': String(x.hecha), 'aria-label': (x.hecha ? 'Pasada: ' : 'He llegado: ') + x.t, textContent: x.hecha ? 'Pasada' : 'He llegado' }); b.onclick = () => c.marcar(x, !x.hecha);
        return el('div', { className: 'ln-tarea l' + ({ TAI: 6, Proyectos: 7 }[x.area] || (x.area === 'UNIR' ? U.asignaturas.findIndex(a => x.asig === a.id) + 1 || 8 : 8)) + (x.hecha ? ' ok' : '') }, el('i'), el('span', { className: 'grow' }, el('span', { className: 'tt' }, titulo(c, x)), x.sub ? el('small', { textContent: x.sub }) : null), botonTiempo(c, x), b); })),
      dia));
  pinta(); return raiz;
}

// ───────────── 2. El sello: la hoja del día y el calendario de días cerrados ─────────────
let mesVisto = 0, recienSellado = false;
function sello(c) {
  const { el } = c, hoy = new Date(), base = new Date(hoy.getFullYear(), hoy.getMonth() + mesVisto, 1), f0 = c.iso(hoy), cerrado = !!c.sellos[f0]?.v;
  const n = c.tareas.filter(x => !x.hecha).length, nd = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate(), hueco = (base.getDay() + 6) % 7;
  const golpe = recienSellado && !c.calma(); recienSellado = false;
  let total = 0; const celdas = Array.from({ length: nd }, (_, i) => {
    const f = c.iso(new Date(base.getFullYear(), base.getMonth(), i + 1)), s = !!c.sellos[f]?.v; if (s) total++;
    const d = el('div', { className: 'se-d' + (f === f0 ? ' hoy' : '') + (!s && c.actividad(f) ? ' algo' : ''), role: 'img', 'aria-label': `${i + 1}${s ? ', día sellado' : f === f0 ? ', hoy' : ''}` }, el('span', { textContent: i + 1 }));
    if (s) { const m = el('span', { className: 'se-m' + (golpe && f === f0 ? ' golpe' : '') }, sumi()); m.style.setProperty('--g', ((i * 37) % 17 - 8) + 'deg'); d.append(m); } return d; });
  const mueve = (v, t, ic) => { const b = el('button', { className: 'tb', 'aria-label': t, disabled: v > 0 && mesVisto >= 0 }, ic); b.onclick = () => { mesVisto += v; c.pinta(); }; return b; };
  const boton = el('button', { className: 'se-boton' }, 'Sellar', el('br'), 'el día'); boton.onclick = () => { recienSellado = true; mesVisto = 0; c.sellar(true); };
  const reabrir = el('button', { className: 'se-reabrir', textContent: 'Reabrir el día' }); reabrir.onclick = () => c.sellar(false);
  const prox = c.entregas.filter(e => c.days(e.f) >= 0).sort((a, b) => a.f < b.f ? -1 : 1).slice(0, 3);
  const pf = f => new Date(f + 'T00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });
  return el('div', { className: 'piel se' }, el('div', { className: 'se-hoja' + (golpe ? ' tiembla' : '') },
    el('section', { className: 'se-izq' },
      el('div', { className: 'se-fecha' }, el('b', { textContent: hoy.getDate() }), el('h2', {}, mayus(hoy.toLocaleDateString('es-ES', { weekday: 'long' })), el('br'), hoy.toLocaleDateString('es-ES', { month: 'long' }))),
      c.U.K ? el('p', { textContent: `Toca el Tema ${c.U.K} de todas las asignaturas. Cuando acabes, sella el día.` }) : null,
      el('div', { className: 'se-lista' }, ...c.tareas.map(x => { const cb = el('input', { type: 'checkbox', checked: x.hecha, 'aria-label': x.t }); cb.onchange = () => c.marcar(x, cb.checked);
        return el('label', { className: 'se-t' + (x.hecha ? ' ok' : '') + (x.urg ? ' urg' : '') }, cb, el('span', { className: 'grow' }, el('span', { className: 'tt' }, titulo(c, x)), x.sub ? el('small', { textContent: x.sub }) : null), botonTiempo(c, x)); }))),
    el('section', { className: 'se-der' },
      el('div', { className: 'se-mes' }, el('h3', { textContent: mayus(base.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })) + `: ${plural(total, '1 sello', total + ' sellos')}` }), mueve(-1, 'Mes anterior', '‹'), mueve(1, 'Mes siguiente', '›')),
      el('div', { className: 'se-cal' }, ...['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(t => el('span', { className: 'se-w', textContent: t })), ...Array.from({ length: hueco }, () => el('span')), ...celdas),
      el('div', { className: 'se-cierre' }, cerrado ? el('div', { className: 'se-grande' + (golpe ? ' golpe' : ''), role: 'img', 'aria-label': 'Día sellado' }, sumi()) : boton,
        el('div', {}, el('b', { textContent: cerrado ? 'Día cerrado' : n ? plural(n, 'Queda 1 tarea', `Quedan ${n} tareas`) : 'Todo hecho' }),
          el('p', { textContent: cerrado ? (n ? 'Lo que falta sigue en la cola para mañana.' : 'Descansa: mañana más.') : n ? 'Puedes sellar igual: lo pendiente sigue mañana.' : 'Estámpalo y descansa.' }), cerrado ? reabrir : null))),
    el('section', { className: 'se-prox' }, el('h3', { textContent: 'Lo próximo' }), ...prox.map(e => el('p', {}, el('b', { textContent: pf(e.f) }), el('br'), e.t + ', ' + c.asig(e.asig))),
      c.days(c.U.desde) >= 0 ? el('p', {}, el('b', { textContent: pf(c.U.desde) }), el('br'), 'Empiezan los exámenes') : null)));
}

// ───────────── 3. La baraja: una carta por tarea, con los palos españoles ─────────────
const PALOS = {
  oros: { t: 'Oros', que: 'grado en la UNIR', cortes: 1, d: 'M50 6a44 44 0 1 0 .01 0zM50 20a30 30 0 1 1-.01 0zM50 30a20 20 0 1 0 .01 0zM50 42a8 8 0 1 1-.01 0z' },
  copas: { t: 'Copas', que: 'certificaciones e inglés', cortes: 2, d: 'M14 8h72c0 30-10 48-28 53v15h17v14H25V76h17V61C24 56 14 38 14 8z' },
  espadas: { t: 'Espadas', que: 'oposición TAI', cortes: 3, d: 'M50 2l10 13v46h18v10H60v15h-4a7 7 0 1 1-12 0h-4V71H22V61h18V15z' },
  bastos: { t: 'Bastos', que: 'proyectos', cortes: 4, d: 'M41 97l-5-38c-9 1-17-5-17-14 0-6 3-10 8-12-1-15 9-29 24-29 14 0 24 11 24 25 6 2 9 7 8 13-1 8-8 13-16 12l-6 43z' },
};
const palo = x => ({ UNIR: 'oros', TAI: 'espadas', Proyectos: 'bastos' })[x.area] || 'copas';
let mazo = [], mazoDia = '', llega = false;
function baraja(c) {
  const { el } = c, f0 = c.iso(new Date()); if (mazoDia !== f0) { mazo = []; mazoDia = f0; }
  const cuenta = {}; const cartas = c.tareas.map(x => { const p = palo(x); cuenta[p] = (cuenta[p] || 0) + 1; return { ...x, p, n: cuenta[p] }; });
  const vivas = cartas.filter(x => !x.hecha), hechas = cartas.filter(x => x.hecha);
  mazo = [...mazo.filter(k => vivas.some(x => x.k === k)), ...vivas.map(x => x.k).filter(k => !mazo.includes(k))];
  const top = vivas.find(x => x.k === mazo[0]), q = mazo.length;
  const cara = x => { const linde = () => el('div', { className: 'ba-pinta', 'aria-hidden': 'true' }, ...Array.from({ length: PALOS[x.p].cortes }, () => el('i')));
    return el('article', { className: 'ba-carta ' + x.p, 'aria-label': x.t }, linde(), el('div', { className: 'ba-cuerpo' }, el('div', { className: 'ba-esq' }, el('b', { textContent: x.n }), el('span', { textContent: PALOS[x.p].t })), dibujo(PALOS[x.p].d, 'ba-palo'), el('h3', {}, titulo(c, x)), x.sub ? el('p', { textContent: x.sub }) : null), linde()); };
  const mesa = el('div', { className: 'ba-mesa' }, q > 2 ? el('i', { className: 'ba-dorso b2', 'aria-hidden': 'true' }) : null, q > 1 ? el('i', { className: 'ba-dorso b1', 'aria-hidden': 'true' }) : null);
  let carta = null, sale = false;
  const tirar = dir => { if (!top || sale) return; sale = true; const fin = () => { llega = true; if (dir > 0) c.marcar(top, true); else { mazo.push(mazo.shift()); c.pinta(); } };
    if (c.calma()) return fin(); carta.style.transition = 'transform .22s ease-in'; carta.style.transform = `translateX(${dir * 760}px) rotate(${dir * 30}deg)`; setTimeout(fin, 210); };
  if (top) {
    carta = cara(top); mesa.append(carta); let o = null, dx = 0;
    if (llega && !c.calma()) carta.animate([{ transform: 'translateY(-14px) rotate(-3deg)' }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,1.5,.4,1)' });
    carta.addEventListener('pointerdown', e => { if (sale || e.target.closest('a,button')) return; o = [e.clientX, e.clientY]; dx = 0; carta.setPointerCapture(e.pointerId); carta.style.transition = 'none'; });
    carta.addEventListener('pointermove', e => { if (!o) return; dx = e.clientX - o[0]; carta.style.transform = `translate(${dx}px,${(e.clientY - o[1]) * .4}px) rotate(${dx / 22}deg)`; mesa.dataset.va = dx > 90 ? 'si' : dx < -90 ? 'no' : ''; });
    const suelta = () => { if (!o) return; o = null; mesa.dataset.va = ''; if (Math.abs(dx) > 90 && !(dx < 0 && q < 2)) return tirar(Math.sign(dx)); carta.style.transition = c.calma() ? 'none' : 'transform .4s cubic-bezier(.2,1.5,.4,1)'; carta.style.transform = 'none'; };
    carta.addEventListener('pointerup', suelta); carta.addEventListener('pointercancel', suelta);
  } else {
    const file = el('input', { type: 'file', accept: 'image/*', hidden: true }); file.onchange = () => file.files[0] && c.ponFoto(file.files[0]);
    const b = el('button', { className: 'ba-b', textContent: c.foto ? 'Cambiar la foto' : 'Elegir una foto' }); b.onclick = () => file.click();
    mesa.append(el('div', { className: 'ba-carta ba-final' }, c.foto ? el('img', { src: c.foto, alt: 'Tu foto' }) : el('div', { className: 'ba-hueco', textContent: 'Pon aquí la foto que quieras ver al terminar' }), el('h3', { textContent: 'Mesa limpia' }), el('p', { textContent: 'No queda nada para hoy.' }), b, file));
  }
  llega = false;
  const no = el('button', { className: 'ba-b', textContent: 'Para luego', disabled: q < 2 }), si = el('button', { className: 'ba-b si', textContent: 'Hecha', disabled: !top }); no.onclick = () => tirar(-1); si.onclick = () => tirar(1);
  const mano = mazo.slice(1), med = (mano.length - 1) / 2;
  return el('div', { className: 'piel ba' }, el('div', { className: 'ba-tapete' },
    el('section', { className: 'ba-izq' }, el('h2', { textContent: !top ? 'Has ganado el día' : q === 1 ? 'La última carta' : `Quedan ${q} cartas` }),
      el('p', { textContent: 'Lanza la carta a la derecha si está hecha, o a la izquierda para luego.' }),
      el('ul', { className: 'ba-palos' }, ...Object.values(PALOS).map(p => el('li', {}, dibujo(p.d, 'ba-ico'), el('span', {}, el('b', { textContent: p.t }), ', ' + p.que))))),
    el('section', { className: 'ba-centro' }, mesa, top ? el('div', { className: 'ba-mandos' }, no, botonTiempo(c, top), si) : null),
    el('section', { className: 'ba-der' }, el('h3', { textContent: `Bazas ganadas: ${hechas.length}` }), hechas.length ? null : el('p', { textContent: 'Las cartas que termines se apilan aquí.' }),
      ...hechas.map(x => { const b = el('button', { className: 'tb', 'aria-label': 'Devolver a la mano: ' + x.t }, c.icon('menos')); b.onclick = () => c.marcar(x, false); return el('div', { className: 'ba-baza ' + x.p }, dibujo(PALOS[x.p].d, 'ba-ico'), el('span', { className: 'grow', textContent: limpio(x.t) }), b); }))),
    mano.length ? el('nav', { className: 'ba-mano', 'aria-label': 'Cartas que quedan' }, ...mano.map((k, j) => { const x = vivas.find(v => v.k === k), b = el('button', { className: x.p, 'aria-label': 'Jugar ahora: ' + x.t, title: x.t }, dibujo(PALOS[x.p].d, 'ba-ico'), el('span', { textContent: limpio(x.t) })); b.style.setProperty('--g', (j - med) * Math.min(5, 34 / mano.length) + 'deg'); b.style.setProperty('--y', Math.min(12, Math.abs(j - med) ** 2 * Math.min(3, 26 / mano.length ** 1.4)) + 'px');
      b.onclick = () => { mazo = [k, ...mazo.filter(z => z !== k)]; llega = true; c.pinta(); }; return b; })) : null);
}
