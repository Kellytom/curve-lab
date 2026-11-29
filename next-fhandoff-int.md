```text
Read state/HANDOFF-int.md. Read app/src/content/docs/docs/handover.md only for durable detail.
You are applying the photo naming plan: rename the kept files to the proposals in `~/Pictures/photo-reduced/naming-plan.csv`, rewrite the manifest, alias index and sidecars to the new paths, and rebuild the site so it shows human names.
Proves: `scripts/verify-photos.ts` prints 0 missing files after the rename, the manifest row count is unchanged, a rebuilt `photo-public/_site` page shows the proposed names, and the register stays green at 38 pass.
```

Source: state/HANDOFF-int.md, 2026-11-29, commit 3716760d.
