"""The custom slash commands must stay reconstructible.

The operator, 2026-12-01: "keep a log of custome slash commands so if they get
lost we can reconstruct them and put in the todo list to track down the bug that
is doing these bad things."

The register is generated, so these tests check the two things a generator cannot
check for itself: that every command file is a real command with a description,
and that every command is named in the register that is committed.
"""

from __future__ import annotations

import re
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PROJECT = ROOT / ".opencode" / "commands"
REGISTER = ROOT / "state" / "COMMANDS-int.md"


def paths() -> list[Path]:
    return sorted(p for p in PROJECT.glob("*.md") if p.is_file())


class CommandRegisterTest(unittest.TestCase):
    def test_every_command_has_a_closed_front_matter_description(self):
        """A formatter once ate the closing rule and the description with it."""
        for path in paths():
            text = path.read_text()
            self.assertTrue(text.startswith("---\n"), f"{path.name} does not open with ---")
            parts = text.split("---", 2)
            self.assertEqual(len(parts), 3, f"{path.name} has no closing ---")
            self.assertRegex(parts[1], r"(?m)^description:\s*\S", f"{path.name} has no description")

    def test_the_register_names_every_command(self):
        register = REGISTER.read_text()
        for path in paths():
            self.assertIn(f"`/{path.stem}`", register, f"/{path.stem} is not in the register")
            self.assertIn(path.name, register, f"{path.name} is not in the register")

    def test_the_register_has_no_command_that_does_not_exist(self):
        register = REGISTER.read_text()
        named = set(re.findall(r"^\| `/([a-z0-9-]+)`", register, re.MULTILINE))
        existing = {p.stem for p in paths()}
        self.assertEqual(named - existing, set(), "the register names a command with no file")

    def test_every_doorway_matches_its_project_copy(self):
        result = subprocess.run(
            [sys.executable, str(ROOT / "scripts" / "restore_commands.py"), "--check"],
            capture_output=True,
            text=True,
        )
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)


if __name__ == "__main__":
    unittest.main()
