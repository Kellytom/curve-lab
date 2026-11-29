"""The lab's saved file survives the extension's reader, and the y flip is lossless.

`tests/fixtures/quintic-lab-draft.json` is a real file from the lab page (buildLabFile
output, untouched). The importer must read the wrapper, find the curve by uid, and see
the same six points; `to_svg` flips y once and its inverse returns the record.
"""

import json
import unittest
from pathlib import Path

from inkscape.quintic_sheet import find_curve, load_sheet, to_svg

FIXTURE = Path(__file__).parent / "fixtures" / "quintic-lab-draft.json"


class QuinticRoundtripTest(unittest.TestCase):
    def setUp(self):
        self.wrapper = json.loads(FIXTURE.read_text())
        self.record = load_sheet(FIXTURE)
        self.curve = find_curve(self.record, self.wrapper["record"]["curves"][0]["uid"])

    def test_the_fixture_is_the_lab_wrapper(self):
        self.assertEqual(self.wrapper["format"], "curve-lab.quintic-lab/1")
        self.assertEqual(self.record["format"], "curve-lab.quintic/1")

    def test_the_importer_sees_the_same_six_points(self):
        points = self.curve["spans"][0]["points"]
        self.assertEqual(len(points), 6)
        self.assertEqual(points, self.wrapper["record"]["curves"][0]["spans"][0]["points"])
        for point in points:
            self.assertEqual(len(point), 2)
            self.assertIsInstance(point[0], int)
            self.assertIsInstance(point[1], int)

    def test_the_y_flip_is_lossless(self):
        points = [tuple(p) for p in self.curve["spans"][0]["points"]]
        flipped = to_svg(points, 1.0, (0, 0))
        back = to_svg(flipped, 1.0, (0, 0))  # the flip is its own inverse
        self.assertEqual(back, points)

    def test_the_frame_is_carried(self):
        self.assertIn("formula", self.wrapper)
        self.assertEqual(self.wrapper["formula"]["of"], "distilled")
        self.assertIn("frame", self.wrapper["formula"])

    def test_a_uid_that_is_not_there_is_named_in_the_error(self):
        with self.assertRaises(ValueError) as caught:
            find_curve(self.record, "q6-lab-missing")
        self.assertIn("q6-lab-missing", str(caught.exception))


if __name__ == "__main__":
    unittest.main()
