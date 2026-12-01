"""The `/think` twins obey the page rule too.

The operator pointed at `mem-refl-think/001-finding-curves.html` as the example
(2026-11-30, with THE FIRST RULE quoted above it): the page carried a 65ch column
inside the half-inch margin and had no type control. The twins are generated, so
the check is on the generator's output, not on one page edited by hand.

    .venv/bin/python -m unittest tests.test_doc_twins
"""

from __future__ import annotations

import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FOLDER = ROOT / "mem-refl-think"


class DocTwinTest(unittest.TestCase):
    def test_the_twins_are_current(self):
        """The HTML beside each markdown is what the generator writes today."""
        result = subprocess.run(
            [sys.executable, str(ROOT / "scripts" / "mem_refl_think.py"), "--check"],
            capture_output=True,
            text=True,
        )
        self.assertEqual(0, result.returncode, result.stdout + result.stderr)

    def test_every_twin_obeys_the_page_rule(self):
        """Half an inch, no inner column, and the three type buttons."""
        pages = sorted(FOLDER.glob("*.html"))
        self.assertTrue(pages, "no twins to check")
        for page in pages:
            text = page.read_text(encoding="utf-8")
            with self.subTest(page=page.name):
                self.assertIn(
                    "max(12px, 3.125vw)",
                    text,
                    "the margin is not the viewport fraction",
                )
                self.assertNotIn(
                    "max-width: 65ch",
                    text,
                    "a 65ch column inside the margin is a second margin",
                )
                self.assertEqual(2, text.count("data-type-step="), "two step buttons")
                self.assertEqual(
                    1, text.count("data-type-reset data-type-readout"), "one reset button"
                )


if __name__ == "__main__":
    unittest.main()
