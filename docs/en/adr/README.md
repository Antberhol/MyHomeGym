# Architecture decision records (ADR)

**English** · [Español](../../es/adr/README.md)

Each file explains one important decision: what the problem was, which options were considered, which one was chosen and what it costs. They save repeating old discussions and tell you when it's time to change your mind.

| ADR | Decision | Status |
| --- | --- | --- |
| [0001](0001-plain-http-on-the-local-network.md) | The whole app works over HTTP from another device on the network | Accepted |
| [0002](0002-session-refresh.md) | Tabs take turns to refresh the session, and a network cut doesn't close it | Accepted |
| [0003](0003-passwords-over-72-bytes.md) | Passwords over 72 bytes are hashed before BCrypt | Accepted |
| [0004](0004-security-headers-compression-and-caching.md) | The server itself adds the security policy, compression and caching | Accepted |
| [0005](0005-reliable-saving.md) | Retrying doesn't duplicate, a partial change is all or nothing, and backups are restored in blocks | Accepted |
| [0006](0006-closing-sessions-at-once.md) | Changing the password or deleting the account closes sessions at once | Accepted |
| [0007](0007-resetting-the-password.md) | A forgotten password is reset from the server's computer | Accepted |
| [0008](0008-importing-from-other-apps.md) | When importing from another app, exercises are matched by equality, never by similarity | Accepted |
| [0009](0009-automatic-backups.md) | One automatic backup a day, as SQL and not of the file, restored from the server | Accepted |
| [0010](0010-timed-sets.md) | The exercise decides the measure (reps or time), and time has its own field | Accepted |

"Accepted" means it's in `main`. Decisions made before these ADRs are summarized in [ARCHITECTURE.md](../ARCHITECTURE.md#5-decisions-and-trade-offs).

## When to write one

When there is more than one reasonable option and changing your mind later is expensive: stored data, security, the API, dependencies or how the app is deployed. A fix with only one sensible solution doesn't need one: the commit and its test are enough.

## How

1. Copy the structure of any existing one, with the next number. Numbers are never reused.
2. Write it in both languages: `docs/en/adr/` and `docs/es/adr/`.
3. Add it to both tables.
4. An accepted ADR isn't rewritten. If the decision changes, write a new one and mark the old one as *Superseded by ADR-NNNN*.
