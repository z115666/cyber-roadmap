// Lee la tarea del fragmento de la dirección (#cyber-roadmap=…), que no llega a ningún servidor, y la escribe en el cuadro de mensaje.
// Seguridad: solo acepta visitas que vienen de Cyber Roadmap, trata la tarea como texto sin formato y nunca pulsa «Enviar».
(() => {
  const CLAVE = '#cyber-roadmap=', ORIGEN = 'https://z115666.github.io';
  if (window !== window.top || !location.hash.startsWith(CLAVE)) return;
  let texto = ''; try { texto = decodeURIComponent(location.hash.slice(CLAVE.length)).slice(0, 20000); } catch { /* dirección dañada */ }
  history.replaceState(history.state, '', location.pathname + location.search);
  let origen = ''; try { origen = new URL(document.referrer).origin; } catch { /* sin procedencia */ }
  if (!texto || origen !== ORIGEN) return;

  const plano = t => t.replace(/\s+/g, ' ').trim(), marca = plano(texto).slice(0, 60), fin = plano(texto).slice(-40);
  const visible = e => { const r = e.getBoundingClientRect(); return r.width > 120 && r.height > 10; };
  // El cuadro de mensaje es el editable visible que está más abajo en la página
  const cuadro = () => [...document.querySelectorAll('[contenteditable="true"], textarea')].filter(visible).sort((a, b) => b.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom)[0];
  const leido = e => plano(e.value ?? e.innerText), puesto = e => leido(e).includes(marca) && leido(e).includes(fin);
  const espera = ms => new Promise(r => setTimeout(r, ms));

  async function escribe(e) {
    e.focus(); const previo = leido(e), t = previo ? '\n\n' + texto : texto; // un borrador que ya tuvieras se respeta
    if (e.tagName === 'TEXTAREA') { e.setSelectionRange(e.value.length, e.value.length); document.execCommand('insertText', false, t); await espera(150); return puesto(e); }
    const alFinal = async () => { const s = getSelection(); s.selectAllChildren(e); s.collapseToEnd(); s.modify('move', 'forward', 'documentboundary'); await espera(120); }; // el editor necesita un instante para enterarse
    await alFinal(); const d = new DataTransfer(); d.setData('text/plain', t);
    e.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); await espera(300);
    if (puesto(e)) return true;
    if (leido(e) !== previo) return false; // algo ha entrado a medias: no se repite, se ofrece copiar
    await alFinal(); document.execCommand('insertText', false, t); await espera(300); return puesto(e);
  }

  function rescate() { // si Claude cambia su página, el texto no se pierde
    const caja = document.createElement('div'), p = document.createElement('p'), b = document.createElement('button'), x = document.createElement('button');
    caja.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483647;max-width:340px;padding:16px;border-radius:10px;background:#16181c;color:#fff;font:15px/1.45 system-ui';
    p.textContent = 'No he podido escribir la tarea de Cyber Roadmap en este chat.'; p.style.margin = '0 0 12px';
    for (const [k, t] of [[b, 'Copiar el texto'], [x, 'Cerrar']]) { k.textContent = t; k.style.cssText = 'min-height:40px;margin-right:8px;padding:0 14px;border:0;border-radius:8px;cursor:pointer;font:inherit;background:#fff;color:#16181c'; }
    b.onclick = async () => { await navigator.clipboard.writeText(texto); p.textContent = 'Copiado. Pégalo en el mensaje con Ctrl+V.'; }; x.onclick = () => caja.remove();
    caja.setAttribute('role', 'alert'); caja.append(p, b, x); document.body.append(caja);
  }

  (async () => {
    let antes = null, igual = 0;
    for (let i = 0; i < 100; i++) { // hasta 25 s: la conversación tiene que terminar de cargar
      await espera(250); const e = cuadro(); igual = e && e === antes ? igual + 1 : 0; antes = e;
      if (igual >= 4) { if (await escribe(e)) { await espera(1200); const f = cuadro(); if (f && puesto(f)) return; if (f && !leido(f) && await escribe(f)) return; } return rescate(); }
    }
    if (document.body) rescate();
  })();
})();
