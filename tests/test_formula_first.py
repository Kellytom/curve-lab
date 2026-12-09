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

    def test_the_rule_stands_at_the_top_of_both_files_a_session_reads_first(self):
        # the copies exist because the rule was forgotten twice; a copy without a check drifts, so
        # the head of AGENTS.md and both ends of LTMemory-int.md are asserted, not hoped for
        agents = (ROOT / "AGENTS.md").read_text(encoding="utf-8")
        self.assertIn("THE SECOND RULE", agents, "AGENTS.md lost THE SECOND RULE")
        self.assertIn("are its **derivative**", agents, "AGENTS.md lost the derivative sentence")
        memory = (ROOT / "LTMemory-int.md").read_text(encoding="utf-8")
        head, _, tail = memory.partition("## Read in this order")
        self.assertIn("We work from the formulae, not from the speed curves", head, "LTMemory head lost the rule")
        self.assertIn("the formula is the curve; the speed curve is not", tail, "LTMemory foot lost the rule")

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
