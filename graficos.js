// Gráficos SVG propios: sin dependencias, con lectura al pasar el ratón, tocar o usar el teclado.
const NS = 'http://www.w3.org/2000/svg';
const s = (tag, at = {}, ...kids) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(at)) n.setAttribute(k, v); n.append(...kids.filter(Boolean)); return n; };
const h = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };

export function anillo(pct, size = 44, col = 'var(--ac)', grosor = 5) {
  const r = (size - grosor - 1) / 2, c = 2 * Math.PI * r, base = { cx: size / 2, cy: size / 2, r, fill: 'none', 'stroke-width': grosor };
  const svg = s('svg', { viewBox: `0 0 ${size} ${size}`, width: size, height: size, class: 'pring', 'aria-hidden': 'true' }, s('circle', { ...base, stroke: 'var(--line)' }));
  if (pct > 0) svg.append(s('circle', { ...base, stroke: col, 'stroke-linecap': 'round', 'stroke-dasharray': `${c * Math.min(1, pct)} ${c}`, transform: `rotate(-90 ${size / 2} ${size / 2})`, class: 'pv' }));
  return svg;
}

// Marco común: el texto de lectura se actualiza con la columna o punto señalado
function marco(titulo, resumen) {
  const f = h('figure', 'graf'), lee = h('figcaption', 'graf-lee', resumen); lee.setAttribute('aria-live', 'polite');
  f.setAttribute('role', 'group'); f.setAttribute('aria-label', titulo);
  return { f, di: t => { lee.textContent = t; }, fin: cuerpo => { f.append(cuerpo, lee); f.addEventListener('pointerleave', () => { lee.textContent = resumen; f.querySelectorAll('.sel').forEach(x => x.classList.remove('sel')); }); return f; } };
}
function zona(at, texto, m, marca) {
  const z = s('rect', { ...at, class: 'graf-zona', tabindex: 0, role: 'img', 'aria-label': texto });
  const on = () => { m.f.querySelectorAll('.sel').forEach(x => x.classList.remove('sel')); marca.classList.add('sel'); m.di(texto); };
  z.addEventListener('pointerenter', on); z.addEventListener('focus', on); z.addEventListener('click', on); return z;
}

// dias: [{et, titulo, v: {area: min}}]; areas: [{id, t, c}]
export function columnas(titulo, dias, areas, resumen) {
  const W = innerWidth < 760 ? 360 : 700, H = 190, x0 = 34, y0 = 160, alto = 140, m = marco(titulo, resumen);
  const tot = dias.map(d => Object.values(d.v).reduce((a, b) => a + b, 0)), max = Math.max(60, Math.ceil(Math.max(...tot) / 60) * 60), paso = (W - x0) / dias.length, an = Math.min(26, paso * .6);
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'graf-svg' });
  for (const f of [0, .5, 1]) { const y = y0 - alto * f; svg.append(s('line', { x1: x0, x2: W, y1: y, y2: y, class: 'graf-rej' }), s('text', { x: x0 - 6, y: y + 4, 'text-anchor': 'end' }, document.createTextNode(max * f >= 60 ? (max * f / 60).toLocaleString('es-ES') + ' h' : Math.round(max * f) + ''))); }
  dias.forEach((d, i) => {
    const x = x0 + paso * i + (paso - an) / 2, g = s('g', { class: 'graf-col' }); let y = y0;
    const vis = areas.filter(a => d.v[a.id] > 0);
    vis.forEach((a, j) => { const al = Math.max(2, d.v[a.id] / max * alto); y -= al; const hh = Math.max(1, al - (j ? 2 : 0)); g.append(s('path', { d: j === vis.length - 1 ? `M${x} ${y + hh}v${-Math.max(0, hh - 4)}q0-${Math.min(4, hh)} 4-${Math.min(4, hh)}h${an - 8}q4 0 4 ${Math.min(4, hh)}v${Math.max(0, hh - 4)}z` : `M${x} ${y}h${an}v${hh}h${-an}z`, fill: a.c })); });
    svg.append(g, s('text', { x: x + an / 2, y: y0 + 18, 'text-anchor': 'middle', class: d.hoy ? 'hoy' : '' }, document.createTextNode(d.et)));
    svg.append(zona({ x: x0 + paso * i, y: 10, width: paso, height: y0 + 14 }, `${d.titulo}: ${tot[i]} min${vis.length ? ' (' + vis.map(a => `${a.t} ${d.v[a.id]}`).join(', ') + ')' : ''}`, m, g));
  });
  const c = h('div'), ley = h('div', 'legend');
  for (const a of areas.filter(a => dias.some(d => d.v[a.id] > 0))) { const l = h('span'), q = h('i', 'graf-key'); q.style.background = a.c; l.append(q, a.t); ley.append(l); }
  c.append(ley, svg); return m.fin(c);
}

// pts: [{et, n, src}] de 0 a 10; objetivo: línea de referencia
export function linea(titulo, pts, objetivo, resumen) {
  const W = innerWidth < 760 ? 360 : 700, H = 200, x0 = 28, x1 = W - 44, y0 = 168, alto = 150, m = marco(titulo, resumen);
  const X = i => pts.length === 1 ? (x0 + x1) / 2 : x0 + 12 + (x1 - x0 - 12) * i / (pts.length - 1), Y = n => y0 - alto * n / 10;
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'graf-svg' });
  for (const n of [0, 5, 10]) svg.append(s('line', { x1: x0, x2: x1, y1: Y(n), y2: Y(n), class: 'graf-rej' }), s('text', { x: x0 - 6, y: Y(n) + 4, 'text-anchor': 'end' }, document.createTextNode(n)));
  svg.append(s('line', { x1: x0, x2: x1, y1: Y(objetivo), y2: Y(objetivo), class: 'graf-obj' }), s('text', { x: x1 + 4, y: Y(objetivo) + 4 }, document.createTextNode('meta ' + objetivo)));
  svg.append(s('path', { d: pts.map((p, i) => `${i ? 'L' : 'M'}${X(i)} ${Y(p.n)}`).join(''), class: 'graf-lin', pathLength: 1 }));
  const an = (x1 - x0) / pts.length;
  pts.forEach((p, i) => { const c = s('circle', { cx: X(i), cy: Y(p.n), r: 5, class: 'graf-pt' }); svg.append(c, zona({ x: X(i) - an / 2, y: 10, width: an, height: y0 }, `${p.et}: ${p.n.toFixed(1)}${p.src ? ' · ' + p.src : ''}`, m, c)); if (i === 0 || i === pts.length - 1) svg.append(s('text', { x: X(i), y: y0 + 20, 'text-anchor': i && pts.length > 1 ? 'end' : 'start' }, document.createTextNode(p.et))); });
  return m.fin(svg);
}
