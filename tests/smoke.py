"""QA de humo: carga cada vista en claro/oscuro y móvil/escritorio, simula TAI Campus y la API de GitHub
(incluido un conflicto 409) y falla ante cualquier error de JavaScript o de consola."""
import json, base64, sys, subprocess, time, datetime as dt
from playwright.sync_api import sync_playwright
BASE = "http://localhost:8765/"
srv = subprocess.Popen([sys.executable, "-m", "http.server", "8765"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.5)
hoy = dt.date.today().isoformat()
remoto = {"perfil": {"unir": {"entregas": [{"f": hoy, "h": "23:59", "asig": "apt", "t": "Entrega de prueba"}],
          "clasesFechadas": [{"f": hoy, "h": "17:00–18:00", "asig": "arq"}], "tests": [], "eventos": [], "temas": {"apt": 10}},
          "notas": {}, "tareas": [], "proyectos": [{"id": "escritos", "t": "Escritos", "estado": "activo", "prio": 1, "next": "Escribir", "obras": ["Obra A"], "backlog": ["Paso uno", "Paso dos"]}], "pendientes": {"escritos": [{"k": "q1", "t": "Volcada", "o": "chat", "f": hoy}]}, "habitos": [{"id": "h1", "t": "Hábito", "meta": 1, "per": "semana"}], "avisos": [{"id": "T", "f": hoy, "t": "Aviso de prueba", "url": "https://www.boe.es/", "fuente": "BOE", "visto": False}]},
          "estado": None}
st = {"sha": "s0", "conflict": True, "puts": 0}
MAZO = {"formato": "tarjetas/1", "t": [{"id": f"apt1-{i}", "a": "apt", "t": 1, "q": f"Pregunta {i}", "r": f"Respuesta {i}"} for i in range(3)]}
def api(route, req):
    if req.method == "GET":
        c = base64.b64encode(json.dumps(MAZO if "tarjetas.json" in req.url else remoto).encode()).decode()
        return route.fulfill(status=200, content_type="application/json", body=json.dumps({"content": c, "sha": st["sha"], "size": 10}))
    if st["conflict"]:
        st["conflict"] = False; return route.fulfill(status=409, body="{}")
    st["puts"] += 1; st["sha"] = f"s{st['puts']}"
    route.fulfill(status=200, content_type="application/json", body=json.dumps({"content": {"sha": st["sha"]}}))
errores = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for vp, scheme in [({"width": 1200, "height": 900}, "dark"), ({"width": 390, "height": 844}, "light")]:
            ctx = b.new_context(viewport=vp, color_scheme=scheme); ctx.route("https://api.github.com/**", api)
            pg = ctx.new_page()
            pg.on("pageerror", lambda e: errores.append(f"pageerror: {e}"))
            pg.on("console", lambda m: m.type == "error" and "409" not in m.text and errores.append(f"console: {m.text}"))
            pg.goto(BASE)
            pg.evaluate("""localStorage.setItem('cyberRoadmap.token','github_pat_TEST');
                           localStorage.setItem('tai_temario_check', JSON.stringify({'I-1': Date.now()}));
                           localStorage.setItem('tai_hist', JSON.stringify([{tit:'t', fecha: Date.now(), nota: 80}]));""")
            for v in ["hoy", "semana", "proy", "unir", "tai", "ruta", "cv"]:
                pg.goto(BASE + "#" + v); pg.reload(); pg.wait_for_timeout(900)
                assert pg.locator("#view").inner_text().strip(), f"vista vacía: {v}"
            pg.goto(BASE + "#hoy"); pg.reload(); pg.wait_for_timeout(1200)
            assert pg.locator(".aviso").count() >= 1, "no aparece el aviso del BOE"
            # Enfoque es la vista inicial: una sola tarea, y «Luego» y «Hecha» pasan a otra
            assert pg.locator(".enf h2").count() == 1 and not pg.locator(".aviso").first.is_visible(), "Enfoque no abre limpio"
            assert "Entrega" in pg.locator(".enf h2").inner_text(), "la entrega de hoy no va primero"
            u = pg.locator(".enf h2").inner_text(); pg.get_by_role("button", name="Luego", exact=True).click(); pg.wait_for_timeout(200)
            assert pg.locator(".enf h2").inner_text() != u, "«Luego» no pasa de tarea"
            v0 = pg.locator(".enf-av").inner_text(); pg.locator(".enf .row button", has_text="Hecha").click(); pg.wait_for_timeout(300); assert pg.locator(".enf-av").inner_text() != v0, "Enfoque no marca la tarea"
            pg.locator("summary", has_text="Cambiar de vista").click(); pg.get_by_role("button", name="Clásica", exact=True).click(); pg.wait_for_timeout(700)
            assert "Entrega de prueba" in pg.content(), "no se aplican las entregas privadas"
            pg.locator("label.task input").first.click(); pg.wait_for_timeout(3500)
            assert "Sincronizado" in pg.locator("#sync").inner_text(), "la sincronización no termina tras el 409"
            assert "null" not in pg.locator("#view").inner_text(), "se imprime un null en Hoy"
            # Pieles de Hoy: mismos datos en las tres, se recuerda la elegida y cada una marca tareas
            piel = lambda n: (pg.get_by_role("button", name=n, exact=True).click(), pg.wait_for_timeout(700))
            piel("La línea"); n0 = pg.locator(".ln-ok.on").count()
            pg.locator(".ln-ok:not(.on)").first.click(); pg.wait_for_timeout(300)
            assert pg.locator(".ln-ok.on").count() == n0 + 1, "la línea no marca la parada"
            antes = pg.locator(".ln-cuando").inner_text(); pg.locator("#tren").focus(); pg.keyboard.press("ArrowRight")
            assert pg.locator(".ln-cuando").inner_text() != antes, "el tren no se mueve"
            piel("El sello"); assert pg.locator(".se-t input:checked").count() == n0 + 1, "el sello no ve lo marcado en la línea"
            pg.locator(".se-boton").click(); pg.wait_for_timeout(700); assert pg.locator(".se-d.hoy .se-m").count() == 1, "el día no se sella"
            pg.locator(".se-reabrir").click(); pg.wait_for_timeout(300); assert pg.locator(".se-m").count() == 0, "el día no se reabre"
            piel("La baraja"); assert pg.locator(".ba-baza").count() == n0 + 1, "la baraja no ve lo marcado"
            u = pg.locator(".ba-cuerpo h3").inner_text(); pg.get_by_role("button", name="Para luego").click(); pg.wait_for_timeout(700)
            assert pg.locator(".ba-cuerpo h3").inner_text() != u, "«Para luego» no pasa de carta"
            pg.locator(".ba-carta").scroll_into_view_if_needed(); a = pg.locator(".ba-esq").bounding_box(); pg.mouse.move(a["x"] + 90, a["y"] + 20); pg.mouse.down(); pg.mouse.move(a["x"] + 260, a["y"] + 30, steps=8); pg.mouse.up(); pg.wait_for_timeout(800)
            assert pg.locator(".ba-baza").count() == n0 + 2, "lanzar la carta a la derecha no la da por hecha"
            while pg.locator(".ba-b.si:not([disabled])").count(): pg.locator(".ba-b.si").click(); pg.wait_for_timeout(450)
            assert pg.locator(".ba-final").count() == 1, "la baraja no llega al final del día"
            pg.reload(); pg.wait_for_timeout(1000); assert pg.locator(".ba-final").count() == 1, "no se recuerda la vista o el día no queda cerrado"
            piel("Clásica"); assert pg.locator(".ring b").inner_text() == "100%", "la clásica no coincide con la baraja"
            # Proyectos: arrastrar entre columnas, panel de detalle, bandeja y buscador
            pg.goto(BASE + "#proy"); pg.reload(); pg.wait_for_timeout(1200)
            if vp["width"] > 700:
                a = pg.locator('[data-id="escritos"]').bounding_box(); z = pg.locator('.klist[data-e="secundario"]').bounding_box()
                pg.mouse.move(a["x"] + 60, a["y"] + a["height"] - 6); pg.mouse.down(); pg.mouse.move(a["x"] + 80, a["y"] + a["height"], steps=4)
                pg.mouse.move(z["x"] + 90, z["y"] + 30, steps=15); pg.wait_for_timeout(300); pg.mouse.up(); pg.wait_for_timeout(700)
                assert pg.locator('.klist[data-e="secundario"] [data-id="escritos"]').count() == 1, "el arrastre no mueve la tarjeta"
            pg.locator('[data-id="escritos"] .kt').click(); pg.locator(".panel label.task input").first.click(); pg.wait_for_timeout(300)
            assert "Hechos (1)" in pg.locator(".panel").inner_text(), "el panel no cuenta los pasos"
            # Tareas largas sin recorte, lista pegada, prompt y envío a Claude
            largo = "Cambios del tráiler " + "con mucho detalle " * 60 + "FIN"
            pg.locator('[data-f="nuevo"]').fill(largo); pg.locator(".nuevo button").click(); pg.wait_for_timeout(200)
            pg.locator('[data-f="nuevo"]').fill("- Paso A\n- [ ] Paso B"); pg.locator(".nuevo button").click(); pg.wait_for_timeout(200)
            assert "Más adelante (2)" in pg.locator(".panel").inner_text() and pg.locator(".paso", has_text="Paso B").count() == 1, "la lista pegada no crea un paso por línea"
            pg.evaluate("() => { window.__u = []; window.open = u => { window.__u.push(u); return null; }; }")
            pg.locator(".paso", has_text="Cambios del tráiler").locator(".ptxt").click(); pg.locator('.pedit textarea').nth(1).fill("Prompt de prueba & más"); pg.locator(".pedit .pri").click(); pg.wait_for_timeout(300)
            from urllib.parse import urlparse, parse_qs
            u = pg.evaluate("window.__u[0]"); q = parse_qs(urlparse(u).query)["q"][0]
            assert u.startswith("https://claude.ai/new?") and "FIN" in q and "Prompt de prueba & más" in q, "el envío a Claude pierde texto"
            assert pg.locator(".pedit textarea").nth(1).input_value() == "Prompt de prueba & más", "no se guarda el prompt"
            # Con conversación propia: copia antes de abrir, y no abre nada hasta tener el texto copiado
            pg.evaluate("() => { window.__c = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async t => { window.__c.push([t, window.__u.length]); } } }); }")
            pg.locator("summary", has_text="Estado y conversación").click()
            pg.locator('[data-f="chat"]').fill("https://claude.ai/chat/abc-123"); pg.locator('[data-f="chat"]').press("Tab"); pg.wait_for_timeout(200)
            pg.locator(".pedit .pri").click(); pg.wait_for_timeout(300); u = pg.evaluate("window.__u.pop()")
            assert u.startswith("https://claude.ai/new?q=") and "abc-123" in u and not pg.locator(".envio").is_visible(), "con conversación propia, el play debe abrir un chat nuevo ya escrito"
            pg.get_by_role("button", name="Copiar y abrir su conversación").click(); pg.wait_for_timeout(300); assert "Texto copiado" in pg.locator(".envio").inner_text()
            assert pg.evaluate("window.__u.length") == 1 and "Prompt de prueba" in pg.evaluate("window.__c[0][0]"), "abre la conversación antes de copiar"
            pg.get_by_role("button", name="Abrir la conversación").click(); pg.wait_for_timeout(200); assert pg.evaluate("window.__u[1]") == "https://claude.ai/chat/abc-123"
            # Si el navegador rechaza los dos métodos, el texto queda a la vista y seleccionado
            pg.evaluate("() => { navigator.clipboard.writeText = async () => { throw new Error('no'); }; document.execCommand = () => false; }")
            pg.get_by_role("button", name="Copiar y abrir su conversación").click(); pg.wait_for_timeout(300); assert "no me ha dejado copiar" in pg.locator(".envio").inner_text()
            pg.get_by_role("button", name="Cancelar").click(); pg.wait_for_timeout(100)
            pg.get_by_role("button", name="Quitar").click(); pg.wait_for_timeout(200); assert "Más adelante (1)" in pg.locator(".panel").inner_text(), "no se quita el paso"
            assert pg.locator(".paso", has_text="Volcada").count() == 1, "no llegan los pendientes de las conversaciones"
            pg.keyboard.press("Escape"); pg.keyboard.press("Control+k"); pg.keyboard.type("Idea de prueba"); pg.keyboard.press("Enter"); pg.wait_for_timeout(300)
            assert pg.locator(".entrada", has_text="Idea de prueba").count() == 1, "la captura rápida no llega a la bandeja"
            # Una entrega marcada sigue marcada aunque el robot reordene la lista, y no arrastra a otra
            guardadas = list(remoto["perfil"]["unir"]["entregas"])
            pg.evaluate("s => { const k = 'cyberRoadmap.v1', x = JSON.parse(localStorage.getItem(k)); x.tasks = { 'ent:apt-entrega-de-prueba': true, 'ent:0': true }; localStorage.setItem(k, JSON.stringify(x)); }", None)
            remoto["perfil"]["unir"]["entregas"] = [{"f": hoy, "h": "23:59", "asig": "arq", "t": "Entrega nueva"}] + guardadas
            pg.goto(BASE + "#unir"); pg.reload(); pg.wait_for_timeout(1200)
            assert pg.locator("label.task", has_text="Entrega de prueba").locator("input").is_checked(), "se pierde la entrega marcada"
            assert not pg.locator("label.task", has_text="Entrega nueva").locator("input").is_checked(), "se marca una entrega que no es"
            # Tarjetas: descarga, repaso con fallo y acierto, progreso guardado y aviso en Hoy
            remoto["perfil"]["tarjetasV"] = "v1"; pg.goto(BASE + "#unir"); pg.reload(); pg.wait_for_timeout(1500)
            pg.get_by_role("button", name="Repasar lo de hoy").click(); assert "Quedan 3" in pg.locator(".mazo").inner_text()
            pg.locator(".mver").click(); assert "Respuesta 0" in pg.locator(".mazo").inner_text(), "no se ve la respuesta"
            pg.keyboard.press("1"); pg.wait_for_timeout(100); assert "Quedan 3" in pg.locator(".mazo").inner_text(), "la fallada debe volver en la misma sesión"
            for _ in range(12):
                if not pg.locator(".mver").count(): break
                pg.keyboard.press("Enter"); pg.keyboard.press("4"); pg.wait_for_timeout(60)
            assert "3 tarjetas repasadas" in pg.locator(".mazo").inner_text() and "Pregunta 0" in pg.locator(".mfin").inner_text(), "el resumen no recoge los fallos"
            pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
            fc = pg.evaluate("JSON.parse(localStorage.getItem('cyberRoadmap.v1')).fc"); assert len(fc) == 3 and all(v[0] > v[6] for v in fc.values()), "no se guarda el progreso"
            pg.goto(BASE + "#hoy"); pg.reload(); pg.wait_for_timeout(900); piel("Clásica"); assert pg.locator("label.task", has_text="3 hechas").count() == 1, "Hoy no refleja las tarjetas"
            remoto["perfil"].pop("tarjetasV")
            remoto["perfil"]["unir"]["entregas"] = guardadas
            pg.goto(BASE + "#tai"); pg.reload(); pg.wait_for_timeout(900)
            assert int(pg.locator(".kpi b").first.inner_text().split("/")[0]) >= 1, "no se lee el progreso de TAI Campus"
            ctx.close()
        b.close()
finally:
    srv.terminate()
if errores:
    print("\n".join(errores)); sys.exit("❌ Errores en el navegador")
print(f"✅ QA de humo superado (PUTs: {st['puts']})")
