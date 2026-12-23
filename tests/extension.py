"""Prueba de extremo a extremo de extension/ en un navegador real: play en la app → conversación vinculada → tarea escrita, sin enviar.
La página de Claude es simulada. EDITOR_JS permite usar un editor real (tiptap) en lugar del editable simple."""
import base64, json, mimetypes, os, tempfile
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); EXT = R + "/extension"; APP = "https://z115666.github.io/cyber-roadmap/"
ED = os.environ.get("EDITOR_JS"); CHAT = "https://claude.ai/chat/abc-123"
D = {"perfil": {"proyectos": [{"id": "p1", "t": "Proyecto", "estado": "activo", "backlog": ["Tarea con acentos: ñ, «comillas», <b>etiqueta</b> & 100 %"]}]}, "estado": {"cfg": {}, "proy": {"p1": {"chat": CHAT, "f": "2026-01-01T00:00:00Z"}}}}
PAG = """<!doctype html><html lang=es><meta charset=utf-8><title>c</title><input id=buscar style="width:300px"><main style="height:300px"></main><div id=c style="min-height:40px;width:600px"></div><button id=enviar onclick="window.enviado=1">Enviar</button>
<script>window.quien=document.referrer;const q=new URLSearchParams(location.search);%s</script>%s"""
SIMPLE = "setTimeout(()=>{const e=document.createElement('div');e.contentEditable='true';e.style.cssText='min-height:40px;width:600px;white-space:pre-wrap';e.textContent=q.get('previo')||'';if(!q.has('roto'))document.querySelector('#c').append(e)},900)"
def claude(r, q): r.fulfill(status=200, content_type="text/html; charset=utf-8", body=PAG % (("", "<script src='/ed.js'></script>") if ED else (SIMPLE, "")))
def app(r, q):
    f = R + "/" + (urlparse(q.url).path.replace("/cyber-roadmap/", "") or "index.html")
    r.fulfill(status=200, content_type=(mimetypes.guess_type(f)[0] or "text/plain") + "; charset=utf-8", body=open(f, "rb").read()) if os.path.isfile(f) else r.fulfill(status=404)
def api(r, q): r.fulfill(status=200, content_type="application/json", body=json.dumps({"content": base64.b64encode(json.dumps(D).encode()).decode(), "sha": "a", "size": 9} if q.method == "GET" else {"content": {"sha": "b"}}))
with sync_playwright() as p, tempfile.TemporaryDirectory() as t:
    c = p.chromium.launch_persistent_context(t, headless=True, channel="chromium", service_workers="block", args=[f"--disable-extensions-except={EXT}", f"--load-extension={EXT}"])
    c.route(APP + "**", app); c.route("https://api.github.com/**", api); c.route("https://claude.ai/**", claude)
    if ED: c.route("https://claude.ai/ed.js", lambda r, q: r.fulfill(status=200, content_type="text/javascript", body=open(ED, "rb").read()))
    g = c.new_page(); fallos = []; g.on("pageerror", lambda e: fallos.append(str(e))); g.goto(APP); g.evaluate("localStorage.setItem('cyberRoadmap.token','github_pat_TESTTESTTESTTESTTESTTEST')")
    def play():
        g.goto(APP + "#proy"); g.reload(); g.wait_for_timeout(1500); g.locator('[data-id="p1"] .kt').click(); g.wait_for_timeout(300)
        with c.expect_page() as n: g.locator('.paso button[title="Enviar a Claude"]').click()
        return n.value
    leer = "() => { const e = document.querySelector('[contenteditable=true]'); return e ? e.innerText : null; }"
    n = play(); n.wait_for_timeout(5000); x = n.evaluate(leer) or ""
    assert "Tarea con acentos: ñ, «comillas», <b>etiqueta</b> & 100 %" in x and "volcar-pendientes" in x, f"no se escribe la tarea: {x!r}"
    assert x.count("Tarea con acentos") == 1, "la tarea sale repetida"
    assert n.url == CHAT and not n.evaluate("window.enviado") and n.evaluate("document.querySelector('#buscar').value") == "", "dirección sucia, envío automático o texto en otro campo"
    assert not n.locator("[role=alert]").count(); n.close()
    # Un borrador previo se conserva
    D["estado"]["proy"]["p1"]["f"] = "2099-01-01T00:00:00Z"; b = c.new_page(); b.route("https://claude.ai/**", claude)
    h = "#cyber-roadmap=" + "Hola%0A%0Asegunda%20l%C3%ADnea"
    g.evaluate("u => { const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; a.referrerPolicy = 'origin'; document.body.append(a); window.__a = a; }", CHAT + "?previo=Mi%20borrador" + h)
    with c.expect_page() as q: g.evaluate("window.__a.click()")
    q = q.value; q.wait_for_timeout(5000); x = q.evaluate(leer); assert x.startswith("Mi borrador") and "segunda línea" in x, f"se pierde el borrador: {x!r}"; q.close()
    # Un enlace que no viene de Cyber Roadmap no escribe nada
    b.goto(CHAT + h); b.wait_for_timeout(4000); assert "Hola" not in (b.evaluate(leer) or ""), "acepta tareas de otra página"
    # Si no hay cuadro de mensaje, ofrece copiar
    if not ED:
        g.evaluate("u => { window.__a.href = u; }", CHAT + "?roto=1" + h)
        with c.expect_page() as q: g.evaluate("window.__a.click()")
        q = q.value; q.evaluate("document.querySelector('#buscar').remove()"); q.wait_for_timeout(27000); assert "Copiar el texto" in q.locator("[role=alert]").inner_text(), "sin rescate"
    assert not fallos, fallos; c.close()
print("✅ extensión: la tarea llega a la conversación vinculada y no se envía sola" + (" (tiptap)" if ED else ""))
