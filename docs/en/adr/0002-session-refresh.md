# ADR-0002: tabs take turns to refresh the session, and a network cut doesn't close it

**English** · [Español](../../es/adr/0002-renovacion-de-la-sesion.md)

**Status:** accepted
**Date:** 22 December 2026
**Decided by:** Antonio M. Bernaza Holgado

## Context

The refresh token works only once. If a used one arrives, the server assumes it was stolen and closes all of that account's sessions (RN-1.07). It's a good rule, but the app was triggering it by itself in two cases:

- **Several tabs.** They share the cookie. When three opened at once, two could send the same token, and the second one closed the session in all of them. It happened in 2 out of 6 attempts in the test.
- **Network cuts.** If the refresh failed because of the network or a server error, the app said "your session has expired" and went back to the sign-in screen, even though the session was still valid.

`AGENTS.md` forbids weakening authentication, and reuse detection is part of it.

## Decision

The fix is in the client; the server doesn't change:

- `refreshSession()` asks for a lock shared between tabs (`navigator.locks`). They refresh one at a time, and each one sends the cookie left by the previous one.
- The session counts as expired only if the server says so. With no response, or with a 5xx error, the action fails with its message and the session is kept.
- A refresh waits 30 seconds at most, so a stuck tab doesn't block the others.

## Options

### A: turns in the browser (chosen)

| Aspect | Assessment |
| --- | --- |
| Complexity | Low |
| Security | Same as before |
| Coverage | Several tabs over HTTPS or on `localhost` |

### B: a grace period on the server

Accept a token that was used a few seconds ago. Services such as Auth0 and Okta do this.

| Aspect | Assessment |
| --- | --- |
| Complexity | Medium: it has to store when the token was used and which one replaced it |
| Security | Slightly lower: a stolen token would work during that period |
| Coverage | Every case, including HTTP and lost responses |

### C: remove reuse detection

Rejected: it's the only defense if someone copies the cookie.

## Why

Option A covers what has been seen to fail without touching security. Option B covers more, but it changes rule RN-1.07, and that is for the author to decide once it's clear whether the problem still shows up.

## Consequences

- Opening the app in several tabs, or restoring the browser, no longer closes the session: 0 out of 6 in the same test.
- Over HTTP from another device there is no `navigator.locks` ([ADR-0001](0001-plain-http-on-the-local-network.md)): there, several tabs at once can still close the session.
- If the response to a refresh is lost on the way, the next one still counts as reuse and you'll have to sign in again. The workout in progress isn't lost.

## Tasks

- [x] The lock, telling errors apart, and tests (`session.test.js`).
- [ ] If anyone reports unexpected sign-outs on a phone, consider option B with a 10-second period.
