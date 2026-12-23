# 1. Cuenta, sesión y perfil

[← Índice de requisitos](../REQUISITOS_FUNCIONALES_Y_ACEPTACION.md)

## Requisitos funcionales

| Id | Requisito | Prioridad |
| --- | --- | --- |
| FR-1.01 | El usuario puede crear una cuenta con nombre de usuario y contraseña en el backend propio. | Must |
| FR-1.02 | El usuario puede iniciar sesión y recibe un token de acceso JWT. | Must |
| FR-1.03 | La sesión se mantiene entre recargas y cierres del navegador durante 30 días sin volver a pedir la contraseña. | Must |
| FR-1.04 | El usuario puede cerrar sesión desde el menú de cuenta. | Must |
| FR-1.05 | La primera vez que entra, el usuario pasa por un asistente que pide nombre (opcional), peso y altura, y puede añadir cintura, pecho y pierna. | Must |
| FR-1.06 | El asistente calcula y muestra el IMC y su categoría antes de terminar. | Should |
| FR-1.07 | El usuario puede editar su nombre, peso y altura en Perfil; el IMC se recalcula. | Must |
| FR-1.08 | El usuario puede registrar mediciones con fecha: peso y, opcionalmente, cintura, pecho, hombros, bíceps, pierna y gemelo. | Must |
| FR-1.09 | El usuario puede borrar una medición. | Should |
| FR-1.10 | El usuario puede cambiar su contraseña desde Configuración. | Must |
| FR-1.11 | El usuario puede borrar su cuenta, con todos sus datos, desde Configuración. | Must |
| FR-1.12 | El usuario puede cerrar la sesión en los demás dispositivos desde Configuración, sin cambiar la contraseña. | Should |
| FR-1.13 | Quien tiene acceso al ordenador del servidor puede dar una contraseña nueva a una cuenta que ha olvidado la suya. La pantalla de acceso explica cómo. | Must |

## Reglas de negocio

| Id | Regla |
| --- | --- |
| RN-1.01 | Nombre de usuario: de 3 a 40 caracteres, solo letras, números, punto, guion y guion bajo. Único en el sistema. |
| RN-1.02 | Contraseña: de 8 a 128 caracteres, y cuentan todos, también con tildes o eñes. Se guarda solo su hash (BCrypt; las que no caben en 72 bytes se resumen antes, [ADR-0003](../adr/0003-contrasenas-de-mas-de-72-bytes.md)). |
| RN-1.03 | Tras 5 intentos fallidos seguidos, el inicio de sesión de esa cuenta se bloquea 15 minutos. |
| RN-1.04 | El error de acceso es el mismo tanto si el usuario no existe como si la contraseña es incorrecta, y tarda lo mismo. |
| RN-1.05 | El token de acceso caduca a los 15 minutos y solo se guarda en memoria, nunca en `localStorage`. |
| RN-1.06 | El token de refresco viaja en una cookie HttpOnly, caduca a los 30 días y se sustituye por uno nuevo en cada uso. |
| RN-1.07 | Si se presenta un token de refresco ya usado, se revocan todas las sesiones activas de ese usuario. |
| RN-1.08 | El propietario de cualquier dato se toma siempre del JWT, nunca del cuerpo de la petición. Un dato ajeno se comporta como inexistente. |
| RN-1.09 | IMC = peso (kg) / altura (m)². Categorías: bajo peso (< 18,5), normal (< 25), sobrepeso (< 30) y obesidad (≥ 30). |
| RN-1.10 | Los perímetros de una medición son opcionales; el peso es obligatorio. |
| RN-1.11 | La sesión solo se da por caducada cuando el servidor rechaza el token de refresco. Si no responde o falla, la sesión se conserva, la acción que se intentaba avisa del fallo y se puede repetir. Si pasa al abrir la app, la pantalla de acceso explica que el servidor no responde. |
| RN-1.12 | Las pestañas de un mismo navegador renuevan la sesión por turnos, para que ninguna envíe un token que otra ya ha usado. Solo donde el navegador lo permite: HTTPS o el propio equipo ([ADR-0002](../adr/0002-renovacion-de-la-sesion.md)). |
| RN-1.13 | Los tokens de refresco caducados se borran al iniciar o renovar una sesión. Los revocados se conservan hasta que caducan: hacen falta para RN-1.07. |
| RN-1.14 | El asistente inicial comprueba los datos de cada paso antes de pasar al siguiente: nombre de 60 caracteres como mucho, peso de 1 a 500 kg, altura de 80 a 250 cm y perímetros de 1 a 500 cm o vacíos. |
| RN-1.15 | Cambiar la contraseña, cerrar las demás sesiones y borrar la cuenta piden la contraseña actual aunque la sesión esté abierta. Equivocarse cuenta como un intento fallido (RN-1.03), no cierra la sesión y no cambia nada. |
| RN-1.16 | La contraseña nueva cumple RN-1.02 y se escribe dos veces. Al cambiarla se cierran al momento las demás sesiones de la cuenta, sin esperar a que caduque su token, y la de este dispositivo sigue abierta ([ADR-0006](../adr/0006-cerrar-sesiones-al-momento.md)). |
| RN-1.17 | Borrar la cuenta elimina el usuario, todos sus datos y todas sus sesiones, en una sola transacción y sin vuelta atrás, y también su entreno en curso de este navegador. El nombre queda libre. Las copias automáticas del servidor (RN-6.21) la conservan hasta que se renuevan, y el formulario lo avisa. |
| RN-1.18 | Cerrar las demás sesiones las cierra al momento, como RN-1.16, y no cambia nada más: ni la contraseña ni la sesión de este dispositivo. |
| RN-1.19 | Una contraseña olvidada solo se restablece con la orden `--reset-password=usuario` del servidor, nunca por la red. Pone una contraseña al azar de 16 letras y números, la enseña una sola vez y cierra todas las sesiones de esa cuenta. No toca sus datos ni las demás cuentas ([ADR-0007](../adr/0007-restablecer-la-contrasena.md)). |
| RN-1.20 | Esa orden no cambia nada, dice por qué y termina con el código de salida 1 si la app está en marcha, si en esa carpeta no hay datos (y no crea una base de datos vacía) o si la cuenta no existe. En el último caso enseña las que hay. |

## Pruebas de aceptación

### AC-1.1: Registro con datos válidos e inválidos
- **Dado** que no existe el usuario `antonio`.
- **Cuando** se registra con `antonio` y una contraseña de 8 caracteres o más.
- **Entonces** la cuenta se crea y entra en la app.
- **Y** si alguien intenta registrar otra vez `antonio`, o usa una contraseña de 7 caracteres, el registro se rechaza con un mensaje claro.
- *Automatizado:* `ApiIntegrationTest.registerRejectsDuplicatesAndWeakPasswords`.

### AC-1.2: Bloqueo por intentos fallidos
- **Dado** un usuario registrado.
- **Cuando** falla la contraseña 5 veces seguidas.
- **Entonces** el sexto intento, aunque la contraseña sea correcta, se rechaza durante 15 minutos.
- *Automatizado:* `ApiIntegrationTest.loginFailsWithWrongPasswordAndLocksAfterRepeatedFailures`.

### AC-1.3: Sesión persistente y rotación del refresco
- **Dado** un usuario con sesión iniciada.
- **Cuando** recarga la página o vuelve antes de 30 días.
- **Entonces** sigue dentro sin escribir la contraseña.
- **Y** cada renovación entrega un token de refresco nuevo; si se reutiliza el anterior, se cierran todas sus sesiones.
- *Automatizado:* `ApiIntegrationTest.refreshTokenRotatesAndReuseRevokesSession` y `api.test.js › renueva la sesión ante un 401 y repite la petición con el token nuevo`.

### AC-1.4: Sesión caducada
- **Dado** que el token de refresco ya no es válido.
- **Cuando** la app hace una petición y recibe 401.
- **Entonces** avisa de que la sesión ha caducado y vuelve a la pantalla de acceso.
- *Automatizado:* `api.test.js › avisa de sesión caducada si no se puede renovar`.

### AC-1.5: Endpoints protegidos
- **Cuando** se llama a cualquier endpoint de datos sin token.
- **Entonces** la respuesta es 401. El catálogo y `/api/health` son públicos.
- *Automatizado:* `ApiIntegrationTest.protectedEndpointsRequireToken`.

### AC-1.6: Aislamiento entre usuarios
- **Dado** que la usuaria A ha creado una rutina.
- **Cuando** el usuario B la pide, la modifica o la borra por su id, o intenta crear otra con ese mismo id.
- **Entonces** el backend responde como si no existiera y la rutina de A no cambia.
- *Automatizado:* `ApiIntegrationTest.usersCannotSeeOrOverwriteEachOthersData`.

### AC-1.7: Asistente inicial
- **Dado** un usuario recién registrado.
- **Cuando** introduce 78 kg y 178 cm y avanza.
- **Entonces** ve un IMC de 24,6 ("normal") y, al pulsar Empezar, llega a Inicio con el perfil guardado.
- **Y** el perfil no se guarda hasta que pulsa Empezar en el último paso: pulsar Siguiente nunca lo envía antes de enseñar el IMC.
- *La fórmula está automatizada en* `calculations.test.js › calculateImc` *y* `classifyImc`*. El recorrido completo, verificado con prueba de navegador (17/11/2026).*

### AC-1.8: Mediciones
- **Dado** un usuario en Perfil.
- **Cuando** añade una medición solo con el peso, y otra con peso y cintura.
- **Entonces** ambas se guardan con su fecha y aparecen en Progreso → Cuerpo.
- **Y** si añade una medición sin peso, la app lo marca como error y no la guarda.
- *Manual.*

### AC-1.9: Cerrar sesión
- **Cuando** el usuario pulsa Cerrar sesión en el menú de cuenta.
- **Entonces** vuelve a la pantalla de acceso, y recargar la página no recupera la sesión.
- *Manual.*

### AC-1.10: Datos no válidos en el asistente
- **Dado** un usuario recién registrado en el primer paso del asistente.
- **Cuando** escribe 1.75 como altura y pulsa Siguiente.
- **Entonces** sigue en ese paso y ve que la altura va en centímetros, en el idioma de la app.
- **Y** al corregirla puede continuar, y pulsar Empezar dos veces crea un solo perfil.
- *Automatizado:* `onboarding-and-dialogs.test.jsx` (bloque "asistente inicial", 2 casos).

### AC-1.11: Corte de red al renovar la sesión
- **Dado** un usuario con la sesión abierta y el token de acceso caducado.
- **Cuando** hace algo justo cuando se corta la red o el servidor falla.
- **Entonces** ve el aviso del fallo y sigue dentro.
- **Y** si abre la app con el servidor apagado, la pantalla de acceso lo explica.
- *Automatizado:* `session.test.js › si se corta la red al renovar, la sesión no se da por caducada`, `si el servidor falla al renovar…` y `al abrir la app con el servidor apagado…`.

### AC-1.12: Varias pestañas a la vez
- **Dado** un usuario con la sesión abierta.
- **Cuando** abre la app en tres pestañas al mismo tiempo.
- **Entonces** entra en las tres y ninguna cierra la sesión de las demás.
- *Automatizado en parte:* `session.test.js › solo una pestaña renueva a la vez`. Verificado además con prueba de navegador (22/12/2026, 6 repeticiones).

### AC-1.13: Contraseña larga
- **Cuando** alguien se registra con una contraseña de 128 caracteres con eñes.
- **Entonces** puede entrar con ella, y no con otra que solo cambie la última letra.
- **Y** las contraseñas guardadas por versiones anteriores siguen valiendo.
- *Automatizado:* `AccountSecurityTest.passwordsOfUpTo128CharactersWorkAndEveryCharacterCounts` y `passwordsSavedByEarlierVersionsStillWork`.

### AC-1.14: Cambiar la contraseña
- **Dado** un usuario con la sesión abierta en el móvil y en el portátil.
- **Cuando** cambia la contraseña en el móvil.
- **Entonces** sigue dentro en el móvil, y el portátil queda fuera en su siguiente petición.
- **Y** que el portátil intente renovar su sesión no cierra la del móvil.
- **Y** solo se puede entrar con la contraseña nueva.
- *Automatizado:* `AccountManagementApiTest.changingThePasswordClosesEveryOtherSessionAtOnceAndKeepsThisOne` y `account.test.jsx › cambia la contraseña y sigue con el token nuevo`. Verificado además con dos navegadores (22/12/2026).

### AC-1.15: Contraseña actual equivocada
- **Cuando** el usuario se equivoca con su contraseña actual al cambiarla o al borrar la cuenta.
- **Entonces** ve "La contraseña no es correcta.", sigue dentro y no cambia nada.
- **Y** al quinto fallo seguido la cuenta se bloquea 15 minutos también para estas acciones.
- *Automatizado:* `AccountManagementApiTest.aWrongCurrentPasswordChangesNothingAndCountsAsAFailedAttempt` y `account.test.jsx › con la contraseña actual mal…`.

### AC-1.16: Borrar la cuenta
- **Dado** un usuario con datos de todos los tipos, y otra cuenta en el mismo servidor.
- **Cuando** borra su cuenta con su contraseña.
- **Entonces** vuelve a la pantalla de acceso con un aviso, no queda ningún dato suyo y ningún otro dispositivo puede seguir usándola.
- **Y** los datos de la otra cuenta no cambian.
- **Y** quien se registre después con ese nombre empieza de cero.
- *Automatizado:* `AccountManagementApiTest.deletingTheAccountRemovesEveryTraceAndNothingFromOthers` y `account.test.jsx › borra la cuenta…`. Verificado además con dos navegadores (22/12/2026).

### AC-1.17: Cerrar sesión en los demás dispositivos
- **Dado** un usuario con la sesión abierta en el móvil y en el portátil.
- **Cuando** pulsa "Cerrar sesión en los demás dispositivos" en el móvil y escribe su contraseña.
- **Entonces** sigue dentro en el móvil, y el portátil queda fuera en su siguiente petición.
- **Y** su contraseña sigue siendo la misma.
- **Y** con una contraseña equivocada no se cierra ninguna sesión.
- *Automatizado:* `AccountManagementApiTest.signingOutTheOtherDevicesKeepsThisOneAndThePassword` y `signingOutTheOtherDevicesNeedsThePasswordAndASession`, y `account.test.jsx › cierra la sesión en los demás dispositivos…`. Verificado además con dos navegadores (22/12/2026).

### AC-1.18: Contraseña olvidada
- **Dado** un usuario que ha olvidado su contraseña y tiene una sesión abierta en otro dispositivo.
- **Cuando** alguien para la app y ejecuta `java -jar myhomegym.jar --reset-password=usuario` en su carpeta.
- **Entonces** la consola enseña una contraseña nueva, con la que puede entrar y encontrar todos sus datos.
- **Y** la contraseña antigua ya no vale, la sesión del otro dispositivo se ha cerrado y las demás cuentas siguen igual.
- **Y** con la app en marcha, en otra carpeta o con un nombre que no existe, la orden explica qué pasa y no cambia nada.
- *Automatizado:* `PasswordResetCommandTest` (3 casos) y `account.test.jsx › la pantalla de acceso explica qué hacer si se olvida la contraseña`. Verificado además con el `.jar` y dos navegadores (22/12/2026).
