# Seguridad

Para avisar de un fallo, usa **Security → Report a vulnerability** si está disponible o abre una incidencia sin detalles sensibles.

## Modelo de amenazas

**Qué se protege:** el token de GitHub guardado en el navegador, los datos del repositorio privado y las conversaciones de Claude.

| Amenaza | Control | Riesgo que queda |
|---|---|---|
| Código inyectado en la página lee el token | CSP estricta (`script-src 'self'`), interfaz creada sin HTML dinámico, librerías alojadas aquí | Medio: el token está en `localStorage`, compartido por todas las webs del mismo dominio `github.io` |
| Token robado | Token limitado a un solo repositorio y con caducidad (lo configura el usuario) | Quien lo tenga lee y modifica ese repositorio hasta que se revoque |
| Datos personales o claves en el código público | `tests/opsec_guard.sh`, lista privada de términos, bloqueo de secretos de GitHub | Un dato nuevo que no esté en ningún patrón |
| Una web ajena escribe en Claude a través de la extensión | Solo acepta visitas del dominio propio, texto sin formato, nunca envía | Otra web del mismo dominio podría proponer un texto; el usuario lo revisa antes de enviar |
| Una herramienta externa manipulada en las pruebas | Acciones fijadas por hash, permisos mínimos, secretos solo en los robots | Las dependencias indirectas de npm y pip no están fijadas |
| Alguien cambia las instrucciones o los guiones que usan las IAs | Aviso en una incidencia (`vigilante.yml`) y revisión humana | Avisa después del cambio; quien pueda subir también puede quitar el aviso |
| Un cambio defectuoso llega a la web | Pruebas, CodeQL y publicación tras las pruebas | Mientras Pages publique desde la rama, las pruebas solo avisan |

## Volver atrás

Cada versión se identifica por su número (`vX.Y.Z`) en el mensaje del commit. `git revert` del cambio y subir; los datos viven aparte y no se tocan.
