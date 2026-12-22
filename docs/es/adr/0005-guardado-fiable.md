# ADR-0005: reintentar no duplica, un cambio parcial es todo o nada y las copias se restauran por bloques

[English](../../en/adr/0005-reliable-saving.md) · **Español**

**Estado:** aceptado
**Fecha:** 22 de diciembre de 2026
**Decide:** Antonio M. Bernaza Holgado

## Contexto

La especificación pide que un entreno se guarde una sola vez aunque se reintente (RNF-2.03) y que las operaciones sean todo o nada (RNF-2.01). Tres casos no lo cumplían, o lo cumplían muy despacio:

- **Respuesta perdida.** Si el servidor guardaba el entreno pero la respuesta no llegaba, la app decía que había fallado. Al volver a pulsar Terminar creaba otro identificador y el entreno quedaba dos veces, con su volumen y sus récords.
- **`PATCH` con un tipo erróneo.** El servidor respondía con un error 500, pero ya había guardado los campos anteriores al erróneo. `@Transactional` solo deshace los cambios ante excepciones no comprobadas, y la de Jackson es comprobada.
- **Restaurar una copia grande.** Por cada registro se consultaba si existía, y cada consulta hacía que Hibernate revisara todo lo pendiente. El tiempo crecía con el cuadrado: 23 segundos para 10.500 registros, unos dos o tres años de entrenos.

## Decisión

- **El identificador del entreno se fija en el primer intento** y se conserva al reintentar y al recargar la página. Si el servidor contesta `DUPLICATE_ID`, el intento anterior sí llegó: la app recupera lo guardado y enseña el resumen con esos datos.
- **Un error al leer los cambios de un `PATCH` se convierte en `ApiException`**, que sí deshace la transacción, y responde 400 `BAD_JSON`.
- **La restauración pregunta por los identificadores en bloques de 1.000** e inserta con `persist` en lotes de 50.

## Opciones para no duplicar

### A: el identificador que ya crea el cliente (elegida)

| Aspecto | Valoración |
| --- | --- |
| Complejidad | Baja: el servidor ya rechazaba identificadores repetidos |
| Cambios en la API | Ninguno |
| Cobertura | Reintentos y recargas en el mismo navegador |

### B: cabecera `Idempotency-Key`

| Aspecto | Valoración |
| --- | --- |
| Complejidad | Media: tabla nueva con las claves y su caducidad |
| Cambios en la API | Sí |
| Cobertura | Cualquier operación |

### C: detectar duplicados por fecha y contenido

Descartada: dos entrenos parecidos el mismo día son legítimos (SUP-05).

## Por qué

El identificador del cliente ya hace de clave de idempotencia. La opción B sería lo correcto en una API pública con muchos clientes, y aquí solo añadiría una tabla que mantener.

Si entre el intento perdido y el siguiente se cambia una serie, vale lo que se guardó primero. El resumen lo refleja y la serie se puede corregir desde Inicio. La alternativa, sobrescribir, podría borrar un entreno bien guardado.

## Consecuencias

- Pulsar Terminar varias veces es seguro.
- Restaurar esos 10.500 registros tarda 1,7 segundos.
- Los demás formularios (rutinas, mediciones) crean un identificador en cada envío y no tienen esta protección. Ahí un duplicado se ve y se borra con un toque.
- Un endpoint nuevo que lance excepciones comprobadas dentro de una transacción tiene que convertirlas, como hace `OwnedCrudController.apply`.

## Tareas

- [x] Cambios y tests: `finish-workout.test.js`, `ErrorHandlingApiTest` y `BackupMergeTest`, que falla si vuelve a haber una consulta por registro.
