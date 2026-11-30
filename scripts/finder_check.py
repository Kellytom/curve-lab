#!/usr/bin/env python3
"""The Finder opens every window with a sidebar, a path bar and a status bar.

Operator, 2026-11-30: "please fix finder so it does not come up in photo reduced
with no side panel so i cant actually look for a folder", and then "finder is
broken". Two things were wrong, and both come back on their own:

  `defaults read com.apple.finder ShowSidebar` was **0**, so every new window had
  no side panel at all; and `~/Pictures/photo-reduced/.DS_Store` remembered a
  small frame for that folder, so the one window he wanted opened reduced.

    python3 scripts/finder_check.py          # check: exits 1 when a flag is off
    python3 scripts/finder_check.py --fix    # set the flags, drop the saved frame

`--fix` moves the saved `.DS_Store` aside (it is never deleted) and relaunches
Finder, because a running Finder keeps the old flags in memory.
"""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

# The flags that make a window usable for looking for a folder. `ShowSidebar`
# is the one that was off; the other two are what makes a path legible.
FLAGS = {
    "ShowSidebar": "true",
    "ShowPathbar": "true",
    "ShowStatusBar": "true",
}

# The folder the operator opens from the photo pipeline, and the saved frame
# that made it come up reduced.
PHOTO_DIR = Path.home() / "Pictures" / "photo-reduced"


def read(flag: str) -> str:
    result = subprocess.run(
        ["defaults", "read", "com.apple.finder", flag],
        capture_output=True,
        text=True,
    )
    return result.stdout.strip()


def write(flag: str, value: str) -> None:
    subprocess.run(["defaults", "write", "com.apple.finder", flag, "-bool", value], check=True)


def stale_frame() -> Path | None:
    """The saved window frame for the photo folder, if Finder would still use it."""
    saved = PHOTO_DIR / ".DS_Store"
    return saved if saved.exists() else None


def fix() -> int:
    for flag, value in FLAGS.items():
        write(flag, value)
    saved = stale_frame()
    if saved:
        # never delete what Finder saved: keep it beside the folder
        target = saved.with_name(".DS_Store.reduced-bak")
        saved.replace(target)
        print(f"moved {saved} to {target.name}")
    subprocess.run(["killall", "Finder"], check=False)
    print("set " + ", ".join(FLAGS) + "; Finder relaunched")
    return 0


def check() -> int:
    failures = []
    for flag in FLAGS:
        value = read(flag)
        if value != "1":
            failures.append(f"{flag} is {value or 'unset'}, want 1")
    if stale_frame() is not None:
        failures.append(f"{stale_frame()} still holds a saved frame for that folder")
    if failures:
        print("FAIL finder")
        for line in failures:
            print(f"  - {line}")
        print("  fix: python3 scripts/finder_check.py --fix")
        return 1
    print("ok  finder: sidebar, path bar and status bar on; no stale photo frame")
    return 0


if __name__ == "__main__":
    sys.exit(fix() if "--fix" in sys.argv else check())
