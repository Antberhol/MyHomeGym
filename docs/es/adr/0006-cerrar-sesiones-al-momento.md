# ADR-0006: cambiar la contraseña o borrar la cuenta cierra las sesiones al momento

[English](../../en/adr/0006-closing-sessions-at-once.md) · **Español**

**Estado:** aceptado
**Fecha:** 22 de diciembre de 2026
**Decide:** Antonio M. Bernaza Holgado

## Contexto

Hasta ahora no se podía cambiar la contraseña ni borrar la cuenta. Al añadirlo hay que decidir qué pasa con las sesiones abiertas en otros dispositivos.

La app usa dos tokens. El de refresco está en la base de datos y se puede anular. El de acceso (JWT) no: el servidor solo comprobaba la firma y la caducidad, así que valía hasta 15 minutos pasara lo que pasara. Eso significa que:

- Quien cambia la contraseña porque sospecha de alguien le dejaría 15 minutos más dentro.
- Tras borrar una cuenta, otro dispositivo podría seguir guardando datos que ya no son de nadie.

## Decisión

Cada cuenta tiene un número de versión de sesión (`UserAccount.sessionVersion`), y cada JWT lleva el que había al emitirlo (`sv`). `SessionVersionValidator` los compara en cada petición. Cambiar la contraseña sube el número, y borrar la cuenta lo elimina: en los dos casos, los JWT anteriores dejan de valer al instante.

Además:

- **Las dos acciones piden la contraseña actual**, y equivocarse cuenta para el bloqueo de 5 intentos. Un móvil desbloqueado no basta para quedarse con la cuenta.
- **Los tokens de refresco se borran, no se revocan.** Usar uno revocado se toma por un robo y cierra todas las sesiones (RN-1.07): el primer dispositivo antiguo que intentara renovar cerraría también la sesión nueva.
- **Quien cambia la contraseña sigue dentro**, con una sesión recién emitida.

## Opciones

### A: versión de sesión comprobada en cada petición (elegida)

| Aspecto | Valoración |
| --- | --- |
| Complejidad | Baja: un campo y una clase |
| Efecto | Inmediato, también después de reiniciar el servidor |
| Coste | Una lectura por clave primaria en cada petición. Una petición con sesión completa tarda menos de 2 ms |

### B: esperar a que caduque el JWT

| Aspecto | Valoración |
| --- | --- |
| Complejidad | Ninguna |
| Efecto | Hasta 15 minutos después |
| Coste | Ninguno |

### C: lista de JWT anulados en memoria

| Aspecto | Valoración |
| --- | --- |
| Complejidad | Media: guardar, consultar y limpiar la lista |
| Efecto | Inmediato, pero se olvida al reiniciar el servidor |
| Coste | Memoria |

## Por qué

La gracia de un JWT es no consultar la base de datos, y con la opción A se pierde. Aquí apenas importa: la base de datos está en el mismo proceso y la usan de una a cinco personas (SUP-03). A cambio, "se ha cerrado la sesión en los demás dispositivos" es verdad en el momento en que se lee.

## Consecuencias

- Las sesiones abiertas con una versión anterior siguen valiendo tras actualizar: un JWT sin número cuenta como versión 0, igual que una cuenta que aún no lo tiene.
- Cerrar la sesión en los demás dispositivos sin cambiar la contraseña usa este mismo mecanismo (FR-1.12).
- La app no pide correo, así que una contraseña olvidada se restablece de otra manera: [ADR-0007](0007-restablecer-la-contrasena.md).
- Un tipo de dato nuevo tiene que borrarse también con la cuenta. `AccountManagementApiTest` falla si se olvida.

## Tareas

- [x] Endpoints, formularios y tests (`AccountManagementApiTest`, `account.test.jsx`).
- [x] Prueba con dos navegadores a la vez y actualizando desde la 1.0.0-beta.1.
- [x] Decidir si quien administra el servidor debe poder restablecer la contraseña de una cuenta: sí ([ADR-0007](0007-restablecer-la-contrasena.md)).
