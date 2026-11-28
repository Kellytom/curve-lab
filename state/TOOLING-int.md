# TOOLING — the libraries we use, why, and the ones we refuse

Written 2026-11-28. The rule behind every line: **add a library only to replace code that is risky to
hand-roll** — parsing, validation, image formats, property tests. Never to replace code that is merely
tedious.

## Node 24 does more than people remember

Verified on this machine, so none of these need a package:

| need | built in |
|---|---|
| tests | `node:test` |
| globbing | `fs.glob` |
| CLI flags | `util.parseArgs` |
| SQLite | `node:sqlite` |
| HTTP | `fetch` |
| env files | `node --env-file` |
| ids | `crypto.randomUUID` |
| number formatting | `Intl.NumberFormat` |

## The four we adopted, and the proof each earned it

### `sharp` — replaces `sips`

Measured on one 1200 px photograph, same source, grey, quality 65:

| | bytes | time |
|---|---|---|
| `sips` | 170,696 | 327 ms |
| **`sharp`** | **91,769 (−46 %)** | **123 ms (2.7× faster)** |

It also carries its own libvips, so it works on Linux with no extra install — this is the whole
macOS-to-Linux problem for images, solved. **Caveat:** its prebuilt binaries do not decode HEIC, so the
3,135 HEIC originals still need `libheif` or the Mac.

### `zod` — the manifest and the contract

Already a dependency of the app. Now `scripts/check-photo-manifest.ts` validates every line of the
160,000-row manifest: **160,328 valid, 0 invalid** at the first run, and 15,156 rows whose file is not
on disk (all `failed` or from killed runs — the check names them).

One schema gives the TypeScript type *and* the runtime check, so a hand-written interface cannot drift
from the data.

### `fast-check` — properties instead of examples

`tests/js/geometry-properties.test.ts`: a split never moves an endpoint, a split evaluates to the same
curve, a cubic is reproduced exactly, more spans never fit worse. Five properties, 100–200 random cases
each, and they catch the cases nobody wrote a test for.

### `@biomejs/biome` — lint and format in one

`biome.json` at the root, v2.6.9. Run on the files we changed:

```
npx biome check scripts/photo-*.ts scripts/lib/quintic-geometry.ts
→ 0 errors, 4 warnings
```

**Deliberately not done:** a repo-wide format pass. DeepSeek2 has work in flight (`app/src/lib/
quintic-lab.ts`, the lab page, the Inkscape files), and a reformat would bury their diff. When the
tree is quiet, `npx biome check --write .` is one commit of its own.

Two rules are set to `warn` rather than `error`, on purpose: `useTemplate` (the house style uses string
concatenation in places) and `noNonNullAssertion` (scripts under a known invariant).

## The rationals — keep ours, but give it a home

`workbench/exact.js` is 100 lines: a normalised pair of BigInts with `gcd`. It is **not** the weaker
choice — the language lacks a built-in `Fraction`, the ecosystem has several (`fraction.js`,
`big-rational`, `mathjs`), and this one is already written and small.

Three rules to make that decision safe:

1. **One home.** Wrap it as `app/src/lib/exact.ts` with a fixed API, so replacing the implementation
   later is one file.
2. **Serialise as strings.** `JSON.stringify(1n)` throws; every manifest here is JSONL. Store `"3/4"`
   or `{"n":"3","d":"4"}`, never a raw BigInt.
3. **Cross-check with Python.** 200 random pairs through `Fraction` and through `exact`, same answers.
   That parity test is the guard that keeps both honest.

## Refused for now, and what would change our mind

| package | why not | when it would earn its place |
|---|---|---|
| `axios`, `node-fetch` | `fetch` is built in | never |
| `uuid` | `crypto.randomUUID` | never |
| `dotenv` | `node --env-file` | never |
| `lodash` | the language has what we use | a single deep-merge that is genuinely needed |
| `moment` | deprecated by its own authors | never; `Intl` or `Temporal` when Node ships it |
| `jest`, `vitest` | `node:test` passes and has no dependency | if browser-DOM mocking becomes central |
| `ts-node`, `tsx` | Node 24 strips types natively | never on Node ≥ 22 |
| `commander` | `util.parseArgs` handles our flags | a command tree with subcommands and help |

**The test to apply:** does the library remove a class of bug, or remove typing? The first is worth a
dependency; the second is not.

## The container — now, not later

`Dockerfile` at the root builds a **build image**, not a server:

```
node:24-bookworm-slim
  + python3, imagemagick, pngquant, ffmpeg, libheif-examples, sqlite3
  + sharp (brings its own libvips)
```

Why now: the pipeline already needs Node, Python, an image tool, `pngquant`, `ffmpeg` and `libheif`.
Naming them in one file costs ten minutes and makes a rebuild on any Linux machine a single command —
and it is the same file that would answer the Linux-port question if it ever stops being hypothetical.

`oxipng` is not packaged on bookworm and has no binary wheel, so the image does without it; the
pipeline treats it as optional already.
