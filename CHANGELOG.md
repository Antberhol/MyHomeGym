# Historial de versiones

Todos los cambios relevantes de MyHomeGym. El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y las versiones, [Versionado Semántico](https://semver.org/lang/es/). Cómo se publica una versión: [docs/es/RELEASE.md](docs/es/RELEASE.md).

## [Sin publicar]

### Cambiado

- Las reglas para asistentes de IA pasan de `CLAUDE.md` a `AGENTS.md`, válido para cualquier herramienta, con lo que debe hacer la persona y lo que debe hacer el agente.
- La documentación se divide en `docs/es/` (español) y `docs/en/` (inglés), con un índice en `docs/README.md`. El README principal pasa a estar en inglés; el español está en `README.es.md`.
- Notas de la versión 1.0.0-beta.1 en inglés y en español.
- La app se descarga mucho más ligera, sobre todo desde el móvil: las respuestas van comprimidas (el catálogo pasa de 849 a 50 KB) y los ficheros se guardan en el navegador entre visitas (RNF-5.07).
- Restaurar una copia grande tarda segundos: 10.500 registros pasan de 23 a 1,7 s (RNF-5.06).
- Las fotos del catálogo ya vistas salen al momento, sin esperar a la red, y Configuración pesa 9 KB en vez de 429: el generador de PDF se descarga al usarlo.
- Los diálogos se pueden usar solo con el teclado (RNF-3.09).
- Las fechas de otros años llevan el año (RN-4.17).
- Corregir una sesión recalcula los récords mucho más deprisa con un historial largo: 1.000 entrenos pasan de 5,9 a 0,2 s.
- Spring Boot 3.5.16.

### Añadido
- **Series por tiempo**: planchas, isométricos, estiramientos y cardio se apuntan en minutos y segundos, con un cronómetro que suena al llegar al objetivo y apunta la serie al pararlo. Tienen su objetivo en las rutinas, su récord y su curva, y al importar de Hevy o Strong ya no se pierden (FR-3.20, FR-3.21).
- **Copia automática diaria** de la base de datos, con las 7 últimas a mano y una orden para volver a una de ellas, `--restore-backup=2026-12-23`. Funciona también con la base de datos dañada (FR-6.13, FR-6.14).
- **Importar tu historial de Hevy o Strong**, en Configuración, con vista previa y los récords en su fecha (FR-6.12).
- La ficha de una sesión enseña las notas del entreno.
- **Cambiar la contraseña**, en Configuración. Cierra al momento la sesión en los demás dispositivos (FR-1.10).
- **Recuperar una contraseña olvidada** desde el ordenador del servidor, con `--reset-password=usuario`. La pantalla de acceso explica cómo (FR-1.13).
- **Cerrar sesión en los demás dispositivos**, en Configuración, sin cambiar la contraseña (FR-1.12).
- **Borrar la cuenta** con todos sus datos, en Configuración (FR-1.11).
- Decisiones de arquitectura (ADR) en español y en inglés: `docs/es/adr/` y `docs/en/adr/`.
- Traducción al inglés del módulo 00 de requisitos (docs/en/requirements/00-introduccion.md).
- Traducción al inglés del módulo 01 de requisitos (docs/en/requirements/01-cuenta-y-perfil.md).
- Tests unitarios para `units.js` y `text.js` (`frontend/tests/unit/units-and-text.test.js`): conversiones, round trips y normalización de nombres.

- `SECURITY.md`: qué datos guarda la app, qué conexiones hace y cómo avisar de un fallo de seguridad en privado.
- Documentación en inglés y en español: README, CONTRIBUTING, SECURITY, AGENTS, guía de uso (`docs/en/USER_GUIDE.md`) y arquitectura. Los requisitos y los diagramas siguen solo en español.
- Insignias en el README (CI, versión, licencia y tecnologías).
- Plantillas de GitHub para issues (fallo, mejora y traducción) y para pull requests, con la lista de comprobación de `AGENTS.md`.

### Seguridad

- El servidor envía `Content-Security-Policy`, `Referrer-Policy` y `Permissions-Policy`: el navegador solo ejecuta código de la app y solo se conecta a ella y a las fotos del catálogo (RNF-1.10).
- Un fallo inesperado del servidor ya no incluye detalles internos en la respuesta (RN-6.11).
- Los tokens de sesión caducados se borran (RN-1.13).
- Actualizados parse5, terser y minimatch, con avisos de seguridad en `npm audit`.
- `es-toolkit` 1.54.0, que usan los gráficos por dentro: corrige un aviso de seguridad (GHSA-mc5p-3gj7-h877). La app no usaba la función afectada.

### Corregido

- Progreso → Fuerza fallaba si de un ejercicio solo había series de calentamiento.
- **Desde el móvil, entrando por `http://<ip>:8080`, no se podía terminar el asistente inicial, guardar un entreno, crear una rutina ni apuntar una medición** (RNF-7.07). Copiar una sesión tampoco funcionaba.
- Al recargar en el resumen, el entreno recién terminado volvía a estar en curso y se podía guardar dos veces (RN-3.08).
- Reintentar un guardado cuya respuesta se había perdido duplicaba el entreno (RN-3.14).
- El entreno a medias de una cuenta aparecía en otra del mismo navegador (RN-3.13).
- Abrir la app en varias pestañas a la vez, o un corte de red al renovar la sesión, obligaba a volver a entrar (RN-1.11, RN-1.12).
- El asistente inicial se quedaba parado sin decir por qué si un dato no era válido, por ejemplo la altura en metros (RN-1.14).
- Una contraseña de más de 72 letras (o 36 con tildes) daba un error al registrarse (RN-1.02).
- Un cambio con un campo de tipo erróneo guardaba los anteriores aunque respondiera con un error (RN-6.15).
- Con la app en inglés, el mapa muscular solo marcaba bíceps y tríceps; ahora reconoce todos los músculos en los dos idiomas.

## [1.0.0-beta.1] - 2026-11-17

Primera versión pública, en fase beta.

### Añadido

- Entrenos guiados por rutina y entrenos libres, con series, RPE, tipos de serie, temporizador de descanso con aviso, cronómetro y calculadora de discos. El entreno en curso sobrevive a recargas.
- Rutinas, carpetas, plantillas (Full Body, Push Pull Legs, Upper Lower, 5×5) y doble progresión con sugerencia de peso.
- Catálogo de 876 ejercicios de free-exercise-db con nombres en español, fotos, instrucciones traducidas automáticamente, ejercicios propios y una nota por ejercicio.
- Progreso: récords personales, 1RM estimado, volumen semanal, rachas, medidas corporales y mapa muscular sobre una figura anatómica.
- Cuentas de usuario con JWT y token de refresco rotatorio; cada usuario solo ve sus datos.
- Copia de seguridad en JSON (restaurar o fusionar), entrenos en CSV y resumen en PDF. Todo en español e inglés.
- PWA instalable, con la interfaz y las tipografías incluidas (sin Google Fonts).
- Especificación de requisitos (ERS 2.2) con trazabilidad a los tests, guía para Android y todos los diagramas en imagen (`docs/es/DIAGRAMAS.md`).

### Corregido antes de publicar

- Corregir una sesión pasada recalcula los récords de esa sesión y de las siguientes, y lo guarda todo de una vez (RN-4.15).
- "Borrar caché y recargar", en la pantalla de error, ya no borra el entreno en curso; si el error vuelve, se puede descartar aparte (RN-6.14).
- Las instrucciones traducidas tratan siempre de tú (RN-5.13).
- El asistente inicial ya no se salta el paso que enseña el IMC.
- Sin avisos de seguridad en las dependencias (`npm audit`: 0).

### Limitaciones conocidas

- Es una beta: haz una copia de seguridad en JSON (Configuración → Tus datos) antes de actualizar a otra versión.
- Pensada para uso en local o en una red de confianza; para exponerla a internet, sírvela por HTTPS y activa `APP_COOKIES_SECURE=true`.
- La base de datos H2 admite un solo proceso: no arranques dos servidores con la misma carpeta de datos.

[Sin publicar]: https://github.com/Antberhol/MyHomeGym/compare/v1.0.0-beta.1...HEAD
[1.0.0-beta.1]: https://github.com/Antberhol/MyHomeGym/releases/tag/v1.0.0-beta.1
