# MEMORY-GAPS-int — what the memory does not answer

`/memory` appends here when a question reaches a place the files do not cover.
One line per gap, so a gap written down is a gap the next session can fill.

Format:

```text
- YYYY-MM-DD HH:MM · <grammar> · "<the question>" · missing: <what> · home: <file that should hold it>
```

## Open

- 2026-11-30 14:37 · what · "the Z and S mirror" · missing: what S does (S1 the half turn joined at the far end, S2 the diagonal reflection y = −x) · home: `state/DESIGN-int.md` §2026-11-30 14:37
- 2026-11-30 14:46 · how · "how is ph-integer.md generated" · missing: no script writes the page any more (`scripts/ph_doc.py` is gone) and no check proves its figures still match `scripts/generators.py`; the map row now says so, the guard does not exist · home: `scripts/recheck.py` → `state/ACHIEVEMENTS-int.md`

## Filled

- 2026-11-30 14:24 · what · "what is the project in one paragraph plain english" · filled in: `app/src/content/docs/docs/project.md` and `LTMemory-int.md` §The point · commit `a417fe0c`
