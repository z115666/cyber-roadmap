"""Pruebas del volcado de pendientes: lectura de casillas, fusión sin duplicados y respeto de lo ya marcado."""
import json, os, subprocess, sys, tempfile
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, R + "/scripts")
import pendientes as P
md = "# A\n- [ ] Vieja\n## Pendiente\n### Coche\n- [ ] **Uno** con `código`\n      y su continuación\n- [x] Dos\nTexto\n- [ ] [Tres](https://x.y)\n"
c = P.casillas(md, "pendiente")
assert c == [(False, "Uno con código y su continuación", "Coche"), (True, "Dos", "Coche"), (False, "Tres", "Coche")], c
a = P.funde([{"k": "z", "t": "Charla", "o": "chat"}], c, "2026-01-01")
assert [q["t"] for q in a] == ["Uno con código y su continuación", "Tres", "Charla"], "no debe entrar lo que ya nació hecho"
b = P.funde(a, [(True, "Tres", "Coche")], "2026-02-02")
assert [(q["t"], q.get("ok")) for q in b] == [("Tres", True), ("Charla", None)] and b[0]["f"] == "2026-01-01"
with tempfile.TemporaryDirectory() as t:
    est = {"proy": {"p": {"extra": ["Mía"]}}}; json.dump({"perfil": {"proyectos": [{"id": "p", "t": "P", "backlog": ["Base"]}]}, "estado": est}, open(t + "/data.json", "w"))
    run = lambda i, *a: subprocess.run([sys.executable, R + "/scripts/pendientes.py", *a], cwd=t, input=i, text=True, capture_output=True)
    assert "añadidas: 1" in run("- base\n- MÍA\n- Nueva ||| Haz esto\n- nueva\n", "anadir", "p").stdout, "duplica tareas"
    d = json.load(open(t + "/data.json")); assert d["estado"] == est and d["perfil"]["pendientes"]["p"][0]["q"] == "Haz esto"
    assert "marcadas: 1" in run("Nueva", "hecho", "p").stdout and "Nueva" not in run("", "lista", "p").stdout and run("x", "anadir", "zz").returncode
    assert run("", "nuevo", "otra-app", "Otra app", "Para probar", "yo/otra").returncode == 0 and "añadidas: 1" in run("Tarea", "anadir", "otra-app").stdout
    assert all(run("", "nuevo", *x).returncode for x in [("otra-app", "Z", "o"), ("dos", "otra APP", "o"), ("Mal Id", "Y", "o"), ("tres", "T", "o", "sin-barra")]), "admite altas repetidas o no válidas"
print("✅ pendientes: correcto")
