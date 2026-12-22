# ADR-0002: las pestañas renuevan la sesión por turnos y un corte de red no la cierra

[English](../../en/adr/0002-session-refresh.md) · **Español**

**Estado:** aceptado
**Fecha:** 22 de diciembre de 2026
**Decide:** Antonio M. Bernaza Holgado

## Contexto

El token de refresco vale para un solo uso. Si llega uno ya usado, el servidor supone un robo y cierra todas las sesiones de esa cuenta (RN-1.07). La regla es buena, pero la app la disparaba sola en dos casos:

- **Varias pestañas.** Comparten la cookie. Al abrir tres a la vez, dos podían enviar el mismo token, y la segunda cerraba la sesión de todas. En la prueba pasó en 2 de 6 intentos.
- **Cortes de red.** Si la renovación fallaba por falta de red o por un error del servidor, la app decía "la sesión ha caducado" y volvía a la pantalla de acceso, aunque la sesión siguiera viva.

`AGENTS.md` prohíbe debilitar la autenticación, y la detección de reutilización es parte de ella.

## Decisión

El arreglo va en el cliente y el servidor no cambia:

- `refreshSession()` pide un bloqueo compartido entre pestañas (`navigator.locks`). Renuevan de una en una, y cada una envía la cookie que dejó la anterior.
- La sesión se da por caducada solo si el servidor responde que lo está. Sin respuesta, o con un error 5xx, la acción falla con su aviso y la sesión se conserva.
- La renovación espera 30 segundos como mucho, para que una pestaña atascada no bloquee a las demás.

## Opciones

### A: turnos en el navegador (elegida)

| Aspecto | Valoración |
| --- | --- |
| Complejidad | Baja |
| Seguridad | Igual que antes |
| Cobertura | Varias pestañas en HTTPS o `localhost` |

### B: margen de gracia en el servidor

Aceptar durante unos segundos un token recién usado. Lo hacen servicios como Auth0 u Okta.

| Aspecto | Valoración |
| --- | --- |
| Complejidad | Media: hay que guardar cuándo se usó y qué token lo sustituyó |
| Seguridad | Algo menor: un token robado valdría durante ese margen |
| Cobertura | Todos los casos, también por HTTP y si se pierde la respuesta |

### C: quitar la detección de reutilización

Descartada: es la única defensa si alguien copia la cookie.

## Por qué

La opción A cubre lo que se ha visto fallar sin tocar la seguridad. La B cubre más, pero cambia la regla RN-1.07, y eso debe decidirlo el autor con el dato de si el problema sigue apareciendo.

## Consecuencias

- Abrir la app en varias pestañas o restaurar el navegador ya no cierra la sesión: 0 de 6 en la misma prueba.
- Entrando por HTTP desde otro dispositivo no hay `navigator.locks` ([ADR-0001](0001-uso-por-http-en-la-red-local.md)): ahí, varias pestañas a la vez aún pueden cerrar la sesión.
- Si la respuesta de una renovación se pierde por el camino, la siguiente todavía cuenta como reutilización y habrá que volver a entrar. El entreno en curso no se pierde.

## Tareas

- [x] Bloqueo, distinción de errores y tests (`session.test.js`).
- [ ] Si alguien informa de cierres de sesión inesperados en el móvil, valorar la opción B con un margen de 10 segundos.
