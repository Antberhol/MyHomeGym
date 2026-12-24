# ADR-0008: when importing from another app, exercises are matched by equality, never by similarity

**English** · [Español](../../es/adr/0008-importar-de-otras-apps.md)

**Status:** accepted
**Date:** 23 December 2026
**Decided by:** Antonio M. Bernaza Holgado

## Context

Anyone coming from Hevy or Strong loses their history. Both export a CSV with one row per set, but neither publishes its format, and their exercises aren't named like the catalog's: "Bench Press (Barbell)" is "Barbell Bench Press - Medium Grip" here.

A badly matched exercise does damage without anyone noticing: it mixes the weights of two exercises in the same chart, makes up records and changes the suggested weight. The app's first version already had that problem when it looked for images by similarity.

## Decision

- **A name is matched only if it's the same.** That means one of your own exercises with that name, a catalog one with the same words in another order ("Deadlift (Barbell)" and "Barbell Deadlift"), or a list of equivalents written by hand in `matchExercises.js`. If two catalog exercises fit, neither is chosen.
- **What doesn't match is offered as a new exercise**, with a muscle group that can be changed. The whole matching is shown, and can be corrected, before saving.
- **The file is read in the browser**, and everything reaches the server together in one transaction (`POST /api/data/import-workouts`).
- **An imported workout's id comes from the app, the account and its start time** (`hevy-7-20240328172900`). Importing the file again doesn't repeat it, even if it was renamed in the other app, and two people on the same server don't clash.
- **One row that can't be understood stops the whole import.** That's better than a history with gaps nobody knows about.

## Options for matching exercises

### A: equality and a reviewed list (chosen)

| Aspect | Assessment |
| --- | --- |
| Matches | 120 of 209 common Hevy names, with nothing to review |
| Mistakes | Only those in the list, which can be read and corrected |
| Upkeep | One line for each new equivalent |

### B: text similarity

| Aspect | Assessment |
| --- | --- |
| Matches | More |
| Mistakes | "Bench Press (Band)" and "Bench Press (Barbell)" are closer to each other than to their equivalents |
| Upkeep | None, but each mistake is hard to explain |

### C: always create new exercises

| Aspect | Assessment |
| --- | --- |
| Matches | None: there would be no photos or instructions, and new routines wouldn't see the history |
| Mistakes | None |
| Upkeep | None |

## Why

One exercise too many is visible and gets fixed in the preview. A badly matched one isn't, and undoing it means deleting the workouts. So when in doubt, the app doesn't match.

Even the same name can be misleading: "Air Bike" is a bicycle in Hevy and an ab exercise in the catalog. Those exceptions are in the list too.

## Consequences

- A new equivalent is one line in `EQUIVALENTS`. A test checks that its exercise exists in the catalog.
- If Hevy or Strong change their headers, the import stops recognizing the file and says so. The format has to be added in `workoutCsv.js`.
- Cardio, timed sets and per-exercise notes aren't imported: the app has nowhere to keep them. *Since 24 December 2026 timed sets are imported, cardio included ([ADR-0010](0010-timed-sets.md)).*
- Records are recalculated in the browser. With 1,000 workouts it took 5.9 s and now takes 0.2 s, because `recomputeRecordsFrom` keeps the best mark for each weight instead of going over the whole history.

## Tasks

- [x] Reading, matching, preview and saving, with their tests.
- [x] Browser test, going in through the IP address, with a made-up file of 318 workouts.
- [ ] Try it with a real export from each app.
