"""Write the engine parity fixtures: the Python chains, for the TypeScript twin.

    .venv/bin/python scripts/engine-fixtures.py

Each fixture is a design and the numbers the Python engine (with the compiled
Clothoids backend) reads back from it. `tests/js/engine.test.ts` builds the same
designs in `app/src/lib/engine.ts` and compares — so the port is measured
against the library, not against itself.
"""
from __future__ import annotations

import json
import math
import pathlib

from curve_lab import engine, presets
from curve_lab.model import Design, Segment

OUT = pathlib.Path(__file__).resolve().parent.parent / "tests" / "js" / "fixtures" / "engine-parity.json"

CASES: list[tuple[str, Design]] = [
    ("half turn", Design(segments=[Segment(kappa0=0.0, kd=1.0, length=2.0)])),
    ("linear curvature", Design(segments=[Segment(kappa0=0.004, kd=0.002, length=25.0)])),
    (
        "straight at an angle",
        Design(
            segments=[Segment(kappa0=0.0, kd=0.0, length=10.0)],
            anchor={"x": 2.0, "y": 3.0, "angle": math.pi / 2},
        ),
    ),
    (
        "corner",
        Design(
            segments=[
                Segment(kd=0.0, length=10.0, kappa0=0.0),
                Segment(kd=0.0, length=10.0, kappa0=0.0, corner=math.pi / 2),
            ]
        ),
    ),
    (
        "explicit mismatch",
        Design(
            segments=[
                Segment(kappa0=0.0, kd=0.01, length=10.0),
                Segment(kappa0=0.0, kd=0.0, length=5.0),
            ]
        ),
    ),
    ("bracket", presets.get("bracket")),
]


def fixture(name: str, design: Design) -> dict:
    chain = engine.build(design)
    stations = [chain.length * k / 8 for k in range(9)]
    return {
        "name": name,
        "design": json.loads(design.to_json()),
        "length": chain.length,
        "length_multiples": [[s, chain.length * s] for s in (0.0, 0.25, 0.5, 1.0, 1.25)],
        "stations": [
            {
                "s": s,
                "point": list(chain.point(s)),
                "tangent": chain.tangent(s),
                "kappa": chain.kappa(s),
            }
            for s in stations
        ],
        "joins": chain.joins,
        # Infinity is not JSON; a straight chain has no radius, written as None
        "report": {
            k: (None if isinstance(v, float) and not math.isfinite(v) else v)
            for k, v in engine.report(chain).items()
            if k != "backend"
        },
    }


def main() -> None:
    payload = {
        "note": "Written by scripts/engine-fixtures.py from curve_lab/engine.py and the compiled backend.",
        "cases": [fixture(name, design) for name, design in CASES],
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, indent=2) + "\n")
    print(f"{len(payload['cases'])} cases -> {OUT}")


if __name__ == "__main__":
    main()
