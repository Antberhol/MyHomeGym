> **Note:** The Spanish version is the reference. If the English and Spanish versions ever differ, the Spanish version wins.
> Source: `docs/es/requisitos/01-cuenta-y-perfil.md`

# 1. Account, session and profile

[← SRS Index](../../es/REQUISITOS_FUNCIONALES_Y_ACEPTACION.md)

## Functional requirements

| Id | Requirement | Priority |
| --- | --- | --- |
| FR-1.01 | The user can create an account with a username and password on the app's own backend. | Must |
| FR-1.02 | The user can log in and receives a JWT access token. | Must |
| FR-1.03 | The session persists across page reloads and browser restarts for 30 days without asking for the password again. | Must |
| FR-1.04 | The user can sign out from the account menu. | Must |
| FR-1.05 | The first time they enter, the user goes through a wizard that asks for name (optional), weight and height, and can add waist, chest and leg. | Must |
| FR-1.06 | The wizard calculates and shows the BMI and its category before finishing. | Should |
| FR-1.07 | The user can edit their name, weight and height in Profile; the BMI is recalculated. | Must |
| FR-1.08 | The user can record dated measurements: weight and, optionally, waist, chest, shoulders, biceps, leg and calf. | Must |
| FR-1.09 | The user can delete a measurement. | Should |
| FR-1.10 | The user can change their password from Settings. | Must |
| FR-1.11 | The user can delete their account, with all their data, from Settings. | Must |
| FR-1.12 | The user can sign out on their other devices from Settings, without changing the password. | Should |
| FR-1.13 | Whoever has access to the server's computer can give a new password to an account that has forgotten its own. The login screen explains how. | Must |

## Business rules

| Id | Rule |
| --- | --- |
| RN-1.01 | Username: 3 to 40 characters, only letters, numbers, dot, hyphen and underscore. Unique in the system. |
| RN-1.02 | Password: 8 to 128 characters, and all of them count, including accented letters. Only its hash is stored (BCrypt; those that don't fit in 72 bytes are hashed first, [ADR-0003](../adr/0003-passwords-over-72-bytes.md)). |
| RN-1.03 | After 5 consecutive failed attempts, login for that account is blocked for 15 minutes. |
| RN-1.04 | The login error is the same whether the user does not exist or the password is incorrect, and it takes the same time. |
| RN-1.05 | The access token expires after 15 minutes and is only kept in memory, never in `localStorage`. |
| RN-1.06 | The refresh token travels in an HttpOnly cookie, expires after 30 days and is replaced by a new one on each use. |
| RN-1.07 | If an already used refresh token is presented, all active sessions of that user are revoked. |
| RN-1.08 | The owner of any data is always taken from the JWT, never from the request body. Someone else's data behaves as non-existent. |
| RN-1.09 | BMI = weight (kg) / height (m)². Categories: underweight (< 18.5), normal (< 25), overweight (< 30) and obesity (≥ 30). |
| RN-1.10 | The circumferences of a measurement are optional; weight is mandatory. |
| RN-1.11 | The session counts as expired only when the server rejects the refresh token. If it doesn't answer or fails, the session is kept, the action being attempted reports the failure and can be repeated. If it happens when opening the app, the login screen explains that the server isn't responding. |
| RN-1.12 | Tabs of the same browser take turns to refresh the session, so none of them sends a token another one has already used. Only where the browser allows it: HTTPS or the computer itself ([ADR-0002](../adr/0002-session-refresh.md)). |
| RN-1.13 | Expired refresh tokens are deleted when a session starts or is refreshed. Revoked ones are kept until they expire: RN-1.07 needs them. |
| RN-1.14 | The initial wizard checks the data of each step before moving to the next one: name of at most 60 characters, weight from 1 to 500 kg, height from 80 to 250 cm, and circumferences from 1 to 500 cm or empty. |
| RN-1.15 | Changing the password, closing the other sessions and deleting the account ask for the current password even if the session is open. Getting it wrong counts as a failed attempt (RN-1.03), doesn't close the session and changes nothing. |
| RN-1.16 | The new password follows RN-1.02 and is typed twice. Changing it closes the account's other sessions at once, without waiting for their token to expire, and this device's session stays open ([ADR-0006](../adr/0006-closing-sessions-at-once.md)). |
| RN-1.17 | Deleting the account removes the user, all their data and all their sessions, in a single transaction and with no way back, and also their workout in progress in this browser. The username becomes available. The server's automatic backups (RN-6.21) keep it until newer ones replace them, and the form says so. |
| RN-1.18 | Closing the other sessions closes them at once, as in RN-1.16, and changes nothing else: neither the password nor this device's session. |
| RN-1.19 | A forgotten password can only be reset with the server's `--reset-password=username` command, never over the network. It sets a random password of 16 letters and numbers, shows it only once and closes all of that account's sessions. It doesn't touch its data or the other accounts ([ADR-0007](../adr/0007-resetting-the-password.md)). |
| RN-1.20 | That command changes nothing, says why and finishes with exit code 1 if the app is running, if there's no data in that folder (and it doesn't create an empty database) or if the account doesn't exist. In the last case it lists the existing ones. |

## Acceptance tests

### AC-1.1: Registration with valid and invalid data
- **Given** that user `antonio` does not exist.
- **When** they register with `antonio` and a password of 8 characters or more.
- **Then** the account is created and they enter the app.
- **And** if someone tries to register `antonio` again, or uses a 7-character password, registration is rejected with a clear message.
- *Automated:* `ApiIntegrationTest.registerRejectsDuplicatesAndWeakPasswords`.

### AC-1.2: Lockout after failed attempts
- **Given** a registered user.
- **When** they enter the wrong password 5 times in a row.
- **Then** the sixth attempt, even if the password is correct, is rejected for 15 minutes.
- *Automated:* `ApiIntegrationTest.loginFailsWithWrongPasswordAndLocksAfterRepeatedFailures`.

### AC-1.3: Persistent session and refresh rotation
- **Given** a logged-in user.
- **When** they reload the page or return within 30 days.
- **Then** they stay logged in without typing the password.
- **And** each renewal delivers a new refresh token; if the previous one is reused, all their sessions are closed.
- *Automated:* `ApiIntegrationTest.refreshTokenRotatesAndReuseRevokesSession` and `api.test.js › renueva la sesión ante un 401 y repite la petición con el token nuevo`.

### AC-1.4: Expired session
- **Given** that the refresh token is no longer valid.
- **When** the app makes a request and receives 401.
- **Then** it warns that the session has expired and returns to the login screen.
- *Automated:* `api.test.js › avisa de sesión caducada si no se puede renovar`.

### AC-1.5: Protected endpoints
- **When** any data endpoint is called without a token.
- **Then** the response is 401. The catalogue and `/api/health` are public.
- *Automated:* `ApiIntegrationTest.protectedEndpointsRequireToken`.

### AC-1.6: Isolation between users
- **Given** that user A has created a routine.
- **When** user B requests, modifies or deletes it by its id, or tries to create another with that same id.
- **Then** the backend responds as if it did not exist and A's routine does not change.
- *Automated:* `ApiIntegrationTest.usersCannotSeeOrOverwriteEachOthersData`.

### AC-1.7: Initial wizard
- **Given** a newly registered user.
- **When** they enter 78 kg and 178 cm and continue.
- **Then** they see a BMI of 24.6 ("normal") and, when they press Start, they reach Home with the profile saved.
- **And** the profile is not saved until they press Start on the last step: pressing Next never sends it before showing the BMI.
- *The formula is automated in* `calculations.test.js › calculateImc` *and* `classifyImc`*. The full flow was verified with a browser test (17/11/2026).*

### AC-1.8: Measurements
- **Given** a user in Profile.
- **When** they add a measurement with only weight, and another with weight and waist.
- **Then** both are saved with their date and appear in Progress → Body.
- **And** if they add a measurement without weight, the app marks it as an error and does not save it.
- *Manual.*

### AC-1.9: Sign out
- **When** the user presses Sign out in the account menu.
- **Then** they return to the login screen, and reloading the page does not recover the session.
- *Manual.*

### AC-1.10: Invalid data in the wizard
- **Given** a newly registered user on the first step of the wizard.
- **When** they enter 1.75 as their height and press Next.
- **Then** they stay on that step and see that the height goes in centimeters, in the app's language.
- **And** once corrected they can continue, and pressing Start twice creates a single profile.
- *Automated:* `onboarding-and-dialogs.test.jsx` (block "asistente inicial", 2 cases).

### AC-1.11: Network cut while refreshing the session
- **Given** a logged-in user whose access token has expired.
- **When** they do something just as the network is cut or the server fails.
- **Then** they see the failure message and stay logged in.
- **And** if they open the app with the server off, the login screen explains it.
- *Automated:* `session.test.js › si se corta la red al renovar, la sesión no se da por caducada`, `si el servidor falla al renovar…` and `al abrir la app con el servidor apagado…`.

### AC-1.12: Several tabs at once
- **Given** a logged-in user.
- **When** they open the app in three tabs at the same time.
- **Then** they are logged in in all three, and none closes the session of the others.
- *Partly automated:* `session.test.js › solo una pestaña renueva a la vez`. Also verified with a browser test (22/12/2026, 6 repetitions).

### AC-1.13: Long password
- **When** someone registers with a 128-character password with "ñ" in it.
- **Then** they can log in with it, and not with another one that only changes the last letter.
- **And** passwords saved by earlier versions still work.
- *Automated:* `AccountSecurityTest.passwordsOfUpTo128CharactersWorkAndEveryCharacterCounts` and `passwordsSavedByEarlierVersionsStillWork`.

### AC-1.14: Changing the password
- **Given** a user logged in on their phone and their laptop.
- **When** they change the password on the phone.
- **Then** they stay logged in on the phone, and the laptop is out on its next request.
- **And** the laptop trying to refresh its session doesn't close the phone's.
- **And** only the new password works to log in.
- *Automated:* `AccountManagementApiTest.changingThePasswordClosesEveryOtherSessionAtOnceAndKeepsThisOne` and `account.test.jsx › cambia la contraseña y sigue con el token nuevo`. Also verified with two browsers (22/12/2026).

### AC-1.15: Wrong current password
- **When** the user gets their current password wrong when changing it or deleting the account.
- **Then** they see "That password isn't correct.", stay logged in and nothing changes.
- **And** after the fifth failure in a row the account is locked for 15 minutes for these actions too.
- *Automated:* `AccountManagementApiTest.aWrongCurrentPasswordChangesNothingAndCountsAsAFailedAttempt` and `account.test.jsx › con la contraseña actual mal…`.

### AC-1.16: Deleting the account
- **Given** a user with every kind of data, and another account on the same server.
- **When** they delete their account with their password.
- **Then** they return to the login screen with a notice, none of their data is left and no other device can keep using the account.
- **And** the other account's data doesn't change.
- **And** anyone who registers later with that username starts from scratch.
- *Automated:* `AccountManagementApiTest.deletingTheAccountRemovesEveryTraceAndNothingFromOthers` and `account.test.jsx › borra la cuenta…`. Also verified with two browsers (22/12/2026).

### AC-1.17: Signing out on the other devices
- **Given** a user logged in on their phone and their laptop.
- **When** they press "Sign out on other devices" on the phone and type their password.
- **Then** they stay logged in on the phone, and the laptop is out on its next request.
- **And** their password is still the same.
- **And** with a wrong password no session is closed.
- *Automated:* `AccountManagementApiTest.signingOutTheOtherDevicesKeepsThisOneAndThePassword` and `signingOutTheOtherDevicesNeedsThePasswordAndASession`, and `account.test.jsx › cierra la sesión en los demás dispositivos…`. Also verified with two browsers (22/12/2026).

### AC-1.18: Forgotten password
- **Given** a user who has forgotten their password and has a session open on another device.
- **When** someone stops the app and runs `java -jar myhomegym.jar --reset-password=username` in its folder.
- **Then** the console shows a new password, with which they can log in and find all their data.
- **And** the old password no longer works, the other device's session has been closed and the other accounts stay the same.
- **And** with the app running, in another folder or with a name that doesn't exist, the command explains what's wrong and changes nothing.
- *Automated:* `PasswordResetCommandTest` (3 cases) and `account.test.jsx › la pantalla de acceso explica qué hacer si se olvida la contraseña`. Also verified with the `.jar` and two browsers (22/12/2026).
