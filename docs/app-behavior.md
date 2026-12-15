# App Behavior — Rules for Every Test

Copied from the claude.ai Project "Practice Log" (`app/app-behavior.md`, revised 2026-11-03). **Authoritative** for how every screen and test behaves.
**Mockup:** https://claude.ai/artifact/JraWaycyRMwttuJQ2Acw49

---

## 1. Input

- **Buttons only.** No typing anywhere. Every shot is a button tap. The one exception is the speed test, which uses a scroll wheel (whole mph, 170–200).
- **The player taps every result**, including on tests read off the launch monitor: he reads the GC3 and taps. **The app never presses buttons from launch monitor data.**
- **Launch monitor uploads are parked.** No GC3 connection, import or upload is planned.
- Numbers a player sets up (S1/S2 targets, wedge core speeds, random carry ranges, overlap carries) are set in **Settings with pickers**.
- Each test has its own menus, card flow and button layout. The rules below are shared.

## 2. Navigation

- **Home:** four tiles — Driving, Approach, Wedges, Putting. Bottom tab bar: Home, History, Settings.
- **Tile → test list → start screen → timer page → shot screens → "Final?" → summary.**
- **Start screen:** the test's mode/club options, last score, rolling average of the last 5, and Start.

## 3. Timer page

Before every session, including putting:

- Choices: **No limit · 30 sec · 45 sec · 1 min.**
- Nothing is preselected, and the last choice is not remembered.
- After a result is tapped, the result buttons and Void stay locked until the time is up.
- Nothing advances on its own.

## 4. Shot screen

- Test name top left, a small shot counter, **⋯ menu** top right with **Pause for later** and **Quit** (Quit asks to confirm).
- Shot info (club, target, called shape, distance) sits on top in portrait, in the left third in landscape.
- **Back** and **Void** sit at the bottom, slightly smaller than the result buttons.
- **No live score anywhere** during a session. Scores appear on the summary only.
- **Tap confirmation:** after every tap there is a 1-second pause. The tapped button is highlighted and everything else is blocked.
- **Screen stays awake** while the app is open. No vibration.
- **Sunlight-readable:** light theme, heavy type, solid button colors with bold labels, strong borders.

## 5. Shot order

- **Everything is shuffled within its own test.** The app shuffles the deck fresh each session. Exception: the speed test keeps hit order.

## 6. Back button

- On every shot screen.
- **Reaches the last shot only.** One press undoes the most recent tap.
- Undoing a **Void** pulls the voided card back from the end of the deck, so the deck order is as it was before the tap.

## 7. Void

- Available on all ball-striking tests, during the session only.
- **Putting tests have no Void button.**
- **Not offered on the "Final?" review page.**

## 8. "Final?" review page

Shown after the last scored shot, before the test is finished.

- Lists every shot in the session in order, with its target and result.
- **Any shot can be opened and edited** to any of that test's result buttons except Void.
- **Finalize**, or go back into the list to keep editing.

## 9. Pause and resume

- A session **resumes automatically** if the app closes.
- **One paused session per test.** Starting a new one asks to discard the paused one.

## 10. After finalizing

- The session is **locked**.
- **Summary** shows the session result. **Trendlines** use the last 5 sessions of that exact test, mode and club, and appear once 5 sessions exist.
  - Driving: fairway % and foul % (no PPD)
  - Pass/fail tests: score out of N
  - Short and medium putting: "Strokes gained"
  - Lag putting: "Lag score"
  - Speed: ceiling (average of the 3 fastest)

## 11. History

- Filters: **Last 5 · Last 10 · 3 months · 6 months · All time**, plus a test filter.
- Sessions show immediately, before the 5-session trendline threshold.
- **Strike fail %** across all ball-striking tests.
- **Export to CSV.**

## 12. Data rules

- An undone tap is **marked undone**, not deleted. Only active taps count.
- A review-page edit keeps the original result as well as the new one, with timestamps.
- Back-button use and review-page edits are counted per session.
- Full table design: `supabase/migrations/0001_initial_schema.sql`.
