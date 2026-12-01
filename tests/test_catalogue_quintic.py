# The chosen catalogue curves to Bezier chains.
#
# The operator's action (2026-11-30): "build the left half — scripts/catalogue_quintic.py
# per the spec: exact conversion from the station form, the four chains by the
# Hermite rule, and workbench/quintic-from-catalogue.json in the contract shape."
#
# These tests guard the claims the build rests on:
#   - the committed record is what the script makes, so it cannot go stale;
#   - the shared contract accepts it with --strict, so Inkscape can read it;
#   - a rung at the curve's own degree reproduces the curve, not approximates it;
#   - the four rungs are built on one cut list, so their nodes are the same;
#   - a symmetric curve's chain is its own reflection;
#   - every chosen curve is accounted for, either converted or named as exponent.

from __future__ import annotations

import json
import math
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

import catalogue_quintic as cq  # noqa: E402

RECORD = ROOT / "workbench" / "quintic-from-catalogue.json"
REPORT = ROOT / "workbench" / "quintic-from-catalogue-report.json"
CONTRACT = ROOT / "scripts" / "check_quintic_contract.py"


def bernstein(points, s: float) -> tuple[float, float]:
    work = [(float(x), float(y)) for x, y in points]
    for _ in range(1, len(work)):
        work = [
            ((1 - s) * work[i][0] + s * work[i + 1][0], (1 - s) * work[i][1] + s * work[i + 1][1])
            for i in range(len(work) - 1)
        ]
    return work[0]


class CatalogueQuinticTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        # the real build, in memory: the committed files are compared with it
        cls.payload, cls.report = cq.build()
        cls.record = json.loads(RECORD.read_text())
        cls.committed_report = json.loads(REPORT.read_text())
        cls.by_uid = {one["uid"]: one for one in cls.report["curves"]}

    def test_the_committed_record_is_current(self) -> None:
        """A record that drifts from its generator is a record nobody can trust."""
        self.assertEqual(self.record, json.loads(json.dumps(self.payload)))
        self.assertEqual(self.committed_report, json.loads(json.dumps(self.report)))

    def test_the_strict_contract_passes(self) -> None:
        run = subprocess.run(
            [sys.executable, str(CONTRACT), str(RECORD), "--strict"],
            cwd=ROOT,
            capture_output=True,
            text=True,
        )
        self.assertEqual(run.returncode, 0, run.stdout + run.stderr)
        self.assertIn("curves", run.stdout)

    def test_c0022_matches_its_own_degree_to_1e_12(self) -> None:
        """`wave3` is position degree 4, so five points already reproduce it."""
        curve_uid = "c-0022"
        record = json.loads((ROOT / "workbench" / "curve-registry.json").read_text())
        source = next(one for one in record["curves"] if one["uid"] == curve_uid)
        curve = cq.curve_from_record(source)
        self.assertEqual(curve.position_degree, 4)

        entry = next(one for one in self.record["curves"] if one["uid"] == curve_uid)
        worst = 0.0
        # the committed spans do not carry their parameters, so take them from
        # the build's own cuts, which the report names
        cuts = cq.cuts_for(curve)
        for (left, right), span in zip(zip(cuts, cuts[1:]), entry["spans"]):
            h = right - left
            for i in range(21):
                s = i / 20
                x, y = bernstein(span["points"], s)
                ex, ey = curve.at(left + h * s)
                worst = max(worst, math.hypot(x - float(ex), y - float(ey)))
        self.assertLess(worst, 1e-12, f"c-0022 misses its own curve by {worst:.1e}")

    def test_c0028_and_c0072_emit_every_rung_with_shared_nodes(self) -> None:
        for uid in ("c-0028", "c-0072"):
            one = self.by_uid[uid]
            self.assertEqual(sorted(one["rungs"]), ["3", "5", "7", "9"], uid)
            shared, worst = cq.shared_nodes(one)
            self.assertTrue(shared, f"{uid} nodes differ by {worst:.1e}")
            self.assertLess(worst, 1e-12, uid)
            for rung in ("3", "5", "7", "9"):
                self.assertEqual(one["rungs"][rung]["spans"], len(one["cuts"]) - 1)

    def test_a_rung_at_the_curves_degree_is_exact(self) -> None:
        """The only exact rung is at or above the position degree, and it is exact."""
        for one in self.report["curves"]:
            if not one["whole"]:
                continue
            degree = one["positionDegree"]
            for rung in ("3", "5", "7", "9"):
                entry = one["rungs"][rung]
                if int(rung) >= degree:
                    self.assertTrue(entry["exact"], f"{one['uid']} at {rung}")
                    self.assertLess(entry["deviation"], 1e-9, f"{one['uid']} at {rung}")
                    self.assertEqual(entry["fitError"], 0, f"{one['uid']} at {rung}")
                else:
                    self.assertFalse(entry["exact"], f"{one['uid']} at {rung}")

    def test_hermite_controls_equal_the_power_to_bernstein_controls(self) -> None:
        """Two routes to the same span must agree exactly, not approximately."""
        gaps = [
            one["gapToBernstein"]
            for one in self.report["curves"]
            if one["gapToBernstein"] is not None
        ]
        self.assertEqual(len(gaps), 37)
        self.assertLessEqual(max(gaps), 1e-15)

    def test_every_symmetric_curve_mirrors(self) -> None:
        mirrored = [one for one in self.report["curves"] if one["symmetryDeviation"] is not None]
        self.assertEqual(len(mirrored), 33)
        worst = max(one["symmetryDeviation"] for one in mirrored)
        self.assertLessEqual(worst, 1e-9, f"worst mirror gap {worst:.1e}")

    def test_every_piece_runs_one_way(self) -> None:
        """A cut list that leaves a piece doubling back is the wrong cut list."""
        for one in self.report["curves"]:
            self.assertTrue(one["monotone"], one["uid"])

    def test_every_pick_is_accounted_for(self) -> None:
        counts = self.report["counts"]
        self.assertEqual(counts["chosen"], 58)
        self.assertEqual(counts["converted"] + counts["exponent"], counts["chosen"])
        self.assertEqual(counts["converted"], self.record["count"])
        self.assertEqual(counts["exponent"], 18)
        for one in self.report["paths"]:
            self.assertIn("no station form", one["reason"])

    def test_the_inkscape_side_can_read_the_record(self) -> None:
        """The extension's own reader finds a curve and flips y exactly once."""
        sys.path.insert(0, str(ROOT))
        from inkscape import quintic_sheet

        document = quintic_sheet.load_sheet(str(RECORD))
        self.assertEqual(document["format"], "curve-lab.quintic/1")
        curve = quintic_sheet.find_curve(document, "c-0022")
        points = curve["spans"][0]["points"]
        flipped = quintic_sheet.to_svg(points, 2.0, (10.0, 20.0))
        self.assertEqual(flipped[0], (10.0 + 2.0 * points[0][0], 20.0 - 2.0 * points[0][1]))
        self.assertEqual(len(curve["spans"]), 6)

    def test_the_record_carries_the_quintic_chain(self) -> None:
        self.assertEqual(self.record["format"], "curve-lab.quintic/1")
        self.assertEqual(self.record["degree"], 5)
        self.assertEqual(self.record["axes"]["y"], "up")
        self.assertEqual(self.record["count"], len(self.record["curves"]))
        for curve in self.record["curves"]:
            self.assertFalse(curve["closed"])
            for span in curve["spans"]:
                self.assertEqual(span["kind"], "quintic")
                self.assertEqual(len(span["points"]), 6)
                self.assertIsNone(span["weights"])
                points = span["points"]
                self.assertEqual(span["frame"]["start"]["p"], list(points[0]))
                self.assertEqual(span["frame"]["end"]["p"], list(points[5]))
                self.assertEqual(
                    span["frame"]["start"]["tangent"],
                    [points[1][0] - points[0][0], points[1][1] - points[0][1]],
                )
        for curve in self.record["curves"]:
            self.assertEqual(len(curve["joins"]), len(curve["spans"]) - 1)


if __name__ == "__main__":
    unittest.main()
