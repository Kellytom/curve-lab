"""The importer reads the lab's wrapper as well as the bare record.

The lab writes `curve-lab.quintic-lab/1` — the shared record inside, beside the view and
the formula. The extension must open both shapes; a wrong format still refuses.
"""

import json
import tempfile
import unittest
from pathlib import Path

from inkscape.quintic_sheet import load_sheet

RECORD = {
    "format": "curve-lab.quintic/1",
    "degree": 5,
    "axes": {"x": "right", "y": "up", "units": "1/74649600", "extent": [0, 100, 0, 100]},
    "count": 1,
    "curves": [{
        "uid": "q6-lab-draft",
        "group": "math",
        "family": "sandbox",
        "name": "draft",
        "closed": False,
        "spans": [{
            "uid": "q6-lab-draft:0",
            "kind": "quintic",
            "points": [[0, 0], [10, 30], [20, 40], [30, 40], [40, 30], [50, 0]],
            "weights": None,
            "frame": {"start": {"p": [0, 0], "tangent": [10, 30], "kappa": None, "rate": None},
                      "end": {"p": [50, 0], "tangent": [10, 30], "kappa": None, "rate": None}},
        }],
        "joins": [],
    }],
}


class LoadSheetTest(unittest.TestCase):
    def write(self, document):
        handle = tempfile.NamedTemporaryFile("w", suffix=".json", delete=False)
        json.dump(document, handle)
        handle.close()
        return handle.name

    def test_the_bare_record_still_loads(self):
        self.assertEqual(load_sheet(self.write(RECORD))["format"], "curve-lab.quintic/1")

    def test_the_lab_wrapper_loads_its_record(self):
        wrapper = {"format": "curve-lab.quintic-lab/1", "record": RECORD, "view": {}, "formula": None}
        document = load_sheet(self.write(wrapper))
        self.assertEqual(document["format"], "curve-lab.quintic/1")
        self.assertEqual(document["curves"][0]["uid"], "q6-lab-draft")

    def test_a_wrong_format_is_refused(self):
        with self.assertRaises(ValueError):
            load_sheet(self.write({"format": "something/else"}))


if __name__ == "__main__":
    unittest.main()
