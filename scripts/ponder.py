"""Ponder — reason one question to a clear solution, then hand it to Dev.

The operator, 2026-11-30: "something we will call /ponder which iterates through
the memory / think / sharpen and / reflect until the solution is clear.... then we
can act."

Ponder writes no code and does no work. It keeps the question, the rounds, the
evidence and the falsifier in `state/PONDER-int.md`, so a session ending mid-thought
loses nothing.

    .venv/bin/python scripts/ponder.py start "the best way to find interesting curves"
    .venv/bin/python scripts/ponder.py round "<what this round settled>"
    .venv/bin/python scripts/ponder.py status
    .venv/bin/python scripts/ponder.py close "<the solution>" "<what would prove it wrong>"
    .venv/bin/python scripts/ponder.py check
"""

from __future__ import annotations

import argparse
import re
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STATE = ROOT / "state" / "PONDER-int.md"
QUEUE = ROOT / "state" / "DEV-QUEUE-int.md"
ARCHIVE = ROOT / "state" / "PONDER-ARCHIVE-int.md"
MAX_ROUNDS = 5


def rel(path: Path) -> str:
    try:
        return str(path.relative_to(ROOT))
    except ValueError:
        return str(path)


def now() -> str:
    return datetime.now().strftime("%Y-%m-%d %H:%M")


STOP_WORDS = {
    "a", "an", "the", "is", "are", "was", "what", "who", "how", "why", "should", "we",
    "i", "you", "in", "of", "to", "and", "for", "do", "does", "it", "be", "one",
}


def slug(question: str) -> str:
    """A few meaningful words from the question, so the id can be read aloud."""
    words = re.findall(r"[a-z0-9]+", question.lower())
    keep = [word for word in words if word not in STOP_WORDS][:5] or words[:5]
    return "-".join(keep)[:48].strip("-") or "question"


def make_id(question: str) -> str:
    """P-YYYYMMDD-slug, with -2, -3 when the same question is pondered again."""
    base = f"P-{datetime.now():%Y%m%d}-{slug(question)}"
    seen = read() + (ARCHIVE.read_text(encoding="utf-8") if ARCHIVE.exists() else "")
    ident, tail = base, 2
    while f"**Id:** {ident}" in seen:
        ident, tail = f"{base}-{tail}", tail + 1
    return ident


def ids() -> list[tuple[str, str, str]]:
    """Every ponder id on record: (id, status, question), current first."""
    out = []
    for source in (read(), ARCHIVE.read_text(encoding="utf-8") if ARCHIVE.exists() else ""):
        for block in re.split(r"\n---\n|^# PONDER-int", source, flags=re.M):
            ident = re.search(r"^\*\*Id:\*\* (\S+)", block, re.M)
            ask = re.search(r"^\*\*Question:\*\* (.+)$", block, re.M)
            phase = re.search(r"^\*\*Status:\*\* (\S+)", block, re.M)
            if ident and ask:
                out.append((ident.group(1), phase.group(1) if phase else "?", ask.group(1)))
    return out


def read() -> str:
    return STATE.read_text(encoding="utf-8") if STATE.exists() else ""


def field(name: str) -> str:
    match = re.search(rf"^\*\*{name}:\*\* (.+)$", read(), re.M)
    return match.group(1).strip() if match else ""


def is_open() -> bool:
    return field("Status") == "open"


def start(question: str) -> int:
    question = " ".join(question.split())
    if not question:
        print('ponder: give the question, e.g. start "the best way to find interesting curves"')
        return 1
    if is_open():
        print(f"ponder: already open — {field('Question')}")
        print("close it first, or take another round on it")
        return 1
    if STATE.exists():
        keep = read().rstrip("\n")
        head = (
            ""
            if ARCHIVE.exists()
            else "# PONDER-ARCHIVE-int — questions set aside or answered before\n"
        )
        with ARCHIVE.open("a", encoding="utf-8") as out:
            out.write(head + "\n---\n\n" + keep + "\n")
        print(f"parked question kept in {rel(ARCHIVE)}")
    STATE.write_text(
        "# PONDER-int — one question, reasoned to a clear solution\n\n"
        f"**Id:** {make_id(question)}\n"
        f"**Question:** {question}\n"
        f"**Asked:** {now()}\n"
        "**Round:** 0\n"
        "**Status:** open\n"
        "**Solution:** —\n\n"
        "## Rounds\n\n"
        "## Evidence\n",
        encoding="utf-8",
    )
    print(f"ponder: open · {field('Id')} · {question}")
    print("round 1 asks: what does the memory already say, and where is it silent?")
    return 0


def add_round(finding: str) -> int:
    if not is_open():
        print("ponder: no open question; run start first")
        return 1
    number = int(field("Round") or 0) + 1
    if number > MAX_ROUNDS:
        print(f"ponder: {MAX_ROUNDS} rounds is the bound — close it, or narrow the question")
        return 1
    finding = " ".join(finding.split()) or "nothing new"
    text = read()
    text = re.sub(r"^\*\*Round:\*\* .+$", f"**Round:** {number}", text, count=1, flags=re.M)
    block = f"\n### Round {number} — {now()}\n\n- {finding}\n"
    text = text.replace("## Evidence", block.rstrip("\n") + "\n\n## Evidence", 1)
    STATE.write_text(text, encoding="utf-8")
    print(f"ponder: round {number} recorded")
    print(
        "next: what is still unclear, who could prove it wrong, and is the solution one sentence yet?"
    )
    return 0


def refine(path_text: str, what: str) -> int:
    """Ponder may sharpen the prose that holds the answer; it may not touch code.

    Operator, 2026-11-30: "pondering touches md files before an action, so yes a
    paragraph can be refined". A refined file is recorded in the ponder's evidence,
    so the writing is as traceable as the reasoning.
    """
    if not is_open():
        print("ponder: no open question; a refinement belongs to one")
        return 1
    target = (ROOT / path_text).resolve()
    try:
        target.relative_to(ROOT)
    except ValueError:
        print("ponder: the file must be inside the repository")
        return 1
    if target.suffix not in {".md"}:
        print("ponder: only markdown is refined here; code belongs to /dev")
        return 1
    if not target.exists():
        print(f"ponder: no file {path_text}")
        return 1
    what = " ".join(what.split()) or "refined"
    text = read()
    line = f"- refined `{rel(target)}`: {what} — {now()}\n"
    text = text.replace("## Evidence", "## Evidence\n\n" + line.rstrip("\n") + "\n", 1)
    STATE.write_text(text, encoding="utf-8")
    print(f"ponder: refined {rel(target)} · {what}")
    return 0


def park(note: str) -> int:
    """Set an open question aside without pretending it was answered.

    Operator changes direction mid-question. Closing it would be a lie (no solution)
    and leaving it open would block the next one, so the honest third state is parked:
    still on record, still resumable, not blocking.
    """
    if not is_open():
        print("ponder: no open question to park")
        return 1
    note = " ".join(note.split()) or "set aside"
    text = read().replace("**Status:** open", "**Status:** parked", 1)
    text = text.rstrip("\n") + f"\n\n## Parked — {now()}\n\n- {note}\n"
    STATE.write_text(text, encoding="utf-8")
    print(f"ponder: parked · {field('Question')}")
    print(f"note: {note}")
    return 0


def close(solution: str, falsifier: str) -> int:
    if not is_open():
        print("ponder: no open question")
        return 1
    solution, falsifier = " ".join(solution.split()), " ".join(falsifier.split())
    if not solution or not falsifier:
        print("ponder: a solution needs a falsifier — the test that would prove it wrong")
        return 1
    if int(field("Round") or 0) == 0:
        print("ponder: no rounds yet; a solution with no reasoning behind it is a guess")
        return 1
    text = read()
    text = text.replace("**Status:** open", "**Status:** clear")
    text = re.sub(r"^\*\*Solution:\*\* .+$", f"**Solution:** {solution}", text, count=1, flags=re.M)
    text = (
        text.rstrip("\n")
        + f"\n\n## Closed — {now()}\n\n- **Solution:** {solution}\n- **Falsifier:** {falsifier}\n"
    )
    STATE.write_text(text, encoding="utf-8")
    in_queue = QUEUE.exists() and solution[:40] in QUEUE.read_text(encoding="utf-8")
    print(f"ponder: clear · {solution}")
    print(f"falsifier: {falsifier}")
    print(
        "hand it to Dev: "
        + (
            "a queue row already names it"
            if in_queue
            else 'scripts/dev.py queue "<the first action>" "<its proof>" ponder'
        )
    )
    return 0


def status() -> int:
    if not STATE.exists():
        print("ponder: no question yet")
        return 0
    print(f"ponder · {field('Id') or 'no id'} · {field('Status')} · round {field('Round') or 0}")
    print(f"question: {field('Question')}")
    if field("Status") == "clear":
        print(f"solution: {field('Solution')}")
    elif field("Status") == "parked":
        print('state: parked; resume with `ponder.py start "<the same question>"`')
    return 0


def check() -> int:
    if not STATE.exists():
        print("ok: no ponder question on record")
        return 0
    text = read()
    problems = []
    if field("Status") not in {"open", "clear", "parked"}:
        problems.append("status must be open, clear or parked")
    if not field("Question"):
        problems.append("the question is missing")
    if not re.fullmatch(r"P-\d{8}-[a-z0-9-]+(-\d+)?", field("Id") or ""):
        problems.append(f"the id is missing or malformed: {field('Id')!r}")
    if int(field("Round") or 0) > MAX_ROUNDS:
        problems.append(f"more than {MAX_ROUNDS} rounds")
    for path_text in re.findall(r"^- refined `([^`]+)`", text, re.M):
        if Path(path_text).suffix != ".md":
            problems.append(f"refined {path_text}, which is not markdown")
        if not (ROOT / path_text).exists():
            problems.append(f"refined {path_text}, which does not exist")
    if field("Status") == "clear":
        if not field("Solution") or field("Solution") == "—":
            problems.append("clear, but no solution is written")
        if "Falsifier:" not in text:
            problems.append("clear, but no falsifier is written")
    if problems:
        for one in problems:
            print(f"ponder: {one}")
        return 1
    print(f"ok: ponder {field('Status')} after {field('Round') or 0} rounds")
    return 0


def cmd_list() -> int:
    rows = ids()
    if not rows:
        print("ponder: no ids on record")
        return 0
    for ident, phase, ask in rows:
        print(f"{ident} · {phase} · {ask[:70]}")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(add_help=True)
    sub = parser.add_subparsers(dest="job", required=True)
    s = sub.add_parser("start")
    s.add_argument("question", nargs="+")
    r = sub.add_parser("round")
    r.add_argument("finding", nargs="+")
    f = sub.add_parser("refine")
    f.add_argument("path")
    f.add_argument("what", nargs="+")
    pk = sub.add_parser("park")
    pk.add_argument("note", nargs="+")
    c = sub.add_parser("close")
    c.add_argument("solution", nargs="+")
    c.add_argument("--falsifier", required=True)
    sub.add_parser("status")
    sub.add_parser("list")
    sub.add_parser("check")
    args = parser.parse_args()

    if args.job == "start":
        return start(" ".join(args.question))
    if args.job == "round":
        return add_round(" ".join(args.finding))
    if args.job == "refine":
        return refine(args.path, " ".join(args.what))
    if args.job == "park":
        return park(" ".join(args.note))
    if args.job == "close":
        return close(" ".join(args.solution), args.falsifier)
    if args.job == "list":
        return cmd_list()
    if args.job == "status":
        return status()
    return check()


if __name__ == "__main__":
    sys.exit(main())
