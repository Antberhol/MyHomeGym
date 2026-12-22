# ADR-0003: passwords over 72 bytes are hashed before BCrypt

**English** · [Español](../../es/adr/0003-contrasenas-de-mas-de-72-bytes.md)

**Status:** accepted
**Date:** 22 December 2026
**Decided by:** Antonio M. Bernaza Holgado

## Context

Rule RN-1.02 allows passwords of 8 to 128 characters. BCrypt only processes 72 bytes, and for a few versions now Spring Security has thrown an error when given more. Signing up with a 73-letter password returned a 500 error. With accented letters or "ñ", which take two bytes, 37 were enough.

It mostly affects people who use a password manager or long phrases, which are the ones doing it right.

## Decision

`LongPasswordEncoder` wraps BCrypt. If the password fits in 72 bytes, it goes through unchanged. If not, it's hashed first with SHA-256 and BCrypt gets that hash in Base64 (44 characters). BCrypt keeps its cost of 12.

The hash includes a prefix specific to the app. Without it, it would be the plain SHA-256 of the password, which could appear in a leaked list from another service.

## Options

### A: hash only the long ones (chosen)

| Aspect | Assessment |
| --- | --- |
| Complexity | Low: one class |
| Existing accounts | Unchanged: they all have 72 bytes or fewer, because longer ones failed |
| Security | All 128 characters count |

### B: limit passwords to 72 bytes

| Aspect | Assessment |
| --- | --- |
| Complexity | Very low |
| Existing accounts | Unchanged |
| Security | Fine, but it needs an odd explanation: "72 letters, or fewer if they have accents" |

### C: switch to Argon2id

| Aspect | Assessment |
| --- | --- |
| Complexity | Medium: a new dependency (Bouncy Castle) and two formats side by side |
| Existing accounts | Converted when signing in |
| Security | The best against graphics cards |

## Why

Option A meets the rule that was already written, adds no dependencies and touches no account. Argon2id would be a real improvement if the app were offered to many people over the internet, which isn't the case today.

## Consequences

- Any password of up to 128 characters works, and every character counts.
- The database doesn't tell one kind of hash from the other: the format is BCrypt's. If the algorithm ever changes, the SHA-256 step has to stay for old accounts.

## Tasks

- [x] `LongPasswordEncoder` and tests (`AccountSecurityTest`), including hashes from earlier versions.
