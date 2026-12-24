# ADR-0010: the exercise decides the measure, and time has its own field

**English** · [Español](../../es/adr/0010-series-por-tiempo.md)

**Status:** accepted
**Date:** 24 December 2026
**Decided by:** Antonio M. Bernaza Holgado

## Context

Everything was measured in reps, so a plank couldn't be logged. The catalog has more than a hundred exercises like that (planks, isometrics, stretches, cardio), and those sets were lost when importing from Hevy or Strong.

There is already saved data: planks logged as "12 reps" and routines with the plank at 3 × `8-12`. The new feature can't change what they mean.

## Decision

- **The exercise says how it's measured** (`porTiempo`), not each set. In the catalog it comes from `"timed": true`, added by hand to 122 exercises. For your own exercises, you choose when you create them.
- **A timed set has `duracionSegundos` and 0 reps.** The field is new and optional: older sets don't have it and are still shown in reps.
- **The routine's target is a new field too**, `segundosObjetivo`. An old `8-12` isn't turned into seconds: the exercise shows no target until you set one.
- **The record is the longest set with the same weight** (`tiempo_mismo_peso`), under the same rules as the reps record.
- **The set stopwatch stores its start time**, not the seconds, like the rest timer.

## Options for storing the time

### A: an optional field in the set, and the measure in the exercise (chosen)

| Aspect | Assessment |
| --- | --- |
| Existing data | Untouched. The database adds the columns on startup |
| Volume, 1RM and muscle map | Unchanged: with 0 reps, the volume is 0 |
| Cost | Every screen that shows a set has to check whether it's timed |

### B: storing the seconds in the reps field

| Aspect | Assessment |
| --- | --- |
| Existing data | A plank of "12 reps" would become one of 12 seconds |
| Volume, 1RM and muscle map | A 60 s walk with 40 kg would add 2,400 kg |
| Cost | The lowest |

### C: choosing the measure in each set

| Aspect | Assessment |
| --- | --- |
| Existing data | Untouched |
| Volume, 1RM and muscle map | Unchanged |
| Cost | One more decision in every set, almost always the same one |

## Why

B is the cheapest and the only one that damages data without a warning. C gives a freedom hardly anyone uses, in exchange for one more tap in the middle of a set.

The catalog list is reviewed by hand because the source's own classification doesn't work: some "static" exercises are counted in reps, and 29 of the 123 stretches are dynamic.

## Consequences

- The measure of a catalog exercise is changed in its line of the file. A test pins how many there are.
- Changing the measure of your own exercise doesn't convert its sets: each one is shown the way it was saved.
- Workouts imported before this change don't get their timed sets back, because a workout that was already imported isn't read again (ADR-0008).
- Distance still has no place. If it's needed one day, it would be another field in the set.
- A backup made with this version can only be restored in an earlier one if it has no time records: that record type didn't exist.

## Tasks

- [x] Server, catalog, rules, screens and import, with their tests.
- [x] Test with the `.jar` on a database created by the previous version.
- [ ] Try the stopwatch on a real phone: the beep and keeping the screen on depend on the browser.
