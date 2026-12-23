"""Vigila el BOE (API pública de datos abiertos) y anota en data.json avisos del TAI/GSI.
Solo lectura de boe.es; escribe únicamente perfil.avisos. Sin secretos más allá del GITHUB_TOKEN del propio workflow."""
import json, re, sys, urllib.request, datetime as dt
# Los títulos del BOE suelen ser genéricos ("procesos selectivos ... Cuerpos de la AGE ... Comisión Permanente de Selección"),
# así que se vigilan también la convocatoria madre (Resolución de 24-11-2026) y la Comisión Permanente de Selección.
PATRONES = [r"T[ée]cnicos Auxiliares de Inform[áa]tica", r"Gesti[óo]n de Sistemas e Inform[áa]tica",
            r"Resoluci[óo]n de 24 de noviembre de 2026", r"Comisi[óo]n Permanente de Selecci[óo]n",
            r"Sistemas y Tecnolog[íi]as de la Informaci[óo]n"]
# Las administraciones locales y autonómicas usan fechas y fórmulas parecidas: no son esta oposición.
AJENOS = r"Ayuntamiento|Diputaci[óo]n|Universidad|Cabildo|Consell|Comarca|Mancomunidad|Consorcio|Comunidad (de|Aut)|Junta de|Generalitat|Xunta|personal estatutario|laboral fijo"
# La fecha sola no basta: ese día firmaron resoluciones muchos organismos. Debe hablar de selección de personal.
SELECCION = r"proceso(s)? selectivo|pruebas selectivas|Comisi[óo]n Permanente de Selecci[óo]n|oposici[óo]n|ingreso.*Cuerpo|personal funcionario"
def interesa(t): return any(re.search(p, t, re.I) for p in PATRONES) and bool(re.search(SELECCION, t, re.I)) and not re.search(AJENOS, t, re.I)
def sumario(fecha):
    req = urllib.request.Request(f"https://www.boe.es/datosabiertos/api/boe/sumario/{fecha:%Y%m%d}", headers={"Accept": "application/json", "User-Agent": "cyber-roadmap-boe-watch"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r: return json.load(r)
    except Exception as e:
        print("sin sumario", fecha, e); return None
def items(node):
    if isinstance(node, dict):
        if "identificador" in node and "titulo" in node: yield node
        for v in node.values(): yield from items(v)
    elif isinstance(node, list):
        for v in node: yield from items(v)
def main():
    data = json.load(open("data.json", encoding="utf-8"))
    avisos = data.setdefault("perfil", {}).setdefault("avisos", [])
    vistos = {a["id"] for a in avisos}
    hoy = dt.date.today(); nuevos = 0
    for d in range(0, 4):  # hoy y 3 días atrás (fines de semana, fallos puntuales)
        f = hoy - dt.timedelta(days=d); s = sumario(f)
        if not s: continue
        for it in items(s):
            t = str(it.get("titulo", ""))
            if interesa(t) and it["identificador"] not in vistos:
                url = it.get("url_html") or f"https://www.boe.es/diario_boe/txt.php?id={it['identificador']}"
                if isinstance(url, dict): url = url.get("texto", "")
                avisos.append({"id": it["identificador"], "f": f.isoformat(), "t": t[:300], "url": str(url), "fuente": "BOE", "visto": False})
                vistos.add(it["identificador"]); nuevos += 1
    data["perfil"]["avisos"] = avisos[-50:]
    data["boeRevisado"] = dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")
    json.dump(data, open("data.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("nuevos avisos:", nuevos)
if __name__ == "__main__": sys.exit(main())
