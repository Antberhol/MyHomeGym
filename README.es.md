# MyHomeGym

[![CI](https://github.com/Antberhol/MyHomeGym/actions/workflows/ci.yml/badge.svg)](https://github.com/Antberhol/MyHomeGym/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/Antberhol/MyHomeGym?include_prereleases&label=release)](https://github.com/Antberhol/MyHomeGym/releases)
[![License: GPL-3.0-or-later](https://img.shields.io/badge/license-GPL--3.0--or--later-blue)](LICENSE)
[![Java 21](https://img.shields.io/badge/Java-21-ED8B00?logo=openjdk&logoColor=white)](https://adoptium.net/)
[![Spring Boot 3.5](https://img.shields.io/badge/Spring%20Boot-3.5-6DB33F?logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Vite 7](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![PWA](https://img.shields.io/badge/PWA-installable-5A0FC8?logo=pwa&logoColor=white)](https://web.dev/explore/progressive-web-apps)

[English](README.md) · **Español**

Aplicación de software libre (GPL-3.0) para registrar entrenamientos de fuerza en tu gimnasio en casa. Funciona entera en tu equipo: un backend Spring Boot con su propia base de datos y una interfaz web React pensada para el móvil.

- Entrenamientos guiados por rutina o libres, con series, RPE, temporizador de descanso y calculadora de discos. Las planchas, los isométricos y el cardio se apuntan por tiempo, con su cronómetro.
- Rutinas, carpetas y plantillas (Full Body, Push Pull Legs, Upper Lower, 5×5).
- Catálogo de 876 ejercicios de [free-exercise-db](https://github.com/yuhonas/free-exercise-db) con nombres traducidos a mano y fotos de cada ejercicio.
- Récords personales, 1RM estimado, volumen semanal, medidas corporales y mapa muscular.
- Cuentas de usuario con JWT. Copia automática diaria, copia de seguridad en JSON, entrenos en CSV y resumen en PDF.
- Importa tu historial de Hevy o Strong.
- En español e inglés. Instalable como app (PWA). Sin telemetría: solo se conecta fuera para las fotos del catálogo y para traducir sus instrucciones (desactivable). Detalles en [SECURITY.es.md](SECURITY.es.md).

## Versión actual

**1.0.0-beta.1** (beta). La forma más rápida de probarla es descargar el `.jar` de la página de *Releases* y ejecutarlo con `java -jar` (solo necesitas Java 21). Antes de actualizar de una beta a otra, exporta una copia de seguridad en JSON. Los cambios de cada versión están en [CHANGELOG.md](CHANGELOG.md).

## Requisitos (para compilarla)

- Java 21 (JDK)
- Node.js 22 y npm

No hace falta instalar Maven: el proyecto incluye `mvnw`.

## Puesta en marcha

### Opción A: todo en un único servidor (uso diario)

```bash
cd frontend
npm ci
npm run build:backend      # compila la interfaz y la copia dentro del backend

cd ../backend
./mvnw spring-boot:run     # en Windows: mvnw.cmd spring-boot:run
```

Abre <http://localhost:8080>, crea tu cuenta y listo. Los datos se guardan en `backend/data/`.

### Opción B: desarrollo con recarga en caliente

```bash
# Terminal 1
cd backend && ./mvnw spring-boot:run

# Terminal 2
cd frontend && npm ci && npm run dev
```

Abre <http://localhost:5173>. Vite reenvía `/api` al backend, así que no hay que tocar CORS.

## Configuración

Todo se configura en `backend/src/main/resources/application.yml` o con variables de entorno:

| Variable | Valor por defecto | Para qué |
| --- | --- | --- |
| `MYHOMEGYM_DATA_DIR` | `./data` | Carpeta de la base de datos H2 y de la clave JWT |
| `MYHOMEGYM_BACKUP_DIR` | `backups` dentro de la carpeta de datos | Carpeta de las copias automáticas. En otro disco protege también de que se rompa este |
| `APP_BACKUP_KEEP` | `7` | Cuántas copias automáticas se conservan, una por día. `0` las desactiva |
| `MYHOMEGYM_JWT_SECRET` | vacío | Clave HMAC en Base64 (32 bytes o más). Si está vacía se genera una al arrancar y se guarda en la carpeta de datos |
| `APP_TRANSLATION_PROVIDER` | `mymemory` | `mymemory`, `libretranslate` o `none` |
| `APP_TRANSLATION_EMAIL` | vacío | Correo de contacto para MyMemory: amplía su cuota diaria gratuita |
| `APP_TRANSLATION_URL` | `http://localhost:5000` | URL de tu instancia de LibreTranslate |
| `APP_COOKIES_SECURE` | `false` | Ponlo a `true` si sirves la app por HTTPS |
| `SERVER_PORT` | `8080` | Puerto del servidor |

### Traducción de ejercicios

- **Nombres**: traducidos a mano, en el campo `nameEs` de cada ejercicio. El catálogo está en `backend/src/main/resources/catalog/exercises/`: un fichero por músculo principal (`chest.json`, `quadriceps.json`...) y un ejercicio por línea. Si ves un nombre mejorable, abre un pull request.
- **Instrucciones**: se traducen automáticamente la primera vez que alguien abre la ficha y se guardan en la base de datos. Si el traductor no responde, la ficha muestra los pasos en inglés y lo indica.
- Para no depender de un servicio externo, ejecuta [LibreTranslate](https://github.com/LibreTranslate/LibreTranslate) en local y usa `APP_TRANSLATION_PROVIDER=libretranslate`.

## Comandos útiles

| Dónde | Comando | Qué hace |
| --- | --- | --- |
| `backend/` | `./mvnw verify` | Compila y pasa los tests |
| `backend/` | `./mvnw package` | Genera `target/myhomegym-backend-<versión>.jar` (ejecutable con `java -jar`) |
| `frontend/` | `npm run dev` | Servidor de desarrollo |
| `frontend/` | `npm run lint` | ESLint |
| `frontend/` | `npm test` | Tests con Vitest |
| `frontend/` | `npm run check:i18n` | Comprueba que español e inglés tienen las mismas claves |
| `frontend/` | `npm run build` | Build de producción en `frontend/dist` |

## Estructura

```
backend/    API REST Spring Boot (Java 21): auth JWT, dominio, catálogo, traducción
frontend/   Interfaz React + Vite en JavaScript (PWA)
docs/       Documentación: docs/es (español, con los requisitos) y docs/en (inglés)
```

## Documentación

La documentación en español está en `docs/es/` y la inglesa en `docs/en/`; el índice de las dos es [docs/README.md](docs/README.md).

- [docs/es/FUNCIONALIDAD.md](docs/es/FUNCIONALIDAD.md): qué hace la app, pantalla por pantalla, y con qué reglas.
- [docs/es/REQUISITOS_FUNCIONALES_Y_ACEPTACION.md](docs/es/REQUISITOS_FUNCIONALES_Y_ACEPTACION.md): especificación de requisitos (ERS): objetivos, casos de uso, requisitos de información, funcionales y no funcionales, reglas de negocio, pruebas de aceptación y trazabilidad a los tests. La misma ERS en un solo documento de Word: [docs/es/MyHomeGym-ERS.docx](docs/es/MyHomeGym-ERS.docx).
- [docs/es/ARCHITECTURE.md](docs/es/ARCHITECTURE.md): cómo está construida.
- [docs/es/adr/README.md](docs/es/adr/README.md): por qué se hizo así (decisiones de arquitectura).
- [docs/es/DIAGRAMAS.md](docs/es/DIAGRAMAS.md): todos los diagramas (casos de uso, datos, arquitectura) en imagen.
- [docs/es/ANDROID.md](docs/es/ANDROID.md): guía para llevarla a Android.
- [docs/es/RELEASE.md](docs/es/RELEASE.md): cómo publicar una versión.
- [CHANGELOG.md](CHANGELOG.md): historial de versiones.
- [AGENTS.es.md](AGENTS.es.md): reglas para programar el proyecto con asistentes de IA.
- [SECURITY.es.md](SECURITY.es.md): datos, conexiones y cómo avisar de un fallo de seguridad.

## Seguridad

- Contraseñas con BCrypt; bloqueo de 15 minutos tras 5 intentos fallidos.
- JWT de acceso de 15 minutos guardado solo en memoria; token de refresco rotatorio en cookie `HttpOnly` y `SameSite=Strict`.
- Cada usuario solo puede leer y modificar sus propios datos (comprobado en los tests de integración).
- No hay secretos en el repositorio. La base de datos y la clave JWT están en `.gitignore`.

Qué datos guarda la app, qué conexiones hace y cómo avisar de un problema de seguridad sin publicarlo: [SECURITY.es.md](SECURITY.es.md).

## Contribuir

Lee [CONTRIBUTING.es.md](CONTRIBUTING.es.md). Si programas con un asistente de IA, [AGENTS.es.md](AGENTS.es.md) es obligatorio para él y para ti. Todo pull request pasa por la CI (`.github/workflows/ci.yml`), que compila y prueba backend y frontend.

## Licencia

MyHomeGym es software libre bajo la **GNU General Public License v3.0 o posterior** (`GPL-3.0-or-later`). Copyright © 2026 Antonio M. Bernaza Holgado.

En la práctica:

- Puedes usarla, estudiarla, modificarla y compartirla, también con cambios.
- Si distribuyes la app o una versión modificada, tienes que mantener los avisos de autoría y publicar tu código bajo la misma licencia. No se puede convertir en un producto cerrado.
- Se ofrece sin garantía.
- El nombre "MyHomeGym" y su icono identifican al proyecto original: una versión modificada debe usar otro nombre y otro icono.

El texto completo está en [LICENSE](LICENSE). Los créditos de terceros, en [NOTICE](NOTICE):

- Datos de ejercicios e imágenes: [free-exercise-db](https://github.com/yuhonas/free-exercise-db), dominio público (The Unlicense).
- Figura anatómica: js-rich-body-highlighter, licencia MIT.
- Tipografías Barlow y Big Shoulders Display: SIL Open Font License 1.1.
- Traducciones automáticas: [MyMemory](https://mymemory.translated.net/) o tu instancia de LibreTranslate.
