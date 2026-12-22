# ADR-0006: changing the password or deleting the account closes sessions at once

**English** · [Español](../../es/adr/0006-cerrar-sesiones-al-momento.md)

**Status:** accepted
**Date:** 22 December 2026
**Decided by:** Antonio M. Bernaza Holgado

## Context

Until now you couldn't change your password or delete your account. Adding it means deciding what happens to the sessions open on other devices.

The app uses two tokens. The refresh token is in the database and can be cancelled. The access token (JWT) can't: the server only checked its signature and expiry, so it was valid for up to 15 minutes no matter what. That means:

- Someone changing their password because they suspect an intruder would give them 15 more minutes inside.
- After deleting an account, another device could keep saving data that no longer belongs to anyone.

## Decision

Each account has a session version number (`UserAccount.sessionVersion`), and each JWT carries the one in force when it was issued (`sv`). `SessionVersionValidator` compares them on every request. Changing the password raises the number, and deleting the account removes it: in both cases, earlier JWTs stop working instantly.

Also:

- **Both actions ask for the current password**, and getting it wrong counts towards the 5-attempt lockout. An unlocked phone isn't enough to take over the account.
- **Refresh tokens are deleted, not revoked.** Using a revoked one is treated as theft and closes every session (RN-1.07): the first old device to try a refresh would close the new session too.
- **Whoever changes the password stays signed in**, with a freshly issued session.

## Options

### A: a session version checked on every request (chosen)

| Aspect | Assessment |
| --- | --- |
| Complexity | Low: one field and one class |
| Effect | Immediate, even after restarting the server |
| Cost | One read by primary key on every request. A whole request with a session takes under 2 ms |

### B: wait for the JWT to expire

| Aspect | Assessment |
| --- | --- |
| Complexity | None |
| Effect | Up to 15 minutes later |
| Cost | None |

### C: a list of cancelled JWTs in memory

| Aspect | Assessment |
| --- | --- |
| Complexity | Medium: storing, checking and cleaning up the list |
| Effect | Immediate, but forgotten when the server restarts |
| Cost | Memory |

## Why

The point of a JWT is not having to query the database, and option A gives that up. It hardly matters here: the database is in the same process and one to five people use it (SUP-03). In return, "you've been signed out on your other devices" is true the moment you read it.

## Consequences

- Sessions opened with an earlier version still work after updating: a JWT without a number counts as version 0, and so does an account that doesn't have one yet.
- Signing out on the other devices without changing the password uses this same mechanism (FR-1.12).
- The app doesn't ask for an email, so a forgotten password is reset in another way: [ADR-0007](0007-resetting-the-password.md).
- A new kind of data must also be deleted with the account. `AccountManagementApiTest` fails if that's forgotten.

## Tasks

- [x] Endpoints, forms and tests (`AccountManagementApiTest`, `account.test.jsx`).
- [x] Test with two browsers at once and updating from 1.0.0-beta.1.
- [x] Decide whether whoever runs the server should be able to reset an account's password: yes ([ADR-0007](0007-resetting-the-password.md)).
