# Practice Log Coach — read this first

A separate program from his personal GolfTraining app, built from the ground up for coaches and elite players (the "3.0" plan). Own repo, own Supabase project, own Vercel project. His personal app is not touched.

Talk to him in plain language. He is a golfer, not a developer: short numbered steps, and give a clear recommendation instead of technical choices. Never ask him to paste secret keys into chat.

## Decisions
- Two sides: coach (iPad or laptop) and player (phone at the range), web app added to the home screen. No App Store app.
- Numbers-first, black and white, tabular figures. No streaks, badges or celebration screens.
- The player taps every result. No launch monitor data. Append-only event log; scores are computed by the engine, never stored as truth.
- Coaches read every shot but never write shot events.
- Stack: Expo + Expo Router (web export), TypeScript, Supabase (Postgres, Auth, RLS, Realtime), Vercel.

## What exists
- `engine/`: copied from GolfTraining, plus Engine v2: `defineTest(spec)` for coach-built tests, `registerTest`, `stats()`. 37 checks: `cd engine && node --test "test/**/*.test.ts"`.
- `docs/app-behavior.md`: shared session rules, still authoritative for the shot, timer, Final? and summary screens.

- Page-by-page decisions live in `docs/coach-pages.md`. Read it before building any screen. Vocabulary: **test** = clickable game; **practice** = task checked off. Levels: Junior, High School, College, Pro (labels only).
- **The coach sets pass/fail numbers per player per practice cycle**; levels never affect scoring. Test docs are in `docs/tests/` (start with its README); write the doc before building each test. The coach builder is the priority: `docs/tests/driving-tests.md` Part A is the spec for it (tap tests, number tests, presets, per-player numbers). Part B holds his standard driving tests. Approach tests and the bag chart: `docs/tests/approach-tests.md`.

## Build phases
1. Engine v2 (done, except the 15 standard tests as definitions)
2. Database: coach tables, `is_coach_of()` RLS, SQL tests
3. Roles and linking (coach invites player by email)
4. Player screens (Today, Library, Start, Summary, My numbers)
5. Coach read side (Roster, player Numbers, Sessions down to every shot, Targets)
6. Assignments  7. Live updates  8. Test builder  9. Hardening
Prototype: https://claude.ai/artifact/CizQ6hEhLTMKwkMuvinZrp
