```text
Read state/HANDOFF-int.md. Read app/src/content/docs/docs/handover.md only for durable detail.
You are building `scripts/catalogue_quintic.py`: the exact conversion from the station form, the four chains by the Hermite rule in `state/SPEC-CATALOGUE-QUINTIC-int.md` section 3, and the record `workbench/quintic-from-catalogue.json` in the `curve-lab.quintic/1` shape.
Proves: `c-0022` matches its own degree to 1e-12; `c-0028` and `c-0072` emit every rung with shared nodes; `scripts/check_quintic_contract.py workbench/quintic-from-catalogue.json --strict` exits 0; the symmetry check passes at 1e-9; the register stays green and the suite is run once.
```

Source: state/HANDOFF-int.md, 2026-11-30, commit 46358ba4.
