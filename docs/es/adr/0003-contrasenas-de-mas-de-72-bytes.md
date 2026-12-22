# ADR-0003: las contraseñas de más de 72 bytes se resumen antes de BCrypt

[English](../../en/adr/0003-passwords-over-72-bytes.md) · **Español**

**Estado:** aceptado
**Fecha:** 22 de diciembre de 2026
**Decide:** Antonio M. Bernaza Holgado

## Contexto

La regla RN-1.02 admite contraseñas de 8 a 128 caracteres. BCrypt solo procesa 72 bytes, y desde hace unas versiones Spring Security lanza un error si se le pasa más. Registrarse con una contraseña de 73 letras devolvía un error 500. Con tildes o eñes, que ocupan dos bytes, bastaban 37.

Afecta sobre todo a quien usa un gestor de contraseñas o frases largas, que es justo quien mejor lo hace.

## Decisión

`LongPasswordEncoder` envuelve a BCrypt. Si la contraseña cabe en 72 bytes, pasa tal cual. Si no, se resume antes con SHA-256 y a BCrypt le llega ese resumen en Base64 (44 caracteres). BCrypt sigue con coste 12.

El resumen lleva un prefijo propio de la app. Sin él sería el SHA-256 corriente de la contraseña, que podría aparecer en una lista filtrada de otro servicio.

## Opciones

### A: resumir solo las largas (elegida)

| Aspecto | Valoración |
| --- | --- |
| Complejidad | Baja: una clase |
| Cuentas existentes | No cambian: todas tienen 72 bytes o menos, porque las largas daban error |
| Seguridad | Cuentan los 128 caracteres |

### B: limitar la contraseña a 72 bytes

| Aspecto | Valoración |
| --- | --- |
| Complejidad | Muy baja |
| Cuentas existentes | No cambian |
| Seguridad | Correcta, pero obliga a explicar un límite raro: "72 letras, o menos si llevan tildes" |

### C: cambiar a Argon2id

| Aspecto | Valoración |
| --- | --- |
| Complejidad | Media: dependencia nueva (Bouncy Castle) y dos formatos conviviendo |
| Cuentas existentes | Se convierten al entrar |
| Seguridad | La mejor frente a tarjetas gráficas |

## Por qué

La opción A cumple la regla que ya estaba escrita, no añade dependencias y no toca ninguna cuenta. Argon2id sería una mejora de verdad si la app se ofreciera a mucha gente por internet, que hoy no es el caso.

## Consecuencias

- Se puede usar cualquier contraseña de hasta 128 caracteres, y cuentan todos.
- La base de datos no distingue unos hashes de otros: el formato es el de BCrypt. Si algún día se cambia de algoritmo, el paso previo de SHA-256 tiene que seguir ahí para las cuentas antiguas.

## Tareas

- [x] `LongPasswordEncoder` y tests (`AccountSecurityTest`), también con hashes de versiones anteriores.
