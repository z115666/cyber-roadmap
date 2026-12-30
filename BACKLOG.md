# Backlog

## ✅ Sprint 1 (dic-2026)
PWA con vistas Hoy, Semana, Grado, TAI, Certificaciones y CV · repositorio de datos privado con token fine-grained · sincronización sin pérdidas (409 → merge) · lectura de TAI Campus · calendario de la universidad vía iCal con GitHub Actions · vigía del BOE · modo claro/oscuro · Pomodoro · Hansei/Kaizen · Kanban con WIP · radar de IA por temática · CI de QA + guardián OPSEC.

## 🟡 Sprint 2 — Organización y exámenes
- [ ] **Modo examen**: repaso espaciado 7/21/45 días por tema y cuenta atrás por asignatura (temas repasados frente a días restantes).
- [ ] **Material de estudio por tema** (privado): apuntes definitivos, PDFs para imprimir y **flashcards** con repetición espaciada generadas a partir de los temas.
- [ ] Tests de tema del calendario con seguimiento por asignatura.
- [ ] **Plan por tiempo disponible**: «hoy tengo 2 h» → reparto de pomodoros por prioridades.
- [ ] **Notificaciones push** (entregas, cierres de test, racha, caducidad del token).
- [x] Vista compacta para el móvil (v3.6.0: Enfoque, una tarea a la vista).
- [ ] **Radar mensual automático** de cursos gratuitos o con badge (avisos en la app).

## ✅ Sprint 2.5 — Proyectos
Tablero por estado, siguiente acción por proyecto, hábitos de áreas, taller de escritura, proyecto del día por días temáticos.

## 🔵 Sprint 3 — IA local y portfolio
- [ ] **IA local con Ollama** (solo en tu PC): preguntas del tema del día, corrección y explicación de fallos; nada sale del equipo.
- [ ] Página pública de credenciales (Credly, Microsoft Learn, AENOR) para el CV.
- [ ] Tests unitarios del motor del plan y de la fusión de datos.

## v3.0.0 (21-dic-2026)
- [x] Tableros con SortableJS 1.15.7 (MIT, alojado en `vendor/`): arrastrar en móvil y ordenar, también en Certificaciones
- [x] Panel lateral, modo foco a pantalla completa, buscador y captura con Ctrl+K, bandeja GTD
- [x] Gráficos SVG propios con lectura interactiva (tiempo por área, notas del TAI)
- [x] Service worker (primero la red) y versión visible en el pie
- [x] Flashcards con ts-fsrs (v3.5.0)

## v3.1.0 (21-dic-2026)
- [x] Ruta de seguridad en IA: OWASP 2026, HTB COAE, OSAI, SC-500 (AZ-500 retirado), ISO 42001 Auditor Líder
- [x] Proyectos programados con fecha «desde»: en Pausa hasta que toca y aviso para activarlos

## v3.3.0 (22-dic-2026)
- [x] Hoy con cuatro aspectos intercambiables: clásica, la línea (metro), el sello (cuaderno) y la baraja; mismos datos, elección sincronizada
- [x] Tipografías OFL alojadas en `fonts/`; foto final de la baraja solo en el repositorio privado
- [x] El cupo del día no cambia al completarlo: el siguiente tema llega mañana

## v3.4.0 (22-dic-2026)
- [x] Panel de proyecto ancho, a dos columnas y con pantalla completa
- [x] Tareas y notas sin el recorte de 200 caracteres; una lista pegada crea un paso por línea
- [x] Prompt por tarea y envío a Claude (`claude.ai/new?q=` o la app de escritorio)
- [x] Robot `scripts/pendientes.py`: lee las casillas abiertas de la hoja de ruta de cada proyecto; el mismo guion sirve para volcar tareas desde otras conversaciones

## v3.5.0 (22-dic-2026)
- [x] Tarjetas de repaso con FSRS (ts-fsrs 6.0.1, MIT, alojado en `vendor/`): contenido solo en el repositorio privado, sin conexión y con progreso sincronizado
- [x] Enlace desde el repaso de Hoy al mazo de cada tema; máximo de 15 nuevas al día
- [ ] Tarjetas del Tema 2 en adelante, según lleguen los apuntes definitivos

## v3.6.0 (23-dic-2026)
- [x] Vista «Enfoque», la inicial: una sola tarea a la vista y el resto a un clic
- [x] Panel de proyecto en una columna: ahora, los tres siguientes y lo demás plegado
- [x] Envío a una conversación existente: primero copia y confirma, después abre

## v3.7.0 (23-dic-2026)
- [x] Extensión propia para escribir la tarea en la conversación vinculada de Claude (`extension/`), con prueba de extremo a extremo

## v3.8.0 (27-dic-2026)
- [x] Práctica: Bandit, retos de equipo azul, Starting Point y Agent Breaker en la ruta
- [x] Plantilla de nota de laboratorio con las dos caras, Red Team y Blue Team (`plantillas/`)

## v3.8.2 (30-dic-2026), ciclo PDCA
- [x] Un equipo nuevo respeta la vista de Hoy elegida
- [x] En Enfoque las entregas van siempre delante, aunque los datos lleguen tarde
- [x] Robots a horas con menos espera; el BOE se revisa en las dos pasadas
- [x] Aviso a las IAs cuando un proyecto pasa de 25 tareas abiertas
