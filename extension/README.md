# Puente con Claude

Extensión mínima para Brave, Chrome y Edge. Cuando pulsas el play de una tarea en Cyber Roadmap, abre la conversación vinculada y deja la tarea escrita en el mensaje. **Nunca la envía**: el Intro es tuyo.

## Instalar
1. Abre `brave://extensions` (o `chrome://extensions`) y activa «Modo de desarrollador».
2. Pulsa «Cargar descomprimida» y elige esta carpeta.
3. Recarga Cyber Roadmap.

No borres ni muevas la carpeta: el navegador la lee desde ahí.

## Seguridad
- Sin permisos especiales, sin red y sin dependencias. Solo actúa en Cyber Roadmap y en claude.ai.
- En claude.ai no hace nada salvo que la dirección traiga una tarea **y** la visita venga de `z115666.github.io`.
- La tarea viaja en el fragmento de la dirección (`#…`), que no llega a ningún servidor, y se borra de la barra al leerla.
- Si Claude cambia su página y no puede escribir, ofrece copiar el texto.
