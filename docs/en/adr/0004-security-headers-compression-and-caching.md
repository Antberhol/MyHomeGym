# ADR-0004: the server itself adds the security policy, compression and caching

**English** · [Español](../../es/adr/0004-cabeceras-compresion-y-cache.md)

**Status:** accepted
**Date:** 22 December 2026
**Decided by:** Antonio M. Bernaza Holgado

## Context

On many websites, a proxy such as nginx adds compression, caching and security headers. MyHomeGym runs with a single `java -jar` and has nothing in front of it, so nobody was adding them:

- The catalog traveled uncompressed: 849 KB.
- Every file was marked `no-store`. Over HTTP there is no service worker ([ADR-0001](0001-plain-http-on-the-local-network.md)), so a phone downloaded the whole app every time.
- There was no `Content-Security-Policy`. [SECURITY.md](../../../SECURITY.md) promises that the app connects to only two places, but nothing made the browser enforce it.

## Decision

Spring Boot takes care of everything:

- **Compression** with gzip (`server.compression.enabled`).
- **Caching** for one year for `/assets/**`. Vite puts a fingerprint of the content in each name, so a new file has a new name. `index.html` and `sw.js` are always requested.
- **`Content-Security-Policy`** in `SecurityConfig`: scripts only from the app itself, and images and connections only to it and to the domain of the catalog photos, read from `app.catalog.image-base-url`. Also `Referrer-Policy: no-referrer` and a `Permissions-Policy` that closes camera, microphone, location and payments.

## Options

### A: in the server itself (chosen)

| Aspect | Assessment |
| --- | --- |
| Complexity | Low: configuration and one class |
| Deployment | Still a single process (RNF-7.02) |
| Maintenance | It lives in the repository and has tests |

### B: document a reverse proxy

| Aspect | Assessment |
| --- | --- |
| Complexity | Low in the code, high for whoever installs it |
| Deployment | Two processes |
| Maintenance | Everyone would have their own setup |

### C: put the policy in a `<meta>` tag in `index.html`

Rejected: it doesn't support `frame-ancestors`, doesn't protect API responses and can't read the photo domain from the configuration.

## Why

Option A is the only one that benefits everyone without asking them for anything. Anyone who puts a proxy in front can still do so.

`style-src` keeps `'unsafe-inline'`: the animations, the charts and the share image need it. Removing it would mean replacing those libraries. The remaining risk is low, because a style can't run code, and scripts are locked down.

## Consequences

- The catalog takes 50 KB on the wire, 17 times less, and the app's files are downloaded once per version.
- A new library that uses `eval`, loads something from another domain or writes a `<script>` into the page will fail. That's the point, but it has to be tested in a browser: Vitest doesn't apply the policy. Zod is already set not to use `eval` (`src/lib/zod.js`).
- A custom exercise with a photo from another domain, which can only come from an old backup, will show the icon instead of the photo.
- Compressing responses that contain secrets allows the BREACH attack in theory. It can't be mounted from another website here: the cookie is `SameSite=Strict` and the data requires the `Authorization` header.

## Tasks

- [x] Configuration and `HttpDeliveryTest`, which checks it against the real server.
- [x] A run through every screen, the PDF, the share image and the JSON backup with nothing blocked.
