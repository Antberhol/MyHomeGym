# ADR-0009: una copia automática al día, en SQL y no del fichero

[English](../../en/adr/0009-automatic-backups.md) · **Español**

**Estado:** aceptado
**Fecha:** 23 de diciembre de 2026
**Decide:** Antonio M. Bernaza Holgado

## Contexto

Todos los datos de todas las cuentas están en un fichero, `data/myhomegym.mv.db`. La única copia era la que cada persona se acordara de descargar en JSON. Un corte de luz, un borrado por error o un disco roto podían llevarse años de entrenos (RSG-01).

El servidor es un ordenador de casa: se enciende y se apaga cuando toca, y nadie mira su consola.

Tres cosas de H2 que se comprobaron antes de decidir:

- **Una base de datos dañada se puede abrir sin que se queje.** El error solo sale al leer la parte estropeada.
- **Copiar mientras alguien guarda no es seguro por defecto.** En una prueba con escrituras continuas, la copia tenía 87 filas de una tabla sin su pareja en la otra. Con el aislamiento `SNAPSHOT`, ninguna.
- **Copiar es rápido y ocupa poco:** 4.664 series son 65 KB y menos de 0,4 segundos, sin parar las escrituras.

## Decisión

- **Una copia por cada día encendido.** El servidor mira al minuto de arrancar, y luego cada hora, si falta la de hoy. Se conservan 7.
- **En SQL** (`SCRIPT` de H2, comprimido), dentro de una transacción `SNAPSHOT`.
- **Con otro nombre hasta que está completa**, y las antiguas se borran después. Si algo falla, siguen todas y Configuración avisa.
- **Se restaura con una orden**, `--restore-backup=2026-12-23`, como la contraseña olvidada ([ADR-0007](0007-restablecer-la-contrasena.md)). Solo lee la configuración, sin arrancar la app, así que funciona cuando la base de datos no se puede abrir.
- **Restaurar no borra nada.** Reconstruye la copia en un fichero aparte y, solo si sale bien, aparta el actual con otro nombre.
- **La carpeta se puede cambiar** con `MYHOMEGYM_BACKUP_DIR`.

## Opciones

### A: SQL generado por H2 (elegida)

| Aspecto | Valoración |
| --- | --- |
| Base de datos dañada | La copia falla y se nota |
| Cambio de versión de H2 | Se puede leer con otra versión |
| Restaurar | Hay que ejecutar el SQL: medio segundo |

### B: copiar el fichero de la base de datos (`BACKUP TO`)

| Aspecto | Valoración |
| --- | --- |
| Base de datos dañada | Copia también el daño, sin avisar, y acaba sustituyendo a las copias buenas |
| Cambio de versión de H2 | El formato del fichero puede cambiar entre versiones |
| Restaurar | Copiar un fichero |

### C: la copia JSON de cada usuario, hecha por el servidor

| Aspecto | Valoración |
| --- | --- |
| Base de datos dañada | La copia falla y se nota |
| Cambio de versión de H2 | No depende de H2 |
| Restaurar | No incluye las cuentas ni las contraseñas, y habría que restaurar usuario por usuario |

### D: explicar cómo copiar la carpeta `data/`

| Aspecto | Valoración |
| --- | --- |
| Coste | Ninguno |
| Pega | Es lo que había, y nadie lo hace hasta que ya es tarde |

## Por qué

Una copia que nadie comprueba tiene que fallar cuando los datos están mal, no copiar el problema. Eso descarta la B. La C deja fuera lo que más cuesta rehacer, las cuentas.

Una hora fija, como las cuatro de la mañana, no sirve en un ordenador que a esa hora está apagado.

## Consecuencias

- Como mucho se pierde lo que se haya hecho desde la copia de hoy.
- **Una cuenta borrada sigue en las copias** hasta que se renuevan. El formulario de borrar la cuenta lo dice.
- Por defecto, las copias están en el mismo disco que los datos. Si se rompe, solo ayudan las que se hayan llevado a otro sitio.
- Restaurar cambia los datos de todas las cuentas. Quien solo quiera los suyos tiene la copia JSON.
- Restaurar cierra todas las sesiones. Si no, volvería a abrirse la de un móvil perdido que se cerró después de la copia.
- Restaurar ejecuta el SQL de la copia, así que solo hay que usar copias propias (`SECURITY.es.md`).
- Los ficheros `myhomegym-before-restore-*` no se borran solos.

## Tareas

- [x] Copia, orden para restaurar, estado en Configuración y tests.
- [x] Simulacro con el `.jar` y 318 entrenos: borrado accidental y fichero destrozado.
- [x] Restaurar una copia automática de la versión anterior, entre las comprobaciones de `RELEASE.md`.
