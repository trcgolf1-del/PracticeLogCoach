# Coach pages: decisions

Walkthrough with Timothy, 2026-12-14. Pages are settled one at a time; the prototype is only a starting point.
Prototype: https://claude.ai/artifact/CizQ6hEhLTMKwkMuvinZrp

## Words used everywhere
- **Test** = a clickable practice game the player taps through (shots, results, score). Same idea as the tests in the personal and consumer apps.
- **Practice** = a plain task the player checks off as complete. No shots, no score.
- Coaches build and customize both. Players only play and check off.

## Levels
Junior · High School · College · Pro. These replace Elite / +5 to 0 / 0 to 5 / 5 to 10 from the consumer plan. Open: how standard tests are scored against each level (decide when we do tests).

## 1. Roster
- Shows each player with their level, last session, sessions in 7 days, open assignments, and an Overdue flag.
- **No "no session in 5+ days" flag.**
- Numbers (speed, distance control, putting, lag) are not on the roster. They live on the player's profile. (Our reading of "leave out the numbers"; confirm.)
- Latest submissions feed stays.

## 2. Player detail (opens when a coach taps a player)
- Level selector (the four levels above).
- Tabs: **Numbers · Sessions · Assignments.** The **Targets tab is removed** (no carry / speed numbers for the player).
- Numbers tab: per-test last, average of last 5, best, goal, change vs the 5 before, last-5 bars. Sessions tab: every shot down to the tap. Assignments tab: progress on each item.
- Assignments show tests (sessions done of sessions assigned) and practices (checked or not).

## 3. Assign
- A coach assigns **practices** and **tests**, with players, title, due date, note, and templates.
- Test lines carry a session count; practice lines carry optional minutes.
- Practices and tests can both be built, made and customized by the coach.

## 4. Test library
- Holds **only what that coach built or assigned.** Not shared across coach accounts.
- (Open: do built-in tests appear here once a coach assigns one? Decide with tests.)

## 5. Test builder
- Approved as in the prototype (name, card spec, section, buttons or number entry, shot count, Void, scoring, live phone preview). Needs a matching **practice builder**: title, instructions, minutes.

## Data consequences (for the database phase)
- `practice` definitions owned by a coach, and `assignment_items.kind` = `test` or `practice`; completion is a check with a timestamp.
- Test definitions owned by a coach; row-level security: only the owning coach sees and edits them.
- Levels column uses the four new values.
