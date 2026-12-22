# ADR-0007: una contraseña olvidada se restablece desde el ordenador del servidor

[English](../../en/adr/0007-resetting-the-password.md) · **Español**

**Estado:** aceptado
**Fecha:** 22 de diciembre de 2026
**Decide:** Antonio M. Bernaza Holgado

## Contexto

Quien olvidaba su contraseña perdía la cuenta y todos sus entrenos. Lo habitual es enviar un correo, pero la app no pide ninguno ni tiene con qué enviarlo: funciona en casa, sin nube ([SECURITY.es.md](../../../SECURITY.es.md)).

En una instalación hay de una a cinco personas (SUP-03) y alguien tiene el ordenador donde corre el servidor. Esa persona ya puede leer el fichero de la base de datos.

## Decisión

Una orden de arranque: `java -jar myhomegym.jar --reset-password=usuario`. `PasswordResetCommand` pone una contraseña al azar, la escribe en la consola y termina sin servir la app.

- **No hay ningún endpoint.** Por la red no se puede pedir, ni siquiera con la sesión abierta. La orden no da ningún poder nuevo a quien la usa.
- **La contraseña la elige la app** y no se escribe en la orden, porque quedaría en el historial de la consola. Son 16 letras y números sin los que se confunden (unos 79 bits), y se cambia después en Configuración.
- **Se cierran todas las sesiones** de la cuenta, con el mecanismo de [ADR-0006](0006-cerrar-sesiones-al-momento.md).
- **Hay que parar la app antes.** H2 solo deja abrir el fichero a un proceso. La orden lo detecta y lo dice.
- **En una carpeta equivocada no crea nada.** H2 crearía una base de datos vacía; la orden la abre con `IFEXISTS=TRUE`.

## Opciones

### A: orden de arranque del `.jar` (elegida)

| Aspecto | Valoración |
| --- | --- |
| Complejidad | Baja: una clase, sin dependencias |
| Seguridad | La misma que ya tenía el fichero de la base de datos |
| Uso | Hay que parar la app y escribir una línea en la consola |

### B: cuenta de administrador que restablece las demás

| Aspecto | Valoración |
| --- | --- |
| Complejidad | Alta: roles, permisos y una pantalla nueva |
| Seguridad | Una cuenta robada abriría todas las demás |
| Uso | Cómodo, pero no sirve si quien la olvida es el administrador |

### C: código de recuperación al crear la cuenta

| Aspecto | Valoración |
| --- | --- |
| Complejidad | Media: generarlo, guardarlo y una pantalla nueva |
| Seguridad | Otro secreto que se puede perder o robar |
| Uso | No ayuda a las cuentas que ya existen ni a quien pierde el código |

### D: enlace por correo

| Aspecto | Valoración |
| --- | --- |
| Complejidad | Alta: pedir el correo y configurar un servidor de envío |
| Seguridad | Buena, pero obliga a guardar un dato personal más |
| Uso | El más conocido |

## Por qué

La opción A es la única que funciona siempre, también con las cuentas que ya existen y cuando solo hay una persona. Su pega, usar la consola, pesa poco: es la misma que hace falta para arrancar la app.

## Consecuencias

- La pantalla de acceso explica la orden en "¿Has olvidado la contraseña?".
- Quien puede usar el ordenador del servidor puede entrar en cualquier cuenta. Ya era así; ahora está escrito en `SECURITY.es.md`.
- Los mensajes de la orden salen en español o en inglés según el idioma del sistema, porque la consola no sabe qué idioma se ha elegido en la app.
- En Android (EVO-02) no hace falta: no hay cuentas.

## Tareas

- [x] Orden, ayuda en la pantalla de acceso y tests (`PasswordResetCommandTest`, `account.test.jsx`).
- [x] Prueba con el `.jar` y dos navegadores.
