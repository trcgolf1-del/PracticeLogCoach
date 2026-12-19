# Test docs (coach version)

One doc per test, written before any code, same method as the personal Practice Log. The engine is then built from the docs and checked against their worked numbers.

## What is different from the personal app
**The coach sets the pass/fail rules, not the player's level.** For each player, in the current **practice cycle**, the coach sets the targets, the pass window and the goal score for each test. Levels (Junior, High School, College, Pro) are labels on the roster only; they never change a score.

- **Practice cycle:** the stretch of training the coach is currently working on with a player (for example "Pre-season block"). The coach can change a player's numbers at any time; that starts a new cycle for those numbers.
- Settings are **frozen on every shot** when it is dealt (as in the personal app), so an old session is always scored under the numbers it was played with, and changing a number never rewrites history.
- Coach-set numbers show on the player's start screen so the player sees what counts as a pass.
- **Both the coach and the player can change these numbers.** Every change records who made it and when, and both can see it.

## Every test doc has these sections
1. What it tests
2. **Coach sets** (table: setting, options, default). Defaults let a coach assign it with no setup.
3. Session flow (shots, shuffled or not, what each card shows)
4. Pass rule (in terms of the coach's settings)
5. Buttons
6. Scoring and the **goal** (coach-set; the summary shows result vs goal, last-5 average and best)
7. Trendline (last 5 sessions of the same test, settings and club)
8. Reading it honestly (how noisy one session is)
9. Stored and tracked
10. Open questions

## Common rules (unchanged from `app-behavior.md`)
Buttons only, timer page, 1-second tap lock, no live score, Back, Void (ball-striking tests only), "Final?" review, pause and resume, locked after finalize.

## Tests
| Section | Test | Doc |
|---|---|---|
| Driving | Builder rules and standard driving tests | `driving-tests.md` |
| Approach | Bag chart, Stock numbers, Curve test, Three speeds | `approach-tests.md` |
