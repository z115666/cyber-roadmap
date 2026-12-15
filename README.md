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
- Cada versión del service worker invalida la caché. El historial de git permite volver a cualquier versión.

> Proyecto personal de portfolio.
