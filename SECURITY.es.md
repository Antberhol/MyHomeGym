# Seguridad

[English](SECURITY.md) · **Español**

## Versiones con soporte

MyHomeGym está en beta. Solo se corrigen fallos en la última versión publicada en *Releases*.

## Cómo avisar de un problema de seguridad

No abras una issue pública con los detalles. Usa **Security → Report a vulnerability** en este repositorio (aviso privado de GitHub) e indica qué versión usas, cómo reproducirlo y qué impacto tiene. Recibirás respuesta en cuanto sea posible; es un proyecto mantenido por una sola persona en su tiempo libre.

## Qué datos maneja la app

- **Todo se guarda en tu equipo**, en la carpeta `data/` desde la que arrancas el servidor: la base de datos H2 (cuentas, entrenos, medidas, notas) y la clave con la que se firman las sesiones (`jwt-secret.key`). No hay servidor del proyecto ni cuentas en la nube.
- **Contraseñas**: se guardan solo como hash BCrypt.
- **Conexiones salientes**, y solo estas:
  - El servidor envía a [MyMemory](https://mymemory.translated.net/) el texto en inglés de las instrucciones de un ejercicio del catálogo la primera vez que alguien abre su ficha en español (y el correo de contacto, solo si lo configuras en `APP_TRANSLATION_EMAIL`). Nunca envía datos del usuario. Se desactiva con `APP_TRANSLATION_PROVIDER=none` o se cambia por tu propia instancia de LibreTranslate.
  - El navegador descarga las fotos de los ejercicios de `raw.githubusercontent.com` (repositorio free-exercise-db).
- **El navegador lo hace cumplir:** el servidor envía una `Content-Security-Policy` que solo deja ejecutar scripts de la propia app y conectarse a ella y al dominio de las fotos ([ADR-0004](docs/es/adr/0004-cabeceras-compresion-y-cache.md)).
- **Sin telemetría**, analítica ni anuncios.

## Recomendaciones de uso

- Por defecto sirve HTTP en el puerto 8080, pensado para tu equipo o tu red de casa. HTTP no va cifrado: quien esté en la misma red podría ver lo que envías, también la contraseña, así que no uses la app así en una wifi pública. Para exponerla a internet, ponla detrás de HTTPS (un proxy inverso) y arranca con `APP_COOKIES_SECURE=true`.
- Si crees que alguien conoce tu contraseña, cámbiala en Configuración: las demás sesiones se cierran al momento.
- Quien puede usar el ordenador del servidor puede leer la base de datos y cambiar la contraseña de cualquier cuenta (`--reset-password`). Protege ese ordenador con su propia contraseña. Por la red no se puede hacer.
- El servidor guarda una copia al día en `data/backups/`, con los datos de todas las cuentas y los hash de sus contraseñas. Cuídala igual que `data/`, sobre todo si la llevas a otro disco o a la nube. Una cuenta borrada sigue en las copias hasta que se renuevan; para que no quede nada, borra también esos ficheros.
- Restaura solo copias tuyas (`--restore-backup`). Son instrucciones para la base de datos: una manipulada podría ejecutar lo que quisiera en tu ordenador.
- No compartas la carpeta `data/`, y menos `jwt-secret.key`.
- El `.jar` de cada release lo construye GitHub Actions a partir de la etiqueta publicada; comprueba la descarga con su fichero `.sha256`.
