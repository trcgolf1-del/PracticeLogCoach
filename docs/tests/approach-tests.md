# Approach tests and the bag chart

**Section:** Approach · **Status:** design approved by Timothy 2026-12-19 · **Replaces:** `approach-distance-control.md` (draft, removed)
**Shared rules:** `docs/app-behavior.md`. Method and the coach-sets-numbers rule: `docs/tests/README.md`.

Three tests, all tap tests, all built on one setup item: the **bag chart**.

| # | Test | Shots |
|---|---|---|
| 1 | Stock numbers | 12 (default) |
| 2 | Curve test | see `driving-tests.md` B2 |
| 3 | Three speeds | 9 (default) |

Deliberately **not** included: any grid, any left/right result, any random carry target. Timothy found the 3×3 grid too hard to use. Every approach result is one tap on a short list of plain buttons.

---

# Part A: the bag chart (setup, not a test)

For every club in the bag (driver to lob wedge, no putter), the player enters:

| Field | Input | Range |
|---|---|---|
| Carry (yd) | wheel | 1–400, whole yards |
| Ball speed (mph) that produces that carry | wheel | 40–200, whole mph |

- Lives on the **My numbers** tab (player) and the player's **Numbers** tab (coach). **Both can edit.** Every change records who made it and when, and both can see the history.
- A club can be left blank. Blank clubs do not appear in any test's club picker.
- The player chooses which clubs are in their bag and can add or remove clubs.
- **Tests read the chart; they never copy it by hand.** When a card is dealt it freezes the carry and ball speed it used, so changing the chart never rewrites an old session.
- A test needs the club's chart numbers. If the coach picks a club with no numbers, the builder says "Ask the player to fill in the 7-iron before assigning" in plain words.
- Optional later: a **chart check** (a few balls per club on the wheel, then "Update your chart?" with the new averages). Not part of the first build.

Carry follows ball speed at about 1.6 yd per mph in the stock range, but each player's own chart is the truth. The app never calculates a target from a formula.

---

# Part B: the tests

## B1. Stock numbers

**Kind:** tap test, ball-striking (Void on). **Adapted from:** the personal Distance Control and Wedge Core Numbers tests.

### What it tests
Whether the player can produce each club's chart number on demand.

### Coach sets (per player, per practice cycle)
| Setting | Options | Default |
|---|---|---|
| Clubs | Any clubs with chart numbers | none, must pick (suggest 6) |
| Shots per club | 1–4 | 2 |
| Measure | Ball speed (monitor) or Carry (no monitor) | set per player; player can change at Start |
| Pass window | ± of the measure | ±2 mph, or ±5 yd under 200 carry and ±7.5 yd from 200 up |
| Goal | Passes wanted | 2/3 of the shots, rounded up (8 of 12) |

Shot count = clubs × shots per club (minimum 4, maximum 24).

### Session flow
1. Start screen: coach's clubs, window and goal, last score, average of last 5. Start.
2. Timer page.
3. Every club the chosen number of times, **shuffled**. Each card shows the club and its target, for example "7i · 142 mph" (monitor) or "7i · 165 yd" (no monitor).
4. Player hits, reads the number (or judges carry against yardage markers) and taps.
5. "Final?" review, Finalize, summary.

### Pass rule
Within the coach's window of the chart number. Mishit is **Fail (strike)** and counts as a fail.

### Buttons
| Button | Meaning |
|---|---|
| **Pass** | Inside the window |
| **Fail (low)** | Below the window |
| **Fail (high)** | Above the window |
| **Fail (strike)** | Mishit. Counts as a fail; low/high not logged; feeds strike fail % in History |
| **Void** | Bad reading only. Not scored; the same card goes to the back of the deck |

### Scoring and goal
Session score = passes out of the number of shots. The summary shows score vs the coach's goal, last-5 average and best. The coach's goal is the line; the app never judges beyond it.

### Trendline
After 5 sessions of the same test with the same measure and the same clubs: score out of the number of shots. A change of clubs or measure starts a new trendline. A change of window or chart number does not break it (those are frozen per shot) but the history of changes shows under the chart.

### Reading it honestly
For a 12-shot session, the chance of reaching a goal at a given true pass rate:

| True pass rate | Expected passes | Reach 6 | Reach 8 | Reach 10 |
|---|---|---|---|---|
| 50% | 6.0 | 61% | 19% | 2% |
| 67% | 8.0 | 94% | 64% | 19% |
| 80% | 9.6 | 100% | 93% | 56% |
| 90% | 10.8 | 100% | 100% | 89% |

A player at a true 67% misses an 8/12 goal about a third of the time. Coaches should read the last-5 average. Each club gets only two shots per session, so club-level rates need many sessions.

### Stored and tracked
- Per shot: club, chart carry and ball speed used, measure, window, result, deal position
- Session: goal at the time, void count, Back count, review edits
- Pass rate by club; low vs high fails overall and by club (a lopsided split means the chart number or the feel is off in one direction)

---

## B2. Curve test

The same test as `driving-tests.md` **B2**, with one change for this section: its **club picker lists the whole bag** (any club with chart numbers, plus Driver and 3-wood). The coach picks one club or several; with several, clubs are shuffled across the shots. One test, one trendline per source, mode and club set. No separate approach version is built.

---

## B3. Three speeds

**Kind:** tap test, ball-striking (Void on). **New for the coach version.**

### What it tests
Whether the player can hit **one club at three different numbers**: the feel skill that Stock numbers cannot measure. Every shot is a partial or reduced swing of a club whose full number is on the chart.

### Coach sets (per player, per practice cycle)
| Setting | Options | Default |
|---|---|---|
| Clubs | Any clubs with chart numbers | none, must pick (suggest 3) |
| Speeds | Percent of the chart number, up to 4 values, 50–100 | 100%, 90%, 80% |
| Shots per club per speed | 1–3 | 1 |
| Measure | Ball speed or Carry | same rule as Stock numbers |
| Pass window | ± of the measure | ±2 mph, or ±5 yd under 200 carry and ±7.5 yd from 200 up |
| Goal | Passes wanted | 2/3 of the shots, rounded up (6 of 9) |

Shot count = clubs × speeds × shots each (minimum 6, maximum 24). Default is 3 × 3 × 1 = **9 shots**.

### Target numbers
Target = percent × the club's chart number, rounded to a whole mph (or whole yard). For example, a 7-iron at 142 mph: 100% = 142, 90% = 128, 80% = 114.
In carry mode the percentage is applied to the chart carry directly (a simple, honest rule the player can check against markers); the coach can change the percentages if they want to account for a club's real yardage drop-off.

### Session flow
1. Start screen: clubs, speeds, window, goal, last score, last-5 average. Start.
2. Timer page.
3. Every club × speed combination, **shuffled across the whole session** (no club-by-club blocks, so the player cannot settle into one feel). Each card shows the club, the percent and the target, for example "7i · 90% · 128 mph".
4. Player hits, reads the number and taps.
5. "Final?" review, Finalize, summary.

### Pass rule and buttons
Same as Stock numbers: **Pass, Fail (low), Fail (high), Fail (strike), Void**.

### Scoring and goal
Session score = passes out of the number of shots (9 by default).

### Trendline
After 5 sessions with the same measure, clubs and speed percentages: score out of the number of shots.

### Reading it honestly
For a 9-shot session, the chance of reaching a goal at a given true pass rate:

| True pass rate | Expected passes | Reach 5 | Reach 6 | Reach 7 |
|---|---|---|---|---|
| 50% | 4.5 | 50% | 25% | 9% |
| 67% | 6.0 | 86% | 66% | 39% |
| 80% | 7.2 | 98% | 91% | 74% |
| 90% | 8.1 | 100% | 99% | 95% |

One session is noisy; read the last-5 average.

### Stored and tracked
- Per shot: club, percent, target number, chart number used, measure, window, result, deal position
- Pass rate by speed (100 / 90 / 80) and by club
- **Low vs high fails by speed.** The key read: a player who goes high on 80% shots over-swings the short ones; low on 80% shots means the player decelerates. This is the point of the test.

---

# Open questions
1. A player with no launch monitor: Stock numbers and Three speeds judge carry by eye against yardage markers. This is assumed fine for the first build. If the coach wants a stricter version, a monitor-only flag can be added later.
2. Should one assignment be allowed to override the player's current-cycle window for a single session?
3. Default goal of 2/3 of the shots: confirm after the first few sessions.
4. Chart check (re-entering the chart from a few shots per club): build after the first release?
