```text
Read state/HANDOFF-int.md. Read app/src/content/docs/docs/handover.md only for durable detail.
You are making the small isometric hub on /nonic-lab/ a view of the CENTRE 12 by 12 of the 72 by 72 design grid, so a drag in the hub and a drag on the big grid move the same ten control points.
Proves: loading c-0022 and dragging one dot in the hub moves the matching big-grid point and the pad's control point by the same amount (the record's point changes by the hub cell's worth); the hub's cells map to big-grid cells 30..42; `npm --prefix app run check` is 0 errors and `node --test tests/js/nonic-lab.test.ts` passes.
```

Source: state/HANDOFF-int.md, 2026-12-01, commit fa75c0c7.
