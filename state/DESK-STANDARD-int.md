# DESK-STANDARD-int — what a desk is, and the one way it saves

Written 2026-12-01. The operator: "they could be called desks. set up a standard or
template for this..."

A **desk** is a page that edits one curve and saves the result as a record. The tune desk,
the cut desk, the trim desk and the gothic desk are desks; the nonic lab is the fifth. This
file is the standard they share. A new desk follows it, and a desk that departs from it says
why in its own `state/SPEC-<desk>-int.md`.

The one implementation to read before writing a desk's save is `app/src/lib/desk-tune.js`
(`safeCurveName`, `variantUid`, `planVariant`, `createVariant`, `renameCurve`) and its route
`app/src/pages/api/tune.js`, with the rename route `app/src/pages/api/rename-curve.js`.

## The five rules

**1 · A name is a key.** The typed name is sanitised by `safeCurveName` (lower case, `/` in a
fraction becomes `of`, spaces and odd characters become `-`, cut to 80). It is refused when it
is already used, and the refusal names the owner: `name "x" is already used by c-0002 (amper)`.
"Already used" means by a name, by an alias, or by a desk row that never became a record, and a
name may never equal an existing uid. A collision is refused; a name is never silently
suffixed.

**2 · A uid is minted, never typed.** The uid is the parent's root plus a letter
(`c-0002`, `c-0002a`, `c-0002b`) by `variantUid`, checked against the registry uids and the
desk-row ids. A desk never invents a uid shape of its own.

**3 · One save is one record, written once.** In this order, and all inside one function:
the registry seed is copied to `state/backups/curve-registry.backup.json`, the new record is
pushed and the seed written atomically (`.tmp` then rename), then one Prisma transaction
creates the `Curve`, the `Note` and the `CurveSet` rows, then the exports are refreshed. Any
failure restores the seed from the backup and deletes the rows already made, so a half-made
curve is never listed. The uid, the name and the parent go in the record's `params`.

**4 · The formula is stored, not implied.** `Note.formula` holds JSON
`{format, plain, centred, offset, origin, source}`: `plain` is the formula as printed,
`centred` is the same curve with its middle at the origin, `offset` is the middle it was
centred by, and `centred + offset = plain` coefficient for coefficient. `Note.originX` and
`originY` hold `x(0), y(0)`; `Note.midX` and `midY` hold `x(1/2), y(1/2)`. Both forms are kept
because they answer different questions — the printed one is what a reader sees, the centred
one is where the geometry is; neither replaces the other. `source` says where the formula came
from, so a reader knows whether it was printed, derived or transcribed. The rule and its
check: `scripts/record_formulae.py` and `tests/test_formulae_record.py`.

**4b · The registry's rows are a PH pair, not plain derivatives.** `speedX`/`speedY` hold
`u, v` with `x′ = u² − v²` and `y′ = 2uv` (see `curve_lab/measure.py` `grid` and
`app/src/lib/curve-analysis.ts` `spinePoints`). A curve that is not a Pythagorean hodograph
cannot be written as that pair at all, so a new kind of curve stores a **sampled path** for
every reader to draw and keeps its exact points and formula in `params`. Writing a plain
derivative into those fields makes every reader draw a different curve, silently.

**5 · A render never blocks the save.** The plate and the figure are separate jobs: the save
writes the record and returns, and a detached child renders. The reply may carry a `warning`
naming a render that did not start; it may never wait for one.

**6 · Renaming is a separate act.** `POST /api/rename-curve?uid=<uid> { name }` keeps the uid
and the geometry, rewrites the name in the registry, the database rows, the exports and the
figure label, and keeps the old name as an alias. It refuses a collision in the same words as
a save.

**7 · Errors are named, never silent.** 400 for bad input, 409 for a collision, 500 when a
write fails, and the message says which. A JSON post gets JSON; a form post gets a 303 back to
the desk with `saved`, `warning` or `error` in the query.

## The desk's page

- A **name box** with a real, free default, editable, filled from the curve being edited
  (`<curve>-lab`); the save button refuses an empty name in place, not with an alert.
- **Save as new** and, where the desk edits an existing record, **Save over** — two buttons,
  never one that guesses.
- The saved uid and name shown beside the buttons, plus the server's refusal in the same
  place, so a slow save never looks like no save.
- The page never writes the database itself; it posts to its `/api/<desk>` route.

## Checklist for a new desk

1. `state/SPEC-<desk>-int.md`: what the desk edits, its name box, its refusals, its proof.
2. `app/src/lib/<desk>-record.ts`: the pure part — typed inputs to the record, the formula
   JSON, the name and uid plan. No file or database writes; testable without a server.
3. `app/src/pages/api/<desk>.ts`: the route — read the body, call the pure plan, write the
   seed and the rows once, return `{uid, name, warning?}`, map errors to 400/409/500.
4. The page: name box, save button, status line.
5. `tests/js/<desk>-record.test.ts`: a taken name is refused and names its owner; a free uid
   is minted; the formula is exact; `centred + offset = plain`.
6. A reload proves it: the saved curve opens from its uid and draws in every display the desk
   shows.

## The desks today

| desk   | page          | route                         | library                          |
| ------ | ------------- | ----------------------------- | -------------------------------- |
| tune   | `/tune/`      | `api/tune.js`                 | `lib/desk-tune.js`               |
| cut    | `/cut/`       | `api/cut-double.js`           | `lib/cut-doubles.js`             |
| trim   | `/trim/`      | `api/trim-curve.ts`           | `lib/trim-curve.ts`              |
| gothic | `/gothic/`    | `api/gothic-arch.js`          | `lib/gothic.js`                  |
| nonic  | `/nonic-lab/` | `api/nonic-lab.ts` (to build) | `lib/nonic-record.ts` (to build) |
