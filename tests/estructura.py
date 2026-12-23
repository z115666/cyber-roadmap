"""Protección de funcionalidad: comprueba que cada vista conserva sus controles (pestañas, tareas,
cronómetros, formularios, selectores del Kanban, exportar/importar…) tras cualquier cambio de diseño.
Sustituye a record-wiring, que no ve los controles porque la interfaz se crea desde JavaScript."""
import os, re, sys, subprocess, time, textwrap
from playwright.sync_api import sync_playwright, expect

BASE = "http://localhost:8767/"
CHROME = os.environ.get("CHROMIUM_PATH")
srv = subprocess.Popen([sys.executable, "-m", "http.server", "8767"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.5)
errores = []
def check(cond, msg):
    if not cond: errores.append(msg)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(**({"executable_path": CHROME} if CHROME else {}))
        for vp in [{"width": 1280, "height": 900}, {"width": 375, "height": 812}]:
            pg = b.new_page(viewport=vp)
            pg.goto(BASE + "#hoy"); pg.wait_for_timeout(600)
            pg.locator("summary", has_text="Cambiar de vista").click(); pg.get_by_role("button", name="Clásica", exact=True).click(); pg.wait_for_timeout(600)
            # Navegación: 6 pestañas en el mismo orden
            expect(pg.locator("nav#tabs")).to_match_aria_snapshot(textwrap.dedent("""
                - navigation "Secciones":
                  - button /Hoy/
                  - button /Semana/
                  - button /UNIR/
                  - button /TAI/
                  - button /Certif/
                  - button /CV/"""))
            check(pg.get_by_role("button", name=re.compile(r"^Tema (automático|claro|oscuro)")).count() == 1, "falta el botón de tema")
            v = pg.locator("#view")
            # Hoy: plan con casillas y cronómetros, siguiente acción, regla, Hansei y mapa
            n = v.locator("label.task input[type=checkbox]").count()
            check(n >= 5, f"Hoy: solo {n} tareas")
            check(v.get_by_role("button", name=re.compile("Empezar cronómetro")).count() == n, "Hoy: no todas las tareas tienen cronómetro")
            check(v.get_by_role("button", name=re.compile("Empezar 25 min")).count() == 1, "Hoy: falta la siguiente acción")
            check(v.get_by_role("group", name=re.compile("Regla de campaña")).count() == 1, "Hoy: falta la regla de campaña")
            check(v.locator("textarea").count() == 2, "Hoy: falta Hansei")
            check(v.locator(".heat .cell").count() == 14, "Hoy: falta el mapa de 14 días")
            check(v.locator(".kpi").count() == 5, "Hoy: faltan cifras")
            for vista, comprobaciones in {
                "semana": [(".day", 7, "días de la agenda"), (".kpi", 4, "cifras Kaizen")],
                "unir": [(".subj", 5, "asignaturas"), (".subj input[type=date]", 5, "fechas de examen"), (".subj input[type=number]", 5, "nº de temas"), (".subj .tema", 50, "temas")],
                "tai": [(".tema.tl", 34, "temas del temario"), ("input[type=date]", 1, "fecha del examen"), ("input[type=number]", 1, "nota del test"), (".kpi", 4, "cifras")],
                "cv": [("label.task", 4, "tareas de CV"), ("li.proj", 8, "proyectos"), ("input[type=password]", 1, "token")],
            }.items():
                pg.goto(BASE + "#" + vista); pg.reload(); pg.wait_for_timeout(600)
                for sel, esperado, que in comprobaciones:
                    real = v.locator(sel).count(); check(real == esperado, f"{vista}: {que} {real} ≠ {esperado}")
            check(v.get_by_role("button", name="Exportar JSON").count() == 1 and v.get_by_role("button", name="Importar JSON").count() == 1, "cv: falta exportar/importar")
            check(v.get_by_role("button", name="Conectar").count() == 1, "cv: falta conectar")
            pg.goto(BASE + "#ruta"); pg.reload(); pg.wait_for_timeout(600)
            check(v.locator(".kanban .col").count() == 3, "ruta: el Kanban no tiene 3 columnas")
            check(v.locator("nav.sub button").count() == 6, "ruta: faltan fases")
            check(v.get_by_role("button", name=re.compile("con Claude")).count() == 2, "ruta: faltan los botones de Claude")
            v.get_by_role("button", name="Todo", exact=True).click(); pg.wait_for_timeout(300)
            total = v.locator("li.it select").count()
            v.get_by_role("button", name="Por temática").click(); pg.wait_for_timeout(300)
            check(v.locator("li.it select").count() == total and total > 40, f"ruta: la vista por temática pierde elementos ({total})")
            pg.close()
        b.close()
finally:
    srv.terminate()
if errores:
    print("\n".join(errores)); sys.exit(f"❌ Estructura: {len(errores)} controles perdidos")
print("✅ Estructura: todos los controles presentes en escritorio y móvil")
