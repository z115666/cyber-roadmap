"""Accesibilidad con axe-core: recorre las 6 vistas en escritorio oscuro y móvil claro, con datos
simulados (perfil privado y TAI Campus), y falla ante cualquier violación grave o crítica de WCAG 2.2 AA.
axe-core se instala con npm (`npm i --no-save axe-core@4`); su ruta se puede cambiar con AXE_JS."""
import json, base64, os, sys, subprocess, time, datetime as dt
from playwright.sync_api import sync_playwright

BASE = "http://localhost:8766/"
AXE = os.environ.get("AXE_JS", "node_modules/axe-core/axe.min.js")
FALLA = {"serious", "critical"}
TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]
CHROME = os.environ.get("CHROMIUM_PATH")  # opcional: navegador ya instalado

hoy = dt.date.today()
f = lambda n: (hoy + dt.timedelta(days=n)).isoformat()
remoto = {"perfil": {"tarjetasV": "v1", "unir": {"entregas": [{"f": f(2), "h": "23:59", "asig": "apt", "t": "Entrega de prueba"}],
          "clasesFechadas": [{"f": f(0), "h": "17:00–18:00", "asig": "arq"}], "tests": [{"f": f(3), "h": "23:59", "asig": "apt", "tema": 2}],
          "eventos": [], "hitos": [{"f": f(40), "t": "Hito de prueba"}], "temas": {},
          "grabacionesAt": "2026-12-17T15:38:00+01:00",
          "grabaciones": {"apt": {"url": "https://campusonline.unir.net/", "items": [{"id": "apt-1", "f": f(-3), "h": "19:00", "t": "Clase de prueba", "dur": 60, "vista": False, "quedan": 40}]}}},
          "notas": {}, "tareas": [], "proyectos": [{"id": "p1", "t": "Proyecto", "tipo": "app", "estado": "activo", "prio": 1, "next": "Paso", "backlog": ["Uno", "Dos"]}, {"id": "escritos", "t": "Escritos", "tipo": "obra", "estado": "pausa", "obras": ["Obra A"]}], "habitos": [{"id": "h1", "t": "Hábito", "meta": 2, "per": "semana"}], "avisos": [{"id": "T", "f": f(0), "t": "Aviso de prueba", "url": "https://www.boe.es/", "fuente": "BOE", "visto": False}]},
          "estado": None}

MAZO = {"formato": "tarjetas/1", "t": [{"id": f"apt1-{i}", "a": "apt", "t": 1, "q": f"Pregunta {i}", "r": f"Respuesta {i}"} for i in range(3)]}
def api(route, req):
    if req.method == "GET":
        c = base64.b64encode(json.dumps(MAZO if "tarjetas.json" in req.url else remoto).encode()).decode()
        return route.fulfill(status=200, content_type="application/json", body=json.dumps({"content": c, "sha": "s0", "size": 10}))
    route.fulfill(status=200, content_type="application/json", body=json.dumps({"content": {"sha": "s1"}}))

axe_src = open(AXE, encoding="utf-8").read()
srv = subprocess.Popen([sys.executable, "-m", "http.server", "8766"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.5)
fallos, avisos = [], 0
try:
    with sync_playwright() as p:
        b = p.chromium.launch(**({"executable_path": CHROME} if CHROME else {}))
        for vp, scheme in [({"width": 1280, "height": 900}, "dark"), ({"width": 375, "height": 812}, "light")]:
            ctx = b.new_context(viewport=vp, color_scheme=scheme, reduced_motion="reduce")
            ctx.route("https://api.github.com/**", api)
            pg = ctx.new_page()
            pg.goto(BASE)
            pg.evaluate("""localStorage.setItem('cyberRoadmap.token','github_pat_TESTTESTTESTTESTTESTTEST');
                           localStorage.setItem('tai_temario_check', JSON.stringify({'I-1': Date.now()}));
                           localStorage.setItem('tai_hist', JSON.stringify([{tit:'t', fecha: Date.now(), nota: 80}]));""")
            for v in ["hoy", "linea", "sello", "baraja", "semana", "unir", "tai", "ruta", "proy", "cv", "tarjetas"]:
                piel = {"linea": "La línea", "sello": "El sello", "baraja": "La baraja"}.get(v)
                pg.goto(BASE + "#" + ("hoy" if piel else "unir" if v == "tarjetas" else v)); pg.reload(); pg.wait_for_timeout(900)
                pg.evaluate("scrollTo({ top: 0, behavior: 'instant' })")
                if piel: (pg.locator("summary", has_text="Cambiar de vista").count() and pg.locator("summary", has_text="Cambiar de vista").click()); pg.get_by_role("button", name=piel, exact=True).click(); pg.wait_for_timeout(500)
                if v == "baraja" and vp["width"] < 700: pg.evaluate("scrollTo({ top: 1e6, behavior: 'instant' })"); pg.wait_for_timeout(200)  # la barra inferior no debe tapar la mano
                if v == "proy": pg.locator("[data-id=\"p1\"] .kt").click(); pg.wait_for_timeout(300); pg.locator(".ptxt").first.click(); pg.wait_for_timeout(300)  # panel con un paso abierto
                if v == "tarjetas": pg.get_by_role("button", name="Repasar lo de hoy").click(); pg.locator(".mver").click(); pg.wait_for_timeout(400)
                pg.evaluate(axe_src)  # evaluate no pasa por la CSP de la página
                res = pg.evaluate("tags => axe.run(document, { runOnly: { type: 'tag', values: tags } })", TAGS)
                for x in res["violations"]:
                    nodos = [n["target"][0] for n in x["nodes"][:3]]
                    linea = f"[{scheme} {vp['width']}px #{v}] {x['impact']}: {x['id']} ({len(x['nodes'])}) {x['help']} -> {nodos}"
                    if x["impact"] in FALLA: fallos.append(linea)
                    else: avisos += 1; print("aviso", linea)
            ctx.close()
        b.close()
finally:
    srv.terminate()
if fallos:
    print("\n".join(fallos)); sys.exit(f"❌ axe: {len(fallos)} violaciones graves o críticas")
print(f"✅ axe: 0 violaciones graves o críticas en {2 * 10} pantallas ({avisos} avisos menores)")
