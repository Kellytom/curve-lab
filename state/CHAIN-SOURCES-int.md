# CHAIN-SOURCES-int — what each cubic chain was built from

> **The speed rows are the curve's derivative, not the curve — DO NOT USE FOR BEZIERS.** The curve
> is its formula: `x(t)`, `y(t)` and an origin. Every chain below is built from a formula, from
> stored control points, or — where the record is a stored drawing — from that drawing.

Written by `scripts/chain_sources.ts --write`; checked by `tests/js/catalogue-curves.test.ts`.
The operator's rule (2026-12-08): "keep to the original formulae, not integrals or speed curves
unless there is no other way". A record whose curve is one of the 40 printed in
`workbench/picks-formulae.json` is linked to it (`workbench/pick-formula-uids.json`) and its
chain is built from that printed `x(t), y(t)`. A chain built from a record's `rows` is the
integral of its speed pair — the only route left for a record with no printed formula, and the
warning on those rows says so.

**Measured 2026-12-09:** 145 chains — 11 `control`, 7 `drawing`, 127 `formula`.

| chain | built from | tier |
|---|---|---|
| `c-0010b` | `control` | exact |
| `c-0010c` | `control` | exact |
| `c-0012a` | `control` | exact |
| `c-0012b` | `control` | exact |
| `c-0012c` | `control` | exact |
| `c-0012d` | `control` | exact |
| `c-0012e` | `control` | exact |
| `c-0019a` | `control` | exact |
| `c-0019b` | `control` | exact |
| `c-0026a` | `control` | exact |
| `c-0026b` | `control` | exact |
| `c-0008a` | `drawing` | sampled |
| `c-0289` | `drawing` | sampled |
| `c-0298` | `drawing` | sampled |
| `c-0303` | `drawing` | sampled |
| `c-0310` | `drawing` | sampled |
| `c-0312` | `drawing` | sampled |
| `zeta-spiral` | `drawing` | sampled |
| `14b` | `formula` | exact |
| `14c` | `formula` | exact |
| `14d` | `formula` | exact |
| `c-0001` | `formula` | exact |
| `c-0001a` | `formula` | exact |
| `c-0002` | `formula` | exact |
| `c-0003` | `formula` | exact |
| `c-0004` | `formula` | exact |
| `c-0005` | `formula` | exact |
| `c-0006` | `formula` | exact |
| `c-0010` | `formula` | exact |
| `c-0012` | `formula` | exact |
| `c-0013` | `formula` | exact |
| `c-0015` | `formula` | fitted |
| `c-0017` | `formula` | fitted |
| `c-0018` | `formula` | fitted |
| `c-0019` | `formula` | exact |
| `c-0020` | `formula` | exact |
| `c-0022` | `formula` | exact |
| `c-0022a` | `formula` | exact |
| `c-0025` | `formula` | exact |
| `c-0026` | `formula` | exact |
| `c-0028` | `formula` | exact |
| `c-0028a` | `formula` | exact |
| `c-0029` | `formula` | exact |
| `c-0030` | `formula` | exact |
| `c-0043` | `formula` | exact |
| `c-0046` | `formula` | exact |
| `c-0048` | `formula` | exact |
| `c-0055` | `formula` | exact |
| `c-0057` | `formula` | exact |
| `c-0057a` | `formula` | exact |
| `c-0057b` | `formula` | exact |
| `c-0057c` | `formula` | exact |
| `c-0058` | `formula` | exact |
| `c-0058a` | `formula` | exact |
| `c-0059` | `formula` | exact |
| `c-0060` | `formula` | exact |
| `c-0061` | `formula` | exact |
| `c-0062` | `formula` | exact |
| `c-0063` | `formula` | exact |
| `c-0064` | `formula` | exact |
| `c-0065` | `formula` | exact |
| `c-0066` | `formula` | exact |
| `c-0067` | `formula` | exact |
| `c-0068` | `formula` | exact |
| `c-0069` | `formula` | exact |
| `c-0071` | `formula` | exact |
| `c-0072` | `formula` | exact |
| `c-0073` | `formula` | exact |
| `c-0074` | `formula` | exact |
| `c-0075` | `formula` | exact |
| `c-0077` | `formula` | exact |
| `c-0078` | `formula` | exact |
| `c-0084` | `formula` | exact |
| `c-0085` | `formula` | exact |
| `c-0086` | `formula` | exact |
| `c-0087` | `formula` | exact |
| `c-0091` | `formula` | exact |
| `c-0092` | `formula` | exact |
| `c-0093` | `formula` | exact |
| `c-0101` | `formula` | exact |
| `c-0134` | `formula` | fitted |
| `c-0261` | `formula` | exact |
| `c-0269` | `formula` | sampled |
| `c-0270` | `formula` | fitted |
| `c-0271` | `formula` | fitted |
| `c-0333` | `formula` | fitted |
| `c-0334` | `formula` | fitted |
| `c-0335` | `formula` | fitted |
| `c-0336` | `formula` | fitted |
| `c-0337` | `formula` | fitted |
| `c-0338` | `formula` | fitted |
| `c-0340` | `formula` | fitted |
| `c-0341` | `formula` | fitted |
| `c-0342` | `formula` | fitted |
| `c-0346` | `formula` | fitted |
| `c-0349` | `formula` | fitted |
| `c-0350` | `formula` | fitted |
| `c-0351` | `formula` | fitted |
| `c-0355` | `formula` | fitted |
| `c-0358` | `formula` | fitted |
| `c-0359` | `formula` | fitted |
| `c-0360` | `formula` | fitted |
| `c-0364` | `formula` | fitted |
| `c-0366` | `formula` | fitted |
| `c-0367` | `formula` | fitted |
| `c-0368` | `formula` | fitted |
| `c-0369` | `formula` | fitted |
| `c-0373` | `formula` | fitted |
| `c-0376` | `formula` | fitted |
| `c-0377` | `formula` | fitted |
| `c-0378` | `formula` | fitted |
| `c-0379` | `formula` | fitted |
| `c-0380` | `formula` | fitted |
| `c-0381` | `formula` | fitted |
| `c-0383` | `formula` | fitted |
| `c-0386` | `formula` | fitted |
| `c-0389` | `formula` | fitted |
| `c-0390` | `formula` | fitted |
| `c-0391` | `formula` | fitted |
| `c-0392` | `formula` | fitted |
| `c-0396` | `formula` | fitted |
| `fig13` | `formula` | exact |
| `fig14` | `formula` |  |
| `fig21` | `formula` | exact |
| `fig4` | `formula` | exact |
| `fig47` | `formula` | exact |
| `fig48` | `formula` | exact |
| `fig49` | `formula` | exact |
| `fig50` | `formula` | exact |
| `fig50b` | `formula` | exact |
| `fig50c` | `formula` | exact |
| `fig51` | `formula` | exact |
| `fig52` | `formula` | exact |
| `fig53` | `formula` | exact |
| `fig54` | `formula` | exact |
| `fig55` | `formula` | exact |
| `fig57` | `formula` | exact |
| `fig6` | `formula` | exact |
| `fig8` | `formula` | exact |
| `fig9` | `formula` | exact |
| `g3pair` | `formula` | exact |
| `mixed14` | `formula` | exact |
| `t35` | `formula` | exact |
| `t47` | `formula` | exact |
| `t6g` | `formula` | exact |
