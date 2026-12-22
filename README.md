# Cyber Roadmap

PWA para centralizar mi formación en ciberseguridad: **Grado (UNIR)**, **oposición TAI** y **ruta hacia Cybersecurity Engineer** (certificaciones, badges, CV y portfolio), con un plan diario generado automáticamente.

**Demo:** https://z115666.github.io/cyber-roadmap/

## Funcionalidades
- **Hoy:** plan del día con entregas próximas, clases, repaso por rondas («te toca el Tema N de todas las asignaturas»), tema y test del TAI, certificación en curso e inglés. Incluye cronómetro, racha y mapa de actividad.
- **Modos automáticos:** exámenes de la universidad, examen del TAI o normal.
- **Integración con TAI Campus** (mismo origen): lee en modo solo lectura los temas estudiados, las notas y la racha.
- **Sincronización privada** entre dispositivos mediante un repositorio privado de GitHub y un token fine-grained.

## Arquitectura y seguridad (SDLC)
```
[repo público]  código + catálogo genérico  ──►  GitHub Pages
                       │  (token fine-grained, solo Contents del repo de datos)
                       ▼
[repo privado]  data.json → perfil (entregas, notas personales) + estado (progreso)
```
- Ningún dato personal en el repositorio público (principio de abstracción / OPSEC).
- CSP estricta (`connect-src` limitado a `api.github.com`), DOM sin `innerHTML`, solo enlaces `https:`.
- Fusión sin pérdidas entre dispositivos (uniones y máximos) y reintento automático ante conflictos de escritura.
- El service worker pide siempre la última versión y usa la caché solo sin conexión; la versión publicada se ve en el pie. El historial de git permite volver a cualquier versión.

## Calidad de diseño y accesibilidad (CI)
Cada push a `main` y cada PR pasan, en `.github/workflows/ci.yml`:
- **Guardián OPSEC** y sintaxis JS.
- **Detector anti-slop** ([unslop-anything](https://github.com/erkamyaman/unslop-anything), versión fijada): 0 hallazgos.
- **QA de humo** (`tests/smoke.py`): vistas, temas, móvil, sync con conflicto 409 y TAI Campus.
- **Estructura** (`tests/estructura.py`): ningún control (pestañas, tareas, cronómetros, formularios, Kanban, exportar/importar) desaparece tras un cambio de diseño.
- **Accesibilidad** (`tests/a11y.py`, [axe-core](https://github.com/dequelabs/axe-core)): WCAG 2.2 AA en las 6 vistas, escritorio oscuro y móvil claro; falla ante violaciones graves o críticas.
- **Lighthouse CI** (`lighthouserc.json`): accesibilidad ≥ 95, buenas prácticas ≥ 90, SEO ≥ 90 y CLS ≤ 0,1; los informes se guardan como artefacto (no se suben a ningún servicio).

Ejecución local (con Chromium y `npm i --no-save axe-core@4`):
```
python tests/smoke.py && python tests/estructura.py && python tests/a11y.py && npx @lhci/cli@0.15 autorun
```
El repositorio activa el plugin oficial `frontend-design` de Claude Code (`.claude/settings.json`) para que cualquier pantalla nueva siga la misma dirección visual.

> Proyecto personal de portfolio.

## Aspectos de Hoy
La vista Hoy tiene cuatro aspectos intercambiables (clásica, línea de metro, cuaderno con sello y baraja) en `hoy.js` y `hoy.css`. Todos leen el mismo plan. Tipografías OFL en `fonts/`.
