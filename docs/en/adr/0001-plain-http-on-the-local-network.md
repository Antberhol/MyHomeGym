# ADR-0001: the whole app works over HTTP on the local network

**English** · [Español](../../es/adr/0001-uso-por-http-en-la-red-local.md)

**Status:** accepted
**Date:** 22 December 2026
**Decided by:** Antonio M. Bernaza Holgado

## Context

The README suggests opening `http://<your-computer-ip>:8080` from your phone. Browsers offer some features only in *secure contexts*: HTTPS or `localhost`. At that address there is no `crypto.randomUUID`, `navigator.clipboard`, `navigator.locks`, notifications or service worker.

The app creates its ids in the browser with `crypto.randomUUID()`. As a result, in 1.0.0-beta.1 you couldn't finish the welcome wizard, save a workout, create a routine or add a measurement from a phone. The button did nothing and no message appeared. On `localhost`, where the app is developed and tested, everything worked.

## Decision

HTTP on the local network is a supported way to use the app. The essentials work there too:

- Ids come from `newId()` (`src/lib/id.js`): `crypto.randomUUID()` if it exists; otherwise the same UUID v4 built with `crypto.getRandomValues()`, which is always available and just as random.
- Copying goes through `copyText()` (`src/lib/copyText.js`), which falls back to `document.execCommand('copy')` and says so if it fails.
- An ESLint rule forbids `crypto.randomUUID` outside `id.js`, so the bug can't come back.

## Options

### A: fallbacks for the missing features (chosen)

| Aspect | Assessment |
| --- | --- |
| Complexity | Low: two small files |
| Cost for whoever installs it | None |
| Coverage | Everything except notifications, installing it as an app and offline use |

### B: require HTTPS

| Aspect | Assessment |
| --- | --- |
| Complexity | High: your own certificate, installed on every phone and renewed |
| Cost for whoever installs it | High: it breaks "download and run" |
| Coverage | Complete |

### C: create the ids on the server

| Aspect | Assessment |
| --- | --- |
| Complexity | High: it changes the API, the backups and every screen that creates data |
| Cost for whoever installs it | None |
| Coverage | It only solves the ids. Besides, retrying a save would no longer be safe ([ADR-0005](0005-reliable-saving.md)) |

## Why

HTTPS is the best choice once the app leaves your home, and the documentation still recommends it. Requiring it to log a workout in your garage would drive most people away at the first step. Option A fixes the problem without touching the data or the API.

## Consequences

- Phones work with no setup.
- `document.execCommand` is deprecated. If a browser removes it, copying will show a message and everything else will stay the same.
- Over HTTP, traffic inside your network isn't encrypted, password included. That has been the case from the start and is described in [SECURITY.md](../../../SECURITY.md).
- Any new browser feature must also be tested through the IP address, not only on `localhost`.

## Tasks

- [x] `newId()`, `copyText()`, the ESLint rule and tests (`insecure-context.test.js`).
- [x] Full run in a browser through the IP address.
- [ ] Repeat that run on a real phone before the next release.
