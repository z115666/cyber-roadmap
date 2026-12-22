"""Construye tarjetas.json a partir de tarjetas/<asignatura>-<tema>.txt (una por línea: «pregunta :: respuesta»).
Se ejecuta en el repositorio privado. El identificador sale de la pregunta: corregir una respuesta conserva el progreso."""
import glob, hashlib, json, os, re, sys
out, ids = [], set()
for f in sorted(glob.glob("tarjetas/*-*.txt")):
    m = re.fullmatch(r"([a-z]+)-(\d+)\.txt", os.path.basename(f))
    if not m: sys.exit("nombre no válido: " + f)
    for n, l in enumerate(open(f, encoding="utf-8"), 1):
        if not l.strip() or l.startswith("#"): continue
        q, s, r = l.partition(" :: ")
        if not s or not r.strip(): sys.exit(f"{f}:{n} sin respuesta")
        i = f"{m[1]}{m[2]}-" + hashlib.sha256(q.strip().encode()).hexdigest()[:7]
        if i in ids: sys.exit(f"{f}:{n} pregunta repetida")
        ids.add(i); out.append({"id": i, "a": m[1], "t": int(m[2]), "q": q.strip(), "r": r.strip()})
j = json.dumps({"formato": "tarjetas/1", "t": out}, ensure_ascii=False, indent=0)
open("tarjetas.json", "w", encoding="utf-8").write(j)
d = json.load(open("data.json", encoding="utf-8")); d["perfil"]["tarjetasV"] = hashlib.sha256(j.encode()).hexdigest()[:12]
json.dump(d, open("data.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("tarjetas:", len(out))
