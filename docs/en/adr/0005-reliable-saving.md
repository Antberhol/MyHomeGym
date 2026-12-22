# ADR-0005: retrying doesn't duplicate, a partial change is all or nothing, and backups are restored in blocks

**English** · [Español](../../es/adr/0005-guardado-fiable.md)

**Status:** accepted
**Date:** 22 December 2026
**Decided by:** Antonio M. Bernaza Holgado

## Context

The specification says a workout must be saved only once even if you retry (RNF-2.03), and that operations are all or nothing (RNF-2.01). Three cases didn't meet that, or met it very slowly:

- **Lost response.** If the server saved the workout but the response didn't arrive, the app said it had failed. Pressing Finish again created another id, and the workout was there twice, with its volume and records.
- **`PATCH` with a wrong type.** The server answered with a 500 error, but it had already saved the fields before the wrong one. `@Transactional` only rolls back on unchecked exceptions, and Jackson's is checked.
- **Restoring a large backup.** Each record ran a query to see if it existed, and each query made Hibernate recheck everything pending. The time grew with the square: 23 seconds for 10,500 records, about two or three years of workouts.

## Decision

- **The workout id is set on the first attempt** and kept when retrying and when reloading the page. If the server answers `DUPLICATE_ID`, the previous attempt did arrive: the app fetches what was saved and shows the summary with that data.
- **An error reading the changes of a `PATCH` becomes an `ApiException`**, which does roll back the transaction, and returns 400 `BAD_JSON`.
- **Restoring asks for ids in blocks of 1,000** and inserts with `persist` in batches of 50.

## Options to avoid duplicates

### A: the id the client already creates (chosen)

| Aspect | Assessment |
| --- | --- |
| Complexity | Low: the server already rejected repeated ids |
| API changes | None |
| Coverage | Retries and reloads in the same browser |

### B: an `Idempotency-Key` header

| Aspect | Assessment |
| --- | --- |
| Complexity | Medium: a new table with the keys and their expiry |
| API changes | Yes |
| Coverage | Any operation |

### C: detect duplicates by date and content

Rejected: two similar workouts on the same day are legitimate (SUP-05).

## Why

The client's id already works as an idempotency key. Option B would be right for a public API with many clients; here it would only add a table to maintain.

If you change a set between the lost attempt and the next one, what was saved first wins. The summary shows it and you can correct the set from Home. The alternative, overwriting, could wipe out a workout that was saved correctly.

## Consequences

- Pressing Finish several times is safe.
- Restoring those 10,500 records takes 1.7 seconds.
- The other forms (routines, measurements) create an id on each submission and don't have this protection. There, a duplicate is visible and takes one tap to delete.
- A new endpoint that throws checked exceptions inside a transaction has to convert them, as `OwnedCrudController.apply` does.

## Tasks

- [x] Changes and tests: `finish-workout.test.js`, `ErrorHandlingApiTest` and `BackupMergeTest`, which fails if there is ever one query per record again.
