# Decisiones de arquitectura (ADR)

[English](../../en/adr/README.md) · **Español**

Cada fichero explica una decisión importante: qué problema había, qué opciones se miraron, cuál se eligió y qué se paga por ella. Sirven para no volver a discutir lo mismo y para saber cuándo toca cambiar de idea.

| ADR | Decisión | Estado |
| --- | --- | --- |
| [0001](0001-uso-por-http-en-la-red-local.md) | La app funciona entera por HTTP desde otro dispositivo de la red | Aceptado |
| [0002](0002-renovacion-de-la-sesion.md) | Las pestañas renuevan la sesión por turnos, y un corte de red no la cierra | Aceptado |
| [0003](0003-contrasenas-de-mas-de-72-bytes.md) | Las contraseñas de más de 72 bytes se resumen antes de BCrypt | Aceptado |
| [0004](0004-cabeceras-compresion-y-cache.md) | El propio servidor añade política de seguridad, compresión y caché | Aceptado |
| [0005](0005-guardado-fiable.md) | Reintentar no duplica, un cambio parcial es todo o nada y las copias se restauran por bloques | Aceptado |
| [0006](0006-cerrar-sesiones-al-momento.md) | Cambiar la contraseña o borrar la cuenta cierra las sesiones al momento | Aceptado |
| [0007](0007-restablecer-la-contrasena.md) | Una contraseña olvidada se restablece desde el ordenador del servidor | Aceptado |
| [0008](0008-importar-de-otras-apps.md) | Al importar de otra app, los ejercicios se relacionan por igualdad, nunca por parecido | Aceptado |
| [0009](0009-copias-automaticas.md) | Una copia automática al día, en SQL y no del fichero, que se restaura desde el servidor | Aceptado |
| [0010](0010-series-por-tiempo.md) | La medida (repeticiones o tiempo) la decide el ejercicio, y el tiempo tiene su propio campo | Aceptado |

"Aceptado" significa que está en `main`. Las decisiones anteriores a estos ADR están resumidas en [ARCHITECTURE.md](../ARCHITECTURE.md#5-decisiones-y-compromisos).

## Cuándo escribir uno

Cuando haya más de una opción razonable y cambiar de idea después cueste: datos guardados, seguridad, API, dependencias o forma de desplegar. Un arreglo con una sola solución sensata no lo necesita: basta con el commit y su test.

## Cómo

1. Copia la estructura de cualquiera de los que hay, con el número siguiente. Los números no se reutilizan.
2. Escríbelo en los dos idiomas: `docs/es/adr/` y `docs/en/adr/`.
3. Añádelo a las dos tablas.
4. Un ADR aceptado no se reescribe. Si la decisión cambia, se escribe otro y el antiguo pasa a *Sustituido por ADR-NNNN*.
