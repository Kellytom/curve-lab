"""The memory may not mention the speed rows without saying what they are not.

The operator, 2026-12-08: "root out the problem!!! if we have to root out all mention of speed
curves from memory we will have to do that!!!!" The rule is checked by a command, not remembered:
`scripts/check_formula_first.py` fails when a memory file mentions `speedX`/`speedY` without the
warning that they are the curve's derivative.
"""

import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PYTHON = Path(sys.executable)


class FormulaFirstTest(unittest.TestCase):
    def test_no_memory_file_teaches_the_rows_as_the_curve(self):
        result = subprocess.run(
            [str(PYTHON), "scripts/check_formula_first.py"],
            cwd=ROOT,
            capture_output=True,
            text=True,
        )
        self.assertEqual(
            result.returncode,
            0,
            "a memory file mentions the speed rows without the warning:\n" + result.stdout,
        )

    def test_every_code_file_that_reads_the_rows_says_what_they_are(self):
        result = subprocess.run(
            [str(PYTHON), "scripts/comment_derivative.py"],
            cwd=ROOT,
            capture_output=True,
            text=True,
        )
        self.assertEqual(
            result.returncode,
            0,
            "a code file reads speedX/speedY without the derivative comment:\n" + result.stdout,
        )


if __name__ == "__main__":
    unittest.main()
