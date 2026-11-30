"""Dev — the loop that turns /memory, /think and /reflect into a next action.

The operator, 2026-11-30: "you should be able to combine /memory / reflect and
/ think to figure out what to do next without me telling you... Self-sustaining
development. Speed iteration success... Call this system Dev."

Read `dev/DEV.md` first. This script is the mechanical half: it reads the small
state files, chooses one action by a fixed order, and refuses to close a row
without a proof. The judgement stays with the model.

    .venv/bin/python scripts/dev.py status
    .venv/bin/python scripts/dev.py next [--brief]
    .venv/bin/python scripts/dev.py sharpen "septic math"
    .venv/bin/python scripts/dev.py queue "an action" "its proof" [source]
    .venv/bin/python scripts/dev.py tick Q-01 "<commit or file>"
    .venv/bin/python scripts/dev.py spec think      # the same words the slash command reads
    .venv/bin/python scripts/dev.py check
"""

from __future__ import annotations

import argparse
import re
import subprocess
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STATE = ROOT / "state"
QUEUE = STATE / "DEV-QUEUE-int.md"
SHARPEN = STATE / "DEV-SHARPEN-int.md"
NEXT = STATE / "DEV-NEXT-int.md"
RUN = STATE / "DEV-RUN-int.md"
PONDER = STATE / "PONDER-int.md"
LOG = STATE / "DEV-LOG-int.md"
ASKS = STATE / "ASKS-int.md"
GAPS = STATE / "MEMORY-GAPS-int.md"
BUDGET = 5
COMMANDS = ROOT / "dev" / "commands"
DOORWAYS = Path.home() / ".config" / "opencode" / "commands"

JOBS = ("memory", "reflect", "ltreflect", "think", "ponder", "dev", "sharpen", "md")
SHA = re.compile(r"\b[0-9a-f]{7,40}\b")


def rel(path: Path) -> str:
    try:
        return str(path.relative_to(ROOT))
    except ValueError:
        return str(path)


def now() -> str:
    return datetime.now().strftime("%Y-%m-%d %H:%M")


def git(*args: str) -> str:
    run = subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True)
    return run.stdout.strip()


def rows(text: str) -> list[list[str]]:
    out = []
    for line in text.splitlines():
        if not line.startswith("| "):
            continue
        cells = [c.strip() for c in re.split(r"(?<!\\)\|", line.strip().strip("|"))]
        if set(cells[0]) == {"-"} or cells[0] in {"key", "id", "when"}:
            continue
        out.append(cells)
    return out


def open_rows(path: Path, width: int) -> list[list[str]]:
    if not path.exists():
        return []
    return [
        c for c in rows(path.read_text(encoding="utf-8")) if len(c) == width and c[-1] == "open"
    ]


def open_asks() -> list[list[str]]:
    if not ASKS.exists():
        return []
    return [c for c in rows(ASKS.read_text(encoding="utf-8")) if len(c) == 6 and c[3] == "open"]


def open_gaps() -> list[str]:
    if not GAPS.exists():
        return []
    text = GAPS.read_text(encoding="utf-8")
    part = text.split("## Open", 1)
    if len(part) < 2:
        return []
    body = part[1].split("## Filled", 1)[0]
    return [line[2:].strip() for line in body.splitlines() if line.startswith("- ")]


def proof_ok(proof: str) -> bool:
    for sha in SHA.findall(proof):
        run = subprocess.run(["git", "cat-file", "-e", f"{sha}^{{commit}}"],
                             cwd=ROOT, capture_output=True)
        if run.returncode == 0:
            return True
    for token in re.findall(r"`([^`]+)`", proof):
        target = token.split()[0]
        if "/" in target and (ROOT / target).exists():
            return True
    return False


def candidates() -> list[dict[str, str]]:
    """The fixed order: sharpen, queue, ask, gap. First open row wins."""
    found = []
    for cells in open_rows(SHARPEN, 6):
        ident, area, _measure, step, proof, _status = cells
        found.append(
            {
                "id": ident,
                "action": f"{area}: {step}",
                "proof": proof,
                "source": f"sharpen {ident}",
            }
        )
    for cells in open_rows(QUEUE, 5):
        ident, action, proof, source, _status = cells
        found.append(
            {"id": ident, "action": action, "proof": proof, "source": f"queue {ident} ({source})"}
        )
    for cells in open_asks():
        number, _when, ask, _state, proof, _note = cells
        found.append(
            {
                "id": f"ask {number}",
                "action": ask.strip('"'),
                "proof": proof
                if proof not in {"", "—", "-"}
                else "a commit or file that answers it",
                "source": f"ASKS-int.md row {number}",
            }
        )
    for line in open_gaps():
        found.append(
            {
                "id": "gap",
                "action": line,
                "proof": "the guard the gap names",
                "source": "MEMORY-GAPS-int.md open",
            }
        )
    return found


def write_next(chosen: dict[str, str] | None, by: str = "scripts/dev.py next") -> None:
    if chosen is None:
        body = (
            "# DEV-NEXT-int — the one action\n\n"
            f"**Chosen:** {now()}, by `{by}`\n\n"
            "Nothing is open: the sharpen register, the queue, the asks and the gaps\n"
            "are all closed. That is the moment to run `/think` on a new area, or ask\n"
            "the operator what to sharpen next.\n"
        )
    else:
        body = (
            "# DEV-NEXT-int — the one action\n\n"
            f"**Chosen:** {now()}, by `{by}`\n"
            f"**From:** {chosen['source']}\n"
            f"**Id:** {chosen['id']}\n\n"
            f"**Action:** {chosen['action']}\n\n"
            f"**Proves:** {chosen['proof']}\n\n"
            "**Then:** run the action, stop at its proof, `scripts/dev.py tick "
            f'"{chosen["id"]}" "<commit or file>"`, then `/reflect`.\n'
        )
    NEXT.write_text(body, encoding="utf-8")


def append_log(ident: str, cycle: str, did: str, proof: str) -> None:
    text = (
        LOG.read_text(encoding="utf-8")
        if LOG.exists()
        else (
            "# DEV-LOG-int — every Dev cycle, newest first\n\n"
            "| when | id | cycle | did | proof |\n|---|---|---|---|---|\n"
        )
    )
    row = f"| {now()} | {ident} | {cycle} | {did.replace('|', chr(92) + '|')} | {proof} |\n"
    lines = text.rstrip("\n").splitlines()
    head = lines[:6]
    rest = lines[6:]
    LOG.write_text("\n".join(head + [row.rstrip("\n")] + rest) + "\n", encoding="utf-8")


def set_status(path: Path, ident: str, status: str, width: int) -> bool:
    text = path.read_text(encoding="utf-8")
    out, changed = [], False
    for line in text.splitlines():
        if line.startswith("| ") and line.split("|")[1].strip() == ident:
            cells = [c.strip() for c in re.split(r"(?<!\\)\|", line.strip().strip("|"))]
            if len(cells) == width:
                cells[-1] = status
                line = "| " + " | ".join(cells) + " |"
                changed = True
        out.append(line)
    if changed:
        path.write_text("\n".join(out) + "\n", encoding="utf-8")
    return changed


def next_id(path: Path, prefix: str) -> str:
    if not path.exists():
        return f"{prefix}-01"
    numbers = [int(m) for m in re.findall(rf"{prefix}-(\d+)", path.read_text(encoding="utf-8"))]
    return f"{prefix}-{max(numbers, default=0) + 1:02d}"



def ponder_gate() -> tuple[bool, str]:
    """Nothing is acted on before it is pondered: a clear ponder, or no action.

    Operator, 2026-11-30: "they both should be pondered befor any action". A lookup
    is allowed to close in one round with the memory's answer; what is not allowed
    is acting on a question that is still open, or on no question at all.
    """
    if not PONDER.exists():
        return False, "no ponder on record"
    text = PONDER.read_text(encoding="utf-8")

    def grab(key: str) -> str:
        match = re.search(rf"^\*\*{key}:\*\* (.+)$", text, re.M)
        return match.group(1).strip() if match else ""

    question = grab("Question")
    if grab("Status") != "clear":
        return False, f'ponder round {grab("Round") or "?"} still open: {question}'
    if not grab("Solution") or grab("Solution") == "—":
        return False, f"ponder says clear but holds no solution: {question}"
    return True, f"ponder clear: {question}"


def run_state() -> dict[str, object] | None:
    if not RUN.exists():
        return None
    text = RUN.read_text(encoding="utf-8")

    def grab(key: str) -> str:
        match = re.search(rf"^\*\*{key}:\*\* (.+)$", text, re.M)
        return match.group(1).strip() if match else ""

    ticked = grab("Ticked").split("\n")[0] or "0"
    budget = grab("Budget").split()[0] if grab("Budget") else str(BUDGET)
    return {"run": int(re.sub(r"\D", "", grab("Run")) or 0), "ticked": int(re.sub(r"\D", "", ticked) or 0),
            "budget": int(re.sub(r"\D", "", budget) or BUDGET), "status": grab("Status")}


def start_run(number: int) -> None:
    RUN.write_text(
        "# DEV-RUN-int — the current run\n\n"
        f"**Run:** {number}\n"
        f"**Started:** {now()}\n"
        f"**Budget:** {BUDGET} actions\n"
        "**Ticked:** 0\n"
        "**Status:** open\n\n"
        "## What this run did\n\n"
        "## Sharpen candidates for the next run\n",
        encoding="utf-8",
    )


def add_to_run(section: str, line: str) -> None:
    if not RUN.exists():
        return
    text = RUN.read_text(encoding="utf-8")
    head = f"## {section}"
    if head not in text:
        return
    before, after = text.split(head, 1)
    text = f"{before}{head}\n{line}{after}"
    RUN.write_text(text, encoding="utf-8")


def set_run(key: str, value: str) -> None:
    if not RUN.exists():
        return
    text = RUN.read_text(encoding="utf-8")
    text = re.sub(rf"^\*\*{key}:\*\* .+$", f"**{key}:** {value}", text, count=1, flags=re.M)
    RUN.write_text(text, encoding="utf-8")


def sharpen_candidates() -> list[str]:
    """Three areas the last run suggests, taken from the files, never invented."""
    out = []
    for cells in open_rows(SHARPEN, 6):
        if "not yet measured" in cells[2]:
            out.append(f"sharpen:{cells[1]} — the measure is not written yet ({cells[0]})")
    for line in open_gaps():
        quoted = re.search(r'"([^"]+)"', line)
        if quoted:
            out.append(f'sharpen:{quoted.group(1)} — an open gap asks it')
    for cells in open_rows(QUEUE, 5):
        if len(out) >= 3:
            break
        out.append(f"sharpen:{cells[1][:60]} — queued from {cells[3]}")
    return out[:3]


def finish_run() -> None:
    state = run_state()
    if not state or state["status"] == "done":
        return
    set_run("Status", "done")
    for line in sharpen_candidates():
        add_to_run("Sharpen candidates for the next run", f"- {line}\n")
    append_log(f"run {state['run']}", "ended",
               f"{state['ticked']} of {state['budget']} actions", "-")


def cmd_status() -> int:
    chosen = candidates()
    print(f"Dev status · {now()}")
    state = run_state()
    if state:
        print(f'run {state["run"]} · {state["status"]} · {state["ticked"]} of {state["budget"]} actions')
    else:
        print("run · none yet; the first `next` starts run 1")
    if NEXT.exists():
        text = NEXT.read_text(encoding="utf-8")
        action = re.search(r"^\*\*Action:\*\* (.+)$", text, re.M)
        source = re.search(r"^\*\*From:\*\* (.+)$", text, re.M)
        if action:
            print(f"next · {source.group(1) if source else '?'} · {action.group(1)}")
        else:
            print("next · nothing chosen (run dev.py next)")
    for cells in open_rows(SHARPEN, 6):
        print(f"sharpen · {cells[0]} · {cells[1]} · {cells[3]}")
    queue = open_rows(QUEUE, 5)
    print(
        f"queue · {len(queue)} open"
        + (f" · first {queue[0][0]}: {queue[0][1][:80]}" if queue else "")
    )
    print(f"asks · {len(open_asks())} open · gaps · {len(open_gaps())} open")
    ponder = STATE / "PONDER-int.md"
    if ponder.exists():
        text = ponder.read_text(encoding="utf-8")
        question = re.search(r"^\*\*Question:\*\* (.+)$", text, re.M)
        phase = re.search(r"^\*\*Status:\*\* (.+)$", text, re.M)
        rounds = re.search(r"^\*\*Round:\*\* (.+)$", text, re.M)
        if question:
            print(f"ponder · {phase.group(1) if phase else '?'} · round {rounds.group(1) if rounds else '0'}"
                  f" · {question.group(1)[:70]}")
    if LOG.exists():
        body = [c for c in rows(LOG.read_text(encoding="utf-8")) if len(c) == 5]
        if body:
            print(f"last cycle · {body[0][0]} · {body[0][1]} · {body[0][2]}")
    open_gate, why = ponder_gate()
    print(f"gate · {'open' if open_gate else 'blocked'} · {why}")
    print(f"candidates · {len(chosen)}")
    return 0


def cmd_next(brief: bool) -> int:
    open_gate, why = ponder_gate()
    if not open_gate:
        print(f"dev: blocked — {why}")
        print("run /ponder first; a lookup may close in one round with the memory's answer")
        return 1
    state = run_state()
    if state and state["status"] == "done":
        print(f'run {state["run"]} is done. Sharpen one of these, then run again:')
        for line in sharpen_candidates():
            print(f"  {line}")
        return 0
    if state is None:
        start_run(1)
        print("run 1 started")
    chosen = candidates()
    pick = chosen[0] if chosen else None
    write_next(pick)
    if pick is None:
        finish_run()
        print("dev: nothing is open; the run is done. Sharpen an area, then run again:")
        for line in sharpen_candidates():
            print(f"  {line}")
        return 0
    append_log(pick["id"], "chose", pick["action"], pick["source"])
    add_to_run("What this run did", f'- chose {pick["id"]}: {pick["action"][:100]}\n')
    if brief:
        print(f"{pick['id']} · {pick['action']} — proves: {pick['proof']}")
    else:
        print(f"chosen {pick['id']} from {pick['source']}")
        print(f"action: {pick['action']}")
        print(f"proves: {pick['proof']}")
        print(f"wrote: {rel(NEXT)}")
    return 0


def cmd_sharpen(area: str) -> int:
    area = " ".join(area.split())
    if not area:
        print('dev: a sharpen row needs an area, for example sharpen "septic math"')
        return 1
    for cells in open_rows(SHARPEN, 6):
        if cells[1].strip().lower() == area.lower():
            state = run_state()
            number = (int(state["run"]) + 1) if state else 1
            finish_run()
            start_run(number)
            print(f"{cells[0]} · {area} is already open; run {number} starts with it")
            return 0
    ident = next_id(SHARPEN, "SH")
    if not SHARPEN.exists():
        SHARPEN.write_text(
            "# DEV-SHARPEN-int\n\n| id | area | measure | next step | proof | status |\n"
            "|---|---|---|---|---|---|\n",
            encoding="utf-8",
        )
    text = SHARPEN.read_text(encoding="utf-8").rstrip("\n")
    row = (
        f"| {ident} | {area} | not yet measured | find the measure, then the first step | "
        f"`{rel(SHARPEN)}` | open |"
    )
    SHARPEN.write_text(text + "\n" + row + "\n", encoding="utf-8")
    state = run_state()
    number = (int(state["run"]) + 1) if state else 1
    finish_run()
    start_run(number)
    print(f"{ident} · {area} · open; run {number} starts with it")
    return 0


def cmd_queue(action: str, proof: str, source: str) -> int:
    ident = next_id(QUEUE, "Q")
    text = QUEUE.read_text(encoding="utf-8").rstrip("\n")
    row = f"| {ident} | {action} | {proof} | {source} | open |"
    QUEUE.write_text(text + "\n" + row + "\n", encoding="utf-8")
    print(f"{ident} · {action}")
    return 0


def cmd_do(words: str, proof: str, anyway: bool) -> int:
    """The operator said "do that": take his sentence as the row and the choice.

    /dev chooses by rank; this chooses by him. Both leave the same row, the same
    tick and the same proof, so an instruction in the chat is as checkable as one
    from the queue.
    """
    words = " ".join(words.split())
    open_gate, why = ponder_gate()
    if not open_gate and not anyway:
        print(f"dev: blocked — {why}")
        print('ponder the sentence first (one round may suffice), then run it again')
        print("if the operator explicitly overrules the gate, add --anyway")
        return 1
    if not words:
        print('dev: give the instruction, e.g. dev.py do "add the cusp count to the ranking"')
        return 1
    ident = next_id(QUEUE, "Q")
    row = f"| {ident} | {words} | {proof} | operator, {now()} | open |"
    QUEUE.write_text(QUEUE.read_text(encoding="utf-8").rstrip("\n") + "\n" + row + "\n", encoding="utf-8")
    if run_state() is None:
        start_run(1)
    chosen = {"id": ident, "action": words, "proof": proof, "source": f"operator, {now()}"}
    write_next(chosen, by="scripts/dev.py do")
    append_log(ident, "chose", words, f"operator, {now()}")
    add_to_run("What this run did", f"- chose {ident} on the operator's words\n")
    print(f"{ident} · {words}")
    print(f"proves: {proof}")
    print(f"wrote: {rel(NEXT)}")
    return 0


def cmd_tick(ident: str, proof: str) -> int:
    width, path = (6, SHARPEN) if ident.startswith("SH-") else (5, QUEUE)
    if not path.exists() or not set_status(path, ident, "done", width):
        print(f"dev: no open row {ident} in {rel(path)}")
        return 1
    if not proof_ok(proof):
        set_status(path, ident, "open", width)
        print(f"dev: {ident} needs a commit hash or a path that exists; got {proof!r}")
        print("the row is still open")
        return 1
    append_log(ident, "done", f"closed {ident}", proof)
    state = run_state()
    if state:
        ticked = int(state["ticked"]) + 1
        set_run("Ticked", str(ticked))
        add_to_run("What this run did", f"- closed {ident} with {proof}\n")
        print(f"{ident} closed with {proof} · run {state['run']} {ticked} of {state['budget']}")
        if ticked >= int(state["budget"]):
            finish_run()
            print("run complete. Read the report, sharpen, and run again:")
            for line in sharpen_candidates():
                print(f"  {line}")
    else:
        print(f"{ident} closed with {proof}")
    return 0


def cmd_end() -> int:
    state = run_state()
    if not state:
        print("dev: no run to end")
        return 0
    if state["status"] == "done":
        print(f'run {state["run"]} is already done')
        return 0
    finish_run()
    print(f'run {state["run"]} ended after {state["ticked"]} of {state["budget"]} actions')
    for line in sharpen_candidates():
        print(f"  {line}")
    return 0


def cmd_spec(job: str) -> int:
    path = COMMANDS / f"{job}.md"
    if not path.exists():
        print(f"dev: no job {job}; one of {', '.join(JOBS)}")
        return 1
    print(path.read_text(encoding="utf-8"))
    return 0


def cmd_check() -> int:
    problems = []
    for job in JOBS:
        home = COMMANDS / f"{job}.md"
        if not home.exists():
            problems.append(f"dev/commands/{job}.md is missing")
        stub = ROOT / ".opencode" / "commands" / f"{job}.md"
        if not stub.exists():
            problems.append(f".opencode/commands/{job}.md is missing")
        elif f"dev/commands/{job}.md" not in stub.read_text(encoding="utf-8"):
            problems.append(f".opencode/commands/{job}.md does not point at dev/commands/{job}.md")
        doorway = DOORWAYS / f"{job}.md"
        if not doorway.exists():
            print(f"note: doorway {doorway} is absent on this machine")
        elif f"dev/commands/{job}.md" not in doorway.read_text(encoding="utf-8"):
            problems.append(f"doorway {doorway} does not point at dev/commands/{job}.md")
    ids = [c[0] for c in rows(SHARPEN.read_text(encoding="utf-8")) if c] if SHARPEN.exists() else []
    ids += [c[0] for c in rows(QUEUE.read_text(encoding="utf-8")) if c] if QUEUE.exists() else []
    if len(ids) != len(set(ids)):
        problems.append("DEV-SHARPEN-int.md and DEV-QUEUE-int.md share an id")
    if NEXT.exists():
        text = NEXT.read_text(encoding="utf-8")
        chosen = re.search(r"^\*\*Id:\*\* (.+)$", text, re.M)
        if chosen and chosen.group(1) not in ids:
            problems.append(f"DEV-NEXT-int.md names {chosen.group(1)}, which is not a row")
    if problems:
        for one in problems:
            print(f"dev: {one}")
        return 1
    print(f"ok: {len(JOBS)} jobs, one stub each, ids unique, next names a real row")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(add_help=True)
    sub = parser.add_subparsers(dest="job", required=True)
    sub.add_parser("status")
    nxt = sub.add_parser("next")
    nxt.add_argument("--brief", action="store_true")
    sh = sub.add_parser("sharpen")
    sh.add_argument("area", nargs="+")
    q = sub.add_parser("queue")
    q.add_argument("action")
    q.add_argument("proof")
    q.add_argument("source", nargs="?", default="dev")
    t = sub.add_parser("tick")
    t.add_argument("id")
    t.add_argument("proof")
    s = sub.add_parser("spec")
    s.add_argument("name", choices=list(JOBS))
    do = sub.add_parser("do")
    do.add_argument("words", nargs="+")
    do.add_argument("proof", nargs="?", default="the operator's own words in the chat")
    do.add_argument("--anyway", action="store_true", help="the operator overruled the gate")
    sub.add_parser("end")
    sub.add_parser("check")
    args = parser.parse_args()

    if args.job == "status":
        return cmd_status()
    if args.job == "next":
        return cmd_next(args.brief)
    if args.job == "sharpen":
        return cmd_sharpen(" ".join(args.area))
    if args.job == "queue":
        return cmd_queue(args.action, args.proof, args.source)
    if args.job == "tick":
        return cmd_tick(args.id, args.proof)
    if args.job == "do":
        return cmd_do(" ".join(args.words), args.proof, args.anyway)
    if args.job == "end":
        return cmd_end()
    if args.job == "spec":
        return cmd_spec(args.name)
    return cmd_check()


if __name__ == "__main__":
    sys.exit(main())
