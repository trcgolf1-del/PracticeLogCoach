# Driving tests and the driving test builder

**For:** Claude Code, when building the coach test builder and the driving tests. **Status:** draft for Timothy's review, 2026-12-19.
**Read first:** `docs/tests/README.md` (coach sets the numbers, per player, per practice cycle), `docs/app-behavior.md` (screen rules), `docs/coach-pages.md` (decisions so far).
**Part A** is the rules for any coach-built driving test. **Part B** is the standard driving tests, written as examples built with Part A. Timothy is rewriting the standard tests himself, so Part B is a placeholder taken from his personal tests and **must be replaced by his versions**; build Part A first and do not hard-code Part B.

---

# Part A: coach-built driving tests

## A1. Principles
1. **The builder defines structure; the coach sets numbers per player.** A test says what is measured, which buttons exist and how it is scored. The numbers that decide pass or fail (widths, targets, goal) are *parameters* with a default on the test and an override per player for the current practice cycle.
2. **Everything is a tap or a wheel.** Same input rules as the rest of the app: result buttons, or a scroll wheel for a number. No keyboard on the player's side.
3. **The player sees what counts.** The start screen and every shot card show the coach's numbers in plain words ("Fairway = 15 yd either side").
4. **Old sessions never change.** Every dealt card freezes the parameters it used. Editing a test bumps its version.
5. **A coach can build a good test in under two minutes** by starting from a preset and changing only what they care about.

## A2. Two kinds of driving test
| Kind | Player input | Examples |
|---|---|---|
| **Tap test** | One result button per shot | Corridor dispersion, target hit, pass/fail on a window |
| **Number test** | One whole number per shot from a wheel | Ball speed, carry, launch angle |

## A3. What a coach chooses: tap test
Presented as one screen of sections in this order. Each section is one row of controls; nothing is typed except the test name and instructions.

| # | Setting | Control | Options / limits | Default |
|---|---|---|---|---|
| 1 | Name | text | required, 1 to 40 characters | none |
| 2 | Instructions | text, optional | shown on the player's start screen, up to 300 characters | empty |
| 3 | Clubs the player may use | multi-select chips | Driver, 3-wood, 5-wood, hybrid, other (coach names it) | Driver, 3-wood |
| 4 | Shots per session | stepper | 3 to 21 | 7 |
| 5 | Shot cards | choice | **Same shot every time**, or **List** (coach adds named cards such as "Draw", "Fade", "Low"), dealt shuffled or in order | Same shot every time |
| 6 | Result buttons | preset or custom, see A4 | 2 to 8 buttons | Corridor |
| 7 | Strike button | toggle | adds **Fail (strike)**; counts as a fail and feeds History strike fail % | off |
| 8 | Void button | toggle | allowed on ball-striking tests | on |
| 9 | Start options | list of choices | choices the player makes at Start, each with its own options (for example **Mode: Indoor / Outdoor**, or **Source: Trackman / Foresight / Visual**). Each choice is part of the trendline | none |
| 9b | Wind | toggle, tied to a mode | when a mode such as Outdoor is chosen, asks for **wind speed and direction** before Start (same lists as the personal Visual test) | off |
| 10 | Scoring | choice, see A5 | count, points, or corridor percentages | follows the preset |
| 11 | Goal | stepper | depends on scoring; shown to the player as the line to beat | none |

The shot counter, timer page, tap lock, Back, "Final?" review, pause and resume, and locked-after-finalize all come from `app-behavior.md` and are not configurable.

## A4. Result buttons
Three ways to set them, from fastest to most flexible:

1. **Corridor preset** (the default, for dispersion). Buttons: **Fairway · Miss L · Miss R · Foul L · Foul R**.
   - Parameters: **fairway half-width** (yd, default 15) and **miss band** (yd beyond the fairway edge, default 15). Beyond the miss band is a Foul.
   - Left and right are recorded, never scored differently.
   - Boundaries: exactly on the fairway edge is a Fairway; exactly on the outer edge of the miss band is a Miss.
   - A toggle **Record side** (default on) turns L/R pairs into single buttons (**Miss**, **Foul**) for a coach who does not care about direction.
   - Cards and the start screen print the setup in words so the player can lay out markers: "Markers 30 yd apart. Miss band 15 yd outside each."
2. **Pass / Fail preset.** Buttons: **Pass · Fail** (plus Fail (strike) if A3 row 7 is on). Parameter: the **window** in words and units the coach chooses (for example "within 10 yd of the flag line").
3. **Custom.** The coach adds buttons one by one: **label** (up to 20 characters), **points** (whole number, negative allowed), **kind** (success / miss / strike). At least one success button when scoring is by count.
   - Preview shows the buttons exactly as the player will see them, in the right order, with Void and Back under them.
   - Success buttons are drawn heaviest; misses lighter; strike has its own style. No red/green; shape and weight carry meaning.

## A5. Scoring and goal
| Scoring | Session score | Summary shows | Goal means |
|---|---|---|---|
| **Count** | successes out of shots | score out of N | successes wanted |
| **Points** | sum of button points | points | points wanted |
| **Corridor %** | fairway % and foul % | both percentages | fairway % at least *x* and foul % at most *y* (two goals) |

- The summary always shows **result vs goal, average of the last 5, best, and change vs the 5 before** (the engine's `stats()`).
- The **trendline** (last 5 sessions) is drawn once 5 exist, for sessions with the same test version, club and parameters. Changing a parameter starts a new trendline for that player and says so on the screen ("New numbers set 19 Dec; trend restarts").
- **PPD** is analysis only, in the export, never on a player screen.
- No live score during a session.

## A6. Per-player numbers (practice cycle)
- The builder shows each parameter with its default. On the **Assign** screen, and from the player's **Numbers** tab, the coach can override any parameter for one player ("Marcus: fairway 12 yd, goal fairway 60%").
- **Both the coach and the player can change these numbers** (decided 2026-12-19). Changes are **effective-dated** and record who set them and when; the latest one is the current number for that test. Both the coach and the player can see who last changed each number. The player sees them on the start screen and can change them there or in Settings.
- Every dealt card stores the numbers in force at the time.

## A7. Number tests
| # | Setting | Control | Options / limits | Default |
|---|---|---|---|---|
| 1 | Name, instructions | as above | | |
| 2 | Measure | choice | Ball speed (mph), Carry (yd), Launch angle (°), or coach-named with a unit | Ball speed |
| 3 | Club | choice | one club per test | Driver |
| 4 | Balls per session | stepper | 3 to 20 | 10 |
| 5 | Wheel range | two steppers | whole numbers, min below max, up to 200 values | 170 to 200 mph for ball speed |
| 6 | Headline number | choice | **Ceiling** (average of the fastest 3), **Peak**, **Average** | Ceiling |
| 7 | Void button | toggle | | on |
| 8 | Goal | stepper | on the headline number | none |

- **Order is kept** (not shuffled) because fade depends on it.
- Summary shows ceiling, peak, average and **fade** (average of the second half minus the first half), one decimal.
- The wheel range matters: a junior's ball speed is nowhere near 170. The coach sets it per player in A6 as well, so a wheel never starts far from where the player's numbers live.
- Equipment note: this test only works if the player can read the number off a monitor or radar. The builder says so on this test.

## A8. The builder screen (what to build)
- **Layout:** coach's iPad or laptop. Form on the left, **live phone preview** on the right (start screen, a shot screen, and the summary, switchable).
- **Start from:** presets as chips at the top: *Corridor dispersion · Pass/Fail target · Speed · Blank*.
- Controls are steppers, chips, toggles and a small button table. No free typing except name, instructions and button labels.
- Plain-words validation next to the control, never a pop-up: "Add at least one success button", "Goal can't be more than the number of shots".
- **Save** puts the test in this coach's library (private to the coach). **Save and assign** opens Assign with the test added.
- Editing a test that has sessions: the screen says which changes restart trendlines ("Changing the fairway width restarts trendlines") and bumps the version on save. Old sessions keep their version.

## A9. Data and engine changes this needs
Builds on `engine/src/spec.ts` (`TestSpec`, `defineTest`), which today supports count, points and number scoring and a repeat or list deck. Add:
- `parameters`: named numbers with default, unit and min/max, referenced by the corridor preset and by prose in cards.
- `corridor` scoring and the corridor button preset (with `recordSide`).
- `clubs`, `conditions` (wind) and `goal` on the spec; `goal` may be a pair for corridor %.
- Number tests: `headline` (ceiling, peak, average), `fade`, wheel `min`/`max` from parameters rather than constants.
- Parameter overrides per player: table `player_test_settings` (player, test key, parameter values, set by, effective from), and cards freeze the values used. Row-level security lets the player and their linked coach both write it.
- **Start options** on a spec (named choices with options) that become part of the trendline key; wind required for a chosen mode.
- **Per-card called shape** (draw or fade) dealt from a start option (Random, Draw, Fade), for the curve test.
- **Per-source parameters**: one goal per measuring source (Trackman, Foresight, Visual), each with its own unit.
- Tests: one worked session per scoring type with hand-checked numbers, as in the personal engine's checks.

---

# Part B: standard driving tests

Designed with Timothy, 2026-12-19. Three tests. Everything marked *default* is a starting value that the coach **or the player** can change, per player.

## B1. Visual line test
Tap test. Where the ball first lands against markers on a target line.

**Start options (player):** Club (Driver or 3-wood, separate trendlines) · Mode: **Indoor** or **Outdoor**. **Outdoor requires wind speed and direction** before Start (speed 0–5, 5–10, 10–15, 15+ mph; direction DW, DLR, DRL, LR, RL, ILR, IRL, I). Indoor asks for no wind.

**Numbers (settings, per player; defaults):**
| Setting | Default |
|---|---|
| Fairway width | 30 yd (15 yd either side of the target line) |
| Miss band | 15 yd beyond each fairway edge; farther than that is a Big miss |
| Shots per session | 7 (settable) |
| Goal | optional: fairway % at least *x*, big miss % at most *y* |

**Flow:** start screen shows the player's numbers in plain words and the markers to set → timer page → shots, one tap each → "Final?" → summary (fairway %, big miss %). Same screens and rules as the personal build.

**Buttons:** Fairway · Miss L · Miss R · Big miss L · Big miss R · Void. Left and right recorded, never scored differently. Exactly on the fairway edge is a Fairway; exactly on the outer edge of the miss band is a Miss. Points for analysis only: +1 / 0 / −2.

**Trendline:** fairway % and big miss %, last 5 sessions of the same club, mode and numbers. Changing a number restarts the trendline and says so.

## B2. Curve test

*Also used in Approach: the club picker lists the whole bag (see `approach-tests.md`).*
Tap test. Can the player curve the ball on command, by the amount the goal calls for.

**Start options (player):**
- **Source:** Trackman · Foresight · Visual
- **Shape mode:** Random · Draw · Fade. Random deals draws and fades shuffled, half each (an odd count gets one extra at random). Draw and Fade deal every shot the same.
- Club (coach-allowed clubs; default Driver)

**Per source:**
| Source | What the player reads | Goal (settable, per player) |
|---|---|---|
| Trackman | the **Curve** tile. **Trackman must be set to Normalized**; the start screen says so | curve in yards |
| Foresight | **spin axis** in degrees | spin axis in degrees |
| Visual | no number; the player judges by eye | curve in yards, as the coach or player decides what counts |

A goal must be set for the chosen source before the first Start (no hidden default). Each source keeps its own goal.

**Shots:** 10 per session (settable). Each card shows the called shape ("Fade") and the goal for the source ("at least 10 yd").

**Pass rule:** the ball curved **in the called direction by at least the goal**. (Confirm: at least, or within a window.) Direction depends on handedness: a fade curves right-to-left for a left-hander; the player's handedness is on their profile and the card says "Fade" and not "right".

**Buttons:** Pass · Fail (not enough) · Fail (wrong way) · Void. The app never presses a button from monitor data; the player reads the number and taps.

**Scoring:** passes out of the shot count; the summary also shows draw and fade pass rates and counts of not enough and wrong way. **Goal** (coach or player): passes wanted.

**Trendline:** score, last 5 sessions with the same source, shape mode, club and goal.

## B3. Speed check
Number test. Driver ball speed at maximum effort.

- **Flow:** 10 balls at **max effort**, full swing in balance. After each ball the player reads ball speed and sets it on the **wheel, whole mph from 100 to 200**, then taps **Next**. Warm-up balls are not logged. Rest as long as needed.
- **Wheel:** starts at the player's last entry (the goal on the first session) so the player scrolls a few mph, not a hundred.
- **Order kept**; Back undoes the last entry; Void for a ball that did not count; "Final?" lets any ball be edited with the same wheel (no Void there); locked after Finalize.
- **Numbers:** **Goal**, the one setting, on the **ceiling** (the average of the 3 fastest balls). Coach or player can change it.
- **Summary:** ceiling, peak, average, fade (average of balls 6–10 minus balls 1–5), one decimal, with ceiling against the goal.
- **Trendline:** ceiling, last 5 sessions.
- **Coach view:** the coach sees the summary first; tapping it opens every ball (all 10 entries, in order, with any review edits).
- Needs a monitor or radar that reports ball speed.

# Open
Assumed unless Timothy says otherwise:
1. Curve pass rule is **at least the goal** in the called direction (not a window).
2. Curve test defaults: 10 shots, driver; no default goal (must be set).
3. Speed check goal is on the ceiling.
4. Indoor mode is the same scoring as Outdoor, without wind.
5. Player handedness is stored on the profile and used for draw and fade direction.
6. Wording is **Big miss** (back from "Foul"), keeping the stored result values.

Decided 2026-12-19:
7. Speed check: the coach sees the summary and can tap it to see every ball.
9. Curve test has **no** Fail (strike) button (buttons stay Pass, Fail (not enough), Fail (wrong way), Void).

Still open:
8. Copy-and-edit of a library test: assumed yes, one tap.
