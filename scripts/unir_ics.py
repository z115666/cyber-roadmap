"""Sincroniza el calendario de la UNIR (export iCal de Moodle) con data.json.
La URL (con authtoken de SOLO LECTURA del calendario) llega por el secreto UNIR_ICS_URL y nunca se registra en logs."""
import json, os, re, sys, urllib.request, datetime as dt
from zoneinfo import ZoneInfo
TZ = ZoneInfo("Europe/Madrid")
# Categoría Moodle (curso) -> id de asignatura en la app
CURSOS = {"22634": "apt", "22632": "arq", "22636": "mov", "22631": "bbdd", "22633": "wifi", "3969": "general"}
def unfold(t): return re.sub(r"\r?\n[ \t]", "", t)
def unesc(s): return s.replace("\\n", " ").replace("\\,", ",").replace("\\;", ";").replace("\\\\", "\\").strip()
def parse_dt(v):
    v = v.strip()
    if re.fullmatch(r"\d{8}", v): return dt.datetime.strptime(v, "%Y%m%d").replace(tzinfo=TZ)
    if v.endswith("Z"): return dt.datetime.strptime(v, "%Y%m%dT%H%M%SZ").replace(tzinfo=dt.timezone.utc).astimezone(TZ)
    return dt.datetime.strptime(v[:15], "%Y%m%dT%H%M%S").replace(tzinfo=TZ)
def eventos(ics):
    for blk in unfold(ics).split("BEGIN:VEVENT")[1:]:
        o = {}
        for l in blk.splitlines():
            m = re.match(r"^(SUMMARY|DTSTART|DTEND|CATEGORIES|DESCRIPTION|UID)[^:]*:(.*)$", l)
            if m: o[m.group(1)] = m.group(2)
        if "SUMMARY" in o and "DTSTART" in o: yield o
def main():
    url = os.environ.get("UNIR_ICS_URL", "").strip()
    if not url.startswith("https://campusonline.unir.net/calendar/export_execute.php"):
        print("UNIR_ICS_URL no configurado o no válido; nada que hacer."); return 0
    req = urllib.request.Request(url, headers={"User-Agent": "cyber-roadmap-ics"})
    with urllib.request.urlopen(req, timeout=60) as r: ics = r.read(5_000_000).decode("utf-8", "replace")
    if "BEGIN:VCALENDAR" not in ics: print("Respuesta no es iCal (¿token caducado?)"); return 1
    entregas, clases, tests, otros = [], [], [], []
    for o in eventos(ics):
        cat = (o.get("CATEGORIES", "").split("|") + ["", ""])[1]
        asig = CURSOS.get(cat, "general"); s = unesc(o["SUMMARY"]); ini = parse_dt(o["DTSTART"])
        f, h = ini.date().isoformat(), ini.strftime("%H:%M")
        if s.startswith("Vencimiento de "):
            entregas.append({"f": f, "h": h, "asig": asig, "t": s[len("Vencimiento de "):][:160]})
        elif re.search(r"Test Tema\s*\d+", s, re.I):
            n = int(re.search(r"Tema\s*(\d+)", s, re.I).group(1))
            tests.append({"f": f, "h": h, "asig": asig, "tema": n, "t": s[:120]})
        elif "TIPO DE SESI" in o.get("DESCRIPTION", "").upper():
            fin = parse_dt(o["DTEND"]).strftime("%H:%M") if "DTEND" in o else ""
            clases.append({"f": f, "h": f"{h}–{fin}" if fin else h, "asig": asig})
        else:
            otros.append({"f": f, "h": h, "asig": asig, "t": s[:160]})
    data = json.load(open("data.json", encoding="utf-8"))
    u = data.setdefault("perfil", {}).setdefault("unir", {})
    key = lambda x: (x["f"], x.get("h", ""))
    u["entregas"] = sorted(entregas, key=key)
    u["clasesFechadas"] = sorted(clases, key=key)
    u["tests"] = sorted(tests, key=key)
    u["eventos"] = sorted(otros, key=key)
    temas = {}
    for t in tests: temas[t["asig"]] = max(temas.get(t["asig"], 0), t["tema"])
    u["temas"] = temas
    data["unirSincronizado"] = dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")
    json.dump(data, open("data.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"entregas={len(entregas)} clases={len(clases)} tests={len(tests)} otros={len(otros)}")
    return 0
if __name__ == "__main__": sys.exit(main())
