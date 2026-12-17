# v-focus — the vine desk (`/vine/`)

Use this instead of `/focus` when the next start is about the vine desk. It is the
vine-only shortcut inside the variety track; the general track opener is
`state/READING-variety-int.md`. Read it, do the stated reading, and **stop before
editing** until the operator says go.

Work in `/Users/thomaskelly/developer/curve-lab`. If this session opened somewhere else,
move the session there (do not only `cd` in a shell).

1. **Read the vine spec and its fault register first.**
   - `state/SPEC-vine-int.md` — the clean, full map for the vine desk: current committed
     variation code, exact-circle rules, module names, variable names, pseudocode, the
     next-session design (standalone chaos/catastrophe/Möbius/collision modules, growth
     seasons, light-seeking field coverage, pre-Möbius checks, ordering by variable or
     chaos/catastrophe level, branch capacity near the foot) and the open decisions.
   - `state/PROBLEMS-vine-int.md` — faults already fixed on this desk and the guard for
     each. Do not repeat a fault already recorded there.
   - The readable twin is `app/public/spec/vine.html`:
     `http://127.0.0.1:4321/spec/vine.html`.

2. **Read only the vine-specific Tier 2 row and the current truth.**
   - `state/READING-int.md` — find the row **the vine desk (`/vine/`)** and read the files
     it names; do not read the whole Tier 0 again for a vine-only start.
   - `state/HANDOFF-int.md` — read the **tail** only (current truth and latest vine block).
   - `state/TODO.md` — read the section **Next branch — vine desk** when present.
   - Do not run unit tests or browser checks in focus; they belong to the work gate.

3. **Know the committed base.** The current vine work is committed at `3d8aace2` (after
   the theory layer in `af80efa3`):
   - `/vine/` is a black-and-white 2 pt, circles-only desk with tall/wide/square frames
     and bottom/left/right entries, exact rational arcs, fixed leaves (54×18, radius 90),
     fixed berries (radius 8), a Gaussian-rational Möbius growth warp, harmony/variety
     diagrams, Born weights, exact rational bifurcation, logistic chaos readout, cusp
     catastrophe switch, and a deterministic Halton + MAP-Elites Previous/Next cycle.
   - The cycle now varies spine curvature/arc count, branch side/curl direction, leaf and
     berry locations, and subbranches attached to interior branch stations. Every leaf
     and berry keeps its fixed size; no random-number generator is used.
   - The **next-session ideas in `state/SPEC-vine-int.md` §4 are not built yet** and must
     not start until the operator has reviewed that spec.

4. **Vine laws not to break.**
   - Circles and circular arcs only; every station, centre and radius is an exact rational
     fraction. No decimal trig, no square roots in geometry; no RNG — variety is
     deterministic equations, Halton coordinates and rational tables.
   - No banned words as names (`ladder`, `descent`, `fold`); say steps, going down, cut in
     half, boundary or cliff.
   - Every leaf keeps `a = 54`, `b = 18`, radius `90`; every berry radius `8`.
   - A subbranch attaches only to a branch (or earlier subbranch) at an interior station
     strictly before the volute end — never the branch base, never the volute end.
   - Collision and coverage checks belong **before** the Möbius warp when they are about
     intersections/empty-vs-filled; coverage area after the warp needs the Jacobian weight
     `|dw/dz|²`. The spec states this; follow it.
   - The spec asks that `chaos.ts`, `catastrophe.ts`, `mobius.ts` and `collision.ts` be
     able to stand alone without importing vine modules. Keep them independent when the
     next session implements them.
   - Every page keeps the shared shell's half-inch margin; a page never declares its own.

5. **Opening checks when the action begins (at the work gate, not in focus).**
   - App on `:4321` with Node 24 and Astro 7:
     `curl -s --max-time 3 http://127.0.0.1:4321/api/health` should name `node v24.` or
     `v24` and `astro 7.`. If a new component returns `FailedToLoadModuleSSR`, kill the
     stale pid on `:4321` and start a fresh `npm --prefix app run dev -- --host`.
   - `node app/scripts/check-db.mjs` should agree on curves/notes/sets counts.
   - Vine checks after edits:
     `node --test tests/js/vine.test.ts`,
     `node app/scripts/check-vine.mjs`,
     `node app/scripts/check-pages.mjs /vine/`.
   - Use Playwright through `node scripts/shot.mjs <url> <out.png> [w] [h] [full|viewport]`
     for screenshots; never use the Review pane or the old CDP daemon.

6. **Stop here.** Do not code in focus. Report only the current vine focus, the clock
   state (`scripts/ctx.py` is the only measurement; the wall clock is retired), and that
   the spec is ready for review / the next action is clear. Start work only on the
   operator's go, committing the action's own paths and not bundling the handoff record.
