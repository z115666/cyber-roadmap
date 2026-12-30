"""Vuelca tareas pendientes en los proyectos de data.json (solo perfil.pendientes).

  python pendientes.py repos                 lee las casillas «- [ ]» de los documentos indicados en cada proyecto
                                             (perfil.proyectos[].fuentes = [{repo, ruta, desde?}])
  python pendientes.py anadir PROYECTO < f   añade una tarea por línea; «tarea ||| prompt» si lleva prompt para Claude
  python pendientes.py hecho PROYECTO < f    marca como hechas las tareas que coincidan con cada línea
  python pendientes.py nuevo ID "Título" "Objetivo" [repo]   da de alta un proyecto (entra como secundario)
  python pendientes.py lista [PROYECTO]      proyectos disponibles, o tareas abiertas de uno

Se ejecuta en la carpeta de data.json. `repos` solo muestra recuentos: corre en un repositorio público.
Nunca toca `estado`: lo que has marcado, editado o quitado en la app se respeta."""
import base64, datetime as dt, hashlib, json, os, re, sys, unicodedata, urllib.error, urllib.parse, urllib.request
TOPE = 80
TOPE = 25  # solo avisa: a partir de aquí una lista deja de ayudar
def norma(t): return re.sub(r"[^a-z0-9]+", " ", unicodedata.normalize("NFD", t).encode("ascii", "ignore").decode().lower()).strip()
def clave(t): return hashlib.sha256(norma(t).encode()).hexdigest()[:10]
def limpia(t):
    t = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", t); t = re.sub(r"(\*\*|__|`)", "", t)
    return re.sub(r"\s+", " ", t).strip()
def casillas(md, desde=None):
    """Devuelve [(hecha, texto, sección)]. Une las líneas de continuación de cada casilla."""
    out, sec, dentro, activo = [], "", not desde, None
    for l in md.splitlines():
        h = re.match(r"#{1,6}\s+(.*)", l)
        if h:
            sec, activo = limpia(h[1]), None
            if desde and norma(desde) in norma(sec): dentro = True
            continue
        c = re.match(r"\s*[-*]\s+\[([ xX])\]\s+(.*)", l)
        if c: activo = [c[1] != " ", c[2], sec] if dentro else None; activo and out.append(activo)
        elif activo and re.match(r"\s{2,}\S", l) and not re.match(r"\s*[-*]\s", l): activo[1] += " " + l.strip()
        else: activo = None
    return [(a, limpia(b), c) for a, b, c in out]
def lee(repo, ruta):
    if not re.fullmatch(r"[\w.-]+/[\w.-]+", repo) or ".." in ruta: raise ValueError("fuente no válida")
    h = {"Accept": "application/vnd.github+json", "User-Agent": "cyber-roadmap-pendientes"}
    if os.environ.get("REPOS_TOKEN"): h["Authorization"] = "Bearer " + os.environ["REPOS_TOKEN"]
    with urllib.request.urlopen(urllib.request.Request(f"https://api.github.com/repos/{repo}/contents/{urllib.parse.quote(ruta)}", headers=h), timeout=30) as r:
        return base64.b64decode(json.load(r)["content"]).decode("utf-8")
def funde(viejos, leidas, hoy):
    """Lo del repositorio manda: entra lo abierto, se marca lo que pasa a hecho y sale lo que se borra del documento."""
    antes = {q["k"]: q for q in viejos if q.get("o") == "repo"}; nuevos, vistos = [], set()
    for ok, t, g in leidas:
        k = clave(t)
        if not t or k in vistos or (ok and k not in antes): continue
        vistos.add(k); nuevos.append({"k": k, "t": t[:2000], "g": g[:80], "o": "repo", "f": antes.get(k, {}).get("f", hoy), **({"ok": True} if ok else {})})
    return nuevos[:TOPE] + [q for q in viejos if q.get("o") != "repo" and q["k"] not in vistos]
def main(a):
    d = json.load(open("data.json", encoding="utf-8")); pf = d.setdefault("perfil", {}); pen = pf.setdefault("pendientes", {})
    ids = {p["id"]: p for p in pf.get("proyectos", [])}; hoy = dt.date.today().isoformat(); que = a[0] if a else ""
    if que == "repos":
        ok = mal = 0
        for i, p in enumerate(ids.values()):
            fs = p.get("fuentes") or []
            if not fs: continue
            try: leidas = [c for f in fs for c in casillas(lee(f["repo"], f["ruta"]), f.get("desde"))]
            except Exception as e: mal += 1; print("una fuente no se pudo leer:", type(e).__name__, getattr(e, "code", "")); continue  # se conserva lo anterior
            pen[p["id"]] = funde(pen.get(p["id"], []), leidas, hoy); ok += 1
        print("proyectos leídos:", ok, "con error:", mal, "tareas:", sum(len(v) for v in pen.values()))
    elif que == "lista":
        if len(a) < 2:
            for i, p in ids.items(): print(i, "|", p["t"])
            return
        ed = d.get("estado", {}).get("proy", {}).get(a[1], {}); bk = ed.get("bk", {}); no = ed.get("no", {})
        filas = [(str(i), t, False) for i, t in enumerate(ids[a[1]].get("backlog") or [])] + [("x%d" % i, t, False) for i, t in enumerate(ed.get("extra", []))] + [("c" + q["k"], q["t"], q.get("ok", False)) for q in pen.get(a[1], [])]
        for k, t, o in filas:
            if not no.get(k) and not bk.get(k, o): print("-", ed.get("ed", {}).get(k, {}).get("t", t))
        return
    elif que == "nuevo" and len(a) in (4, 5):
        if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", a[1]): sys.exit("El identificador va en minúsculas, con números y guiones")
        if a[1] in ids or norma(a[2]) in {norma(p["t"]) for p in ids.values()}: sys.exit("Ese proyecto ya existe. Usa: lista")
        if len(a) == 5 and not re.fullmatch(r"[\w.-]+/[\w.-]+", a[4]): sys.exit("El repositorio va como usuario/nombre")
        pf.setdefault("proyectos", []).append({"id": a[1], "t": a[2][:80], "tipo": "app", "estado": "secundario", "prio": 3, "obj": a[3][:300], **({"repo": a[4]} if len(a) == 5 else {})}); print("proyecto creado:", a[1])
    elif que in ("anadir", "hecho") and len(a) > 1:
        if a[1] not in ids: sys.exit("No existe ese proyecto. Usa: lista")
        l, n = pen.setdefault(a[1], []), 0; ex = d.get("estado", {}).get("proy", {}).get(a[1], {}).get("extra", [])
        ya = {q["k"] for q in l} | {clave(t) for t in (ids[a[1]].get("backlog") or []) + ex}
        for linea in sys.stdin.read().splitlines():
            t, _, q = re.sub(r"^\s*[-*•]\s+(\[[ xX]\]\s*)?", "", linea).partition("|||"); t, q = t.strip(), q.strip().replace("\\n", "\n")
            if not t: continue
            if que == "hecho":
                for x in l:
                    if x["k"] == clave(t): x["ok"] = True; n += 1
            elif clave(t) not in ya: ya.add(clave(t)); l.append({"k": clave(t), "t": t[:4000], "o": "chat", "f": hoy, **({"q": q[:8000]} if q else {})}); n += 1
        print({"anadir": "añadidas:", "hecho": "marcadas:"}[que], n)
        ab = sum(not q.get("ok") for q in l)
        if que == "anadir" and ab > TOPE: print(f"AVISO: {a[1]} tiene {ab} tareas abiertas (más de {TOPE}). Antes de añadir más, marca las terminadas y agrupa las parecidas en una sola.")
    else: sys.exit(__doc__)
    json.dump(d, open("data.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
if __name__ == "__main__": main(sys.argv[1:])
