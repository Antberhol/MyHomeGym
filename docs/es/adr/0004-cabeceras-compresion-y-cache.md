# ADR-0004: el propio servidor añade política de seguridad, compresión y caché

[English](../../en/adr/0004-security-headers-compression-and-caching.md) · **Español**

**Estado:** aceptado
**Fecha:** 22 de diciembre de 2026
**Decide:** Antonio M. Bernaza Holgado

## Contexto

En muchas webs, la compresión, la caché y las cabeceras de seguridad las pone un proxy como nginx. MyHomeGym se ejecuta con un solo `java -jar` y no tiene ninguno delante, así que nadie las ponía:

- El catálogo viajaba sin comprimir: 849 KB.
- Todos los ficheros llevaban `no-store`. Por HTTP no hay service worker ([ADR-0001](0001-uso-por-http-en-la-red-local.md)), así que el móvil descargaba la app entera cada vez.
- No había `Content-Security-Policy`. [SECURITY.es.md](../../../SECURITY.es.md) promete que la app solo se conecta a dos sitios, pero nada obligaba al navegador a cumplirlo.

## Decisión

Spring Boot se encarga de todo:

- **Compresión** gzip activada (`server.compression.enabled`).
- **Caché** de un año para `/assets/**`. Vite pone una huella del contenido en el nombre, así que un fichero nuevo tiene un nombre nuevo. `index.html` y `sw.js` se piden siempre.
- **`Content-Security-Policy`** en `SecurityConfig`: scripts solo de la propia app, e imágenes y conexiones solo a ella y al dominio de las fotos del catálogo, que se lee de `app.catalog.image-base-url`. Además, `Referrer-Policy: no-referrer` y una `Permissions-Policy` que cierra cámara, micrófono, ubicación y pagos.

## Opciones

### A: en el propio servidor (elegida)

| Aspecto | Valoración |
| --- | --- |
| Complejidad | Baja: configuración y una clase |
| Despliegue | Sigue siendo un solo proceso (RNF-7.02) |
| Mantenimiento | Queda en el repositorio y tiene tests |

### B: documentar un proxy inverso

| Aspecto | Valoración |
| --- | --- |
| Complejidad | Baja en el código, alta para quien la instala |
| Despliegue | Dos procesos |
| Mantenimiento | Cada uno tendría su configuración |

### C: poner la política en una etiqueta `<meta>` de `index.html`

Descartada: no admite `frame-ancestors`, no protege las respuestas de la API y no puede leer el dominio de las fotos de la configuración.

## Por qué

La opción A es la única que beneficia a todos sin pedirles nada. Quien ponga un proxy delante puede seguir haciéndolo.

`style-src` conserva `'unsafe-inline'`: lo necesitan las animaciones, las gráficas y la imagen para compartir. Quitarlo exigiría cambiar esas librerías. El riesgo que queda es bajo, porque un estilo no puede ejecutar código, y los scripts sí están cerrados.

## Consecuencias

- El catálogo ocupa 50 KB al viajar, 17 veces menos, y los ficheros de la app se descargan una vez por versión.
- Una librería nueva que use `eval`, cargue algo de otro dominio o escriba un `<script>` en la página fallará. Es lo que se busca, pero hay que probarlo en el navegador: los tests de Vitest no aplican la política. Zod ya está ajustado para no usar `eval` (`src/lib/zod.js`).
- Un ejercicio propio con una foto de otro dominio, que solo puede venir de una copia antigua, mostrará el icono en lugar de la foto.
- Comprimir respuestas con secretos permite en teoría el ataque BREACH. Aquí no se puede montar desde otra web: la cookie es `SameSite=Strict` y los datos exigen la cabecera `Authorization`.

## Tareas

- [x] Configuración y `HttpDeliveryTest`, que lo comprueba contra el servidor de verdad.
- [x] Recorrido por todas las pantallas, el PDF, la imagen para compartir y la copia JSON sin ningún bloqueo.
