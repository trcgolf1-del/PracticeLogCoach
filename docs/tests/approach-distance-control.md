# Approach: Distance Control

**Section:** Approach · **Kind:** tap test, ball-striking (Void on) · **Status:** draft for review, 2026-12-19
**Adapted from:** the personal Distance Control test. Shared rules: `docs/app-behavior.md`. Method: `docs/tests/README.md`.

---

## 1. What it tests
Whether the player can produce a specific number on demand, club by club. The number is **ball speed** (mph) or **carry** (yd), whichever the coach picks. Ball speed is the cleaner measure because carry follows it at roughly 1.6 yd per mph.

## 2. Coach sets (per player, per practice cycle)
| Setting | Options | Default |
|---|---|---|
| Measure | Ball speed (mph) or Carry (yd) | Ball speed |
| Clubs | Any clubs in the bag | none, must pick |
| Targets | One or two target numbers per club (T1, T2) | none, must set |
| Pass window | ± a number of the measure | ±2 mph, or ±3 yd |
| Goal | Passes wanted per session | 2/3 of the shots, rounded up |

The shot count is clubs × targets, so a coach who picks 6 clubs with 2 targets gets 12 shots; 4 clubs with 1 target gets 4. Minimum 4 shots, maximum 24.

## 3. Session flow
1. Start screen shows the coach's targets, window and goal, last score and average of last 5. Start.
2. Timer page.
3. Every club × target combination **exactly once**, **shuffled** each session.
4. Each card shows club, T1 or T2 and the target (for example "6i · T2 · 104 mph").
5. Player hits the shot, reads the number off their monitor, and taps a button.
6. "Final?" review, Finalize, summary.

## 4. Pass rule
A shot passes if the number is within **the coach's window** of the target. Outside the window is a fail. A mishit is **Fail (strike)** and counts as a fail.

## 5. Buttons
| Button | Meaning |
|---|---|
| **Pass** | Within the coach's window |
| **Fail** | Outside the window |
| **Fail (strike)** | Mishit. Counts as a fail; also feeds strike fail % in History |
| **Void** | Not scored. Card goes to the back of the deck so the session still ends with every combination scored |

## 6. Scoring and goal
- Session score = **passes out of the number of shots**.
- The coach's **goal** is the number of passes wanted. The summary shows score vs goal, the last-5 average and the best. Nothing is called "gaining" or "below the line" by the app; the coach's goal is the line.
- Changing the window or targets starts a new cycle for this test, so averages compare like with like.

## 7. Trendline
After 5 sessions with the same clubs, targets and window: score out of the number of shots. Sessions played under different settings do not share a trendline.

## 8. Reading it honestly
A single session is noisy. For a 12-shot session, the chance of reaching a goal at a given true pass rate:

| True pass rate | Expected passes | Reach 6 | Reach 8 | Reach 10 |
|---|---|---|---|---|
| 50% | 6.0 | 61% | 19% | 2% |
| 67% | 8.0 | 94% | 64% | 19% |
| 80% | 9.6 | 100% | 93% | 56% |
| 90% | 10.8 | 100% | 100% | 89% |

A player at a true 67% pass rate misses an 8/12 goal about a third of the time. The coach should look at the last-5 average, not one session. Fewer shots are noisier still: a 4-shot version only separates very different players.

## 9. Stored and tracked
- Per shot: club, target label, target number at the time, window at the time, result, deal position
- Session: goal at the time, measure, void count, Back count, review edits
- Pass rate by club and by T1 vs T2 (cell rates need about 10 sessions)

## 10. Open
1. Should a coach be able to give a player a carry target even when the player has no launch monitor (player judges carry by eye)? That changes what "within the window" means.
2. Should one assignment be allowed to override the player's current cycle settings for a single session?
3. Default goal: is 2/3 of the shots right?
