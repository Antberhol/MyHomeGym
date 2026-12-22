# ADR-0007: a forgotten password is reset from the server's computer

**English** · [Español](../../es/adr/0007-restablecer-la-contrasena.md)

**Status:** accepted
**Date:** 22 December 2026
**Decided by:** Antonio M. Bernaza Holgado

## Context

Anyone who forgot their password lost the account and all their workouts. The usual answer is to send an email, but the app doesn't ask for one and has nothing to send it with: it runs at home, with no cloud ([SECURITY.md](../../../SECURITY.md)).

An installation has one to five people (SUP-03), and one of them has the computer where the server runs. That person can already read the database file.

## Decision

A startup command: `java -jar myhomegym.jar --reset-password=username`. `PasswordResetCommand` sets a random password, writes it to the console and finishes without serving the app.

- **There's no endpoint.** It can't be requested over the network, not even with an open session. The command gives no new power to whoever uses it.
- **The app picks the password**, and it isn't typed in the command, because it would stay in the console's history. It's 16 letters and numbers without the ones that get mixed up (about 79 bits), and it's changed later in Settings.
- **All of the account's sessions are closed**, with the mechanism in [ADR-0006](0006-closing-sessions-at-once.md).
- **The app has to be stopped first.** H2 only lets one process open the file. The command detects it and says so.
- **In the wrong folder it creates nothing.** H2 would create an empty database; the command opens it with `IFEXISTS=TRUE`.

## Options

### A: a startup command in the `.jar` (chosen)

| Aspect | Assessment |
| --- | --- |
| Complexity | Low: one class, no dependencies |
| Security | The same the database file already had |
| Use | The app has to be stopped and one line typed in the console |

### B: an administrator account that resets the others

| Aspect | Assessment |
| --- | --- |
| Complexity | High: roles, permissions and a new screen |
| Security | One stolen account would open all the others |
| Use | Convenient, but useless if the administrator is the one who forgets |

### C: a recovery code when the account is created

| Aspect | Assessment |
| --- | --- |
| Complexity | Medium: generating it, storing it and a new screen |
| Security | One more secret that can be lost or stolen |
| Use | Doesn't help existing accounts or anyone who loses the code |

### D: a link by email

| Aspect | Assessment |
| --- | --- |
| Complexity | High: asking for the email and setting up a mail server |
| Security | Good, but it means storing one more piece of personal data |
| Use | The most familiar |

## Why

Option A is the only one that always works, including for existing accounts and when there's only one person. Its drawback, using the console, weighs little: it's the same one needed to start the app.

## Consequences

- The login screen explains the command under "Forgot your password?".
- Whoever can use the server's computer can get into any account. That was already true; now it's written in `SECURITY.md`.
- The command's messages come out in Spanish or English depending on the system language, because the console doesn't know which one was chosen in the app.
- It isn't needed on Android (EVO-02): there are no accounts.

## Tasks

- [x] Command, help on the login screen and tests (`PasswordResetCommandTest`, `account.test.jsx`).
- [x] Test with the `.jar` and two browsers.
