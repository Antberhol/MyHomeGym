# ADR-0001: la app funciona entera por HTTP desde la red local

[English](../../en/adr/0001-plain-http-on-the-local-network.md) · **Español**

**Estado:** aceptado
**Fecha:** 22 de diciembre de 2026
**Decide:** Antonio M. Bernaza Holgado

## Contexto

El README propone entrar desde el móvil en `http://<ip-del-ordenador>:8080`. Los navegadores solo ofrecen algunas funciones en *contextos seguros*: HTTPS o `localhost`. Por esa dirección no existen `crypto.randomUUID`, `navigator.clipboard`, `navigator.locks`, las notificaciones ni el service worker.

La app crea los identificadores en el navegador con `crypto.randomUUID()`. Resultado en la 1.0.0-beta.1: desde el móvil no se podía terminar el asistente inicial, guardar un entreno, crear una rutina ni apuntar una medición. El botón no hacía nada y no salía ningún aviso. En `localhost`, donde se desarrolla y se prueba, todo iba bien.

## Decisión

HTTP en la red local es un modo de uso soportado. Lo imprescindible funciona también ahí:

- Los identificadores salen de `newId()` (`src/lib/id.js`): `crypto.randomUUID()` si existe y, si no, el mismo UUID v4 construido con `crypto.getRandomValues()`, que está disponible siempre y es igual de aleatorio.
- Copiar pasa por `copyText()` (`src/lib/copyText.js`), que recurre a `document.execCommand('copy')` y avisa si no lo consigue.
- Una regla de ESLint prohíbe `crypto.randomUUID` fuera de `id.js`, para que el fallo no vuelva.

## Opciones

### A: alternativas para las funciones que faltan (elegida)

| Aspecto | Valoración |
| --- | --- |
| Complejidad | Baja: dos ficheros pequeños |
| Coste para quien la instala | Ninguno |
| Cobertura | Todo menos notificaciones, instalación como app y uso sin conexión |

### B: obligar a usar HTTPS

| Aspecto | Valoración |
| --- | --- |
| Complejidad | Alta: certificado propio, instalarlo en cada móvil y renovarlo |
| Coste para quien la instala | Alto: rompe el "descargar y ejecutar" |
| Cobertura | Completa |

### C: crear los identificadores en el servidor

| Aspecto | Valoración |
| --- | --- |
| Complejidad | Alta: cambia la API, las copias y todas las pantallas que crean datos |
| Coste para quien la instala | Ninguno |
| Cobertura | Solo resuelve los identificadores. Además, reintentar un guardado dejaría de ser seguro ([ADR-0005](0005-guardado-fiable.md)) |

## Por qué

HTTPS es lo mejor cuando la app sale de casa, y la documentación lo sigue recomendando. Exigirlo para apuntar un entreno en el garaje echaría a la mayoría en el primer paso. La opción A arregla el problema sin tocar datos ni API.

## Consecuencias

- El móvil funciona sin configurar nada.
- `document.execCommand` está obsoleto. Si un navegador lo retira, copiar mostrará un aviso y lo demás seguirá igual.
- Por HTTP el tráfico va sin cifrar dentro de tu red, contraseña incluida. Es así desde el principio y está en [SECURITY.es.md](../../../SECURITY.es.md).
- Toda función nueva del navegador debe probarse también entrando por la IP, no solo en `localhost`.

## Tareas

- [x] `newId()`, `copyText()`, regla de ESLint y tests (`insecure-context.test.js`).
- [x] Recorrido completo en un navegador entrando por la IP.
- [ ] Repetir ese recorrido en un móvil de verdad antes de la próxima versión.
