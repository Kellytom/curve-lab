/**
 * photo-rename.ts — apply the naming plan to the archive, and hand back one
 * old-path → new-path map so every index is rewritten from the same truth.
 *
 * The plan (`photo-reduced/naming-plan.csv`) was written by `photo-naming.ts` and
 * renames nothing. This module is the half that moves the bytes. It keeps three
 * rules, each because the archive is the record:
 *
 *   - **A name is one file's.** Two rows that would land on the same name (APFS is
 *     case-insensitive too) get `-2`, `-3`, in plan order, so nothing is lost and a
 *     re-run proposes the same names.
 *   - **A file that keeps its name keeps it.** An unchanged file holds its name, so
 *     a renamed neighbour can never take it.
 *   - **Move in two phases.** A name can be another row's source (a swap); every
 *     file goes to a temporary name first, so no rename can clobber a file that has
 *     not moved yet.
 *
 * The sidecar travels the same way: `name.png.tags.json` is renamed with its file,
 * so the tag stays beside the picture it describes.
 */

import { existsSync, renameSync } from "node:fs";
import path from "node:path";

export type PlanRow = {
  keptPath: string;
  currentName: string;
  bestAlbum: string;
  originalName: string;
  proposedName: string;
  aliases: number;
};

/** One quoted CSV line, with `""` as the escaped quote. */
export function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        quoted = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ",") {
      cells.push(cell);
      cell = "";
    } else {
      cell += ch;
    }
  }
  cells.push(cell);
  return cells;
}

/** The plan's six columns, by the header it wrote. A row with no proposal is dropped. */
export function parsePlanCsv(text: string): PlanRow[] {
  const lines = text.split("\n").filter((line) => line.trim());
  const rows: PlanRow[] = [];
  for (const line of lines.slice(1)) {
    const [keptPath, currentName, bestAlbum, originalName, proposedName, aliases] = parseCsvLine(line);
    if (!keptPath || !proposedName) continue;
    rows.push({
      keptPath,
      currentName,
      bestAlbum,
      originalName: originalName ?? "",
      proposedName,
      aliases: Number(aliases) || 1,
    });
  }
  return rows;
}

/** The path a row asks for: the same folder, the proposed filename. */
export function proposedPath(row: PlanRow): string {
  return path.posix.join(path.posix.dirname(row.keptPath), row.proposedName);
}

/** The tag sidecar that sits beside a file. */
export function sidecarOf(relPath: string): string {
  return `${relPath}.tags.json`;
}

export type Move = {
  from: string;
  to: string;
  /** 0 when the proposal was free; 2, 3, … when it had to be made unique. */
  suffix: number;
};

export type MovePlan = {
  moves: Move[];
  unchanged: PlanRow[];
  /** Rows whose proposal differs only by case from their own name — a rename on APFS. */
  caseOnly: number;
};

const keyOf = (relPath: string) => relPath.toLowerCase();

/**
 * Decide every target before touching the disk, so a collision is a number in the
 * report and never a clobbered file.
 */
export function planMoves(rows: PlanRow[]): MovePlan {
  const taken = new Set<string>();
  const unchanged: PlanRow[] = [];
  for (const row of rows) {
    if (row.proposedName === row.currentName) {
      unchanged.push(row);
      taken.add(keyOf(proposedPath(row)));
    }
  }

  const moves: Move[] = [];
  let caseOnly = 0;
  for (const row of rows) {
    if (row.proposedName === row.currentName) continue;
    const dir = path.posix.dirname(row.keptPath);
    const ext = path.posix.extname(row.proposedName);
    const stem = row.proposedName.slice(0, row.proposedName.length - ext.length);
    let candidate = path.posix.join(dir, row.proposedName);
    let suffix = 0;
    while (taken.has(keyOf(candidate))) {
      suffix = suffix === 0 ? 2 : suffix + 1;
      candidate = path.posix.join(dir, `${stem}-${suffix}${ext}`);
    }
    if (keyOf(candidate) === keyOf(row.keptPath)) caseOnly += 1;
    taken.add(keyOf(candidate));
    moves.push({ from: row.keptPath, to: candidate, suffix });
  }
  return { moves, unchanged, caseOnly };
}

export type ApplyResult = {
  applied: Move[];
  /** Rows whose file was not on disk: already renamed, or never written. */
  skipped: string[];
  /** Every old path that moved, so the indexes can be rewritten in one pass. */
  pathMap: Map<string, string>;
};

/**
 * Rename every move in two phases: `from` → a temporary name, then → `to`. The
 * sidecar follows its file. Existing files that the plan did not name are never
 * overwritten: a clash gets `-2`, `-3`, … on the final name.
 */
export function applyMoves(
  moves: Move[],
  options: { root: string; rename?: (from: string, to: string) => void } = { root: "." },
): ApplyResult {
  const root = options.root;
  const rename = options.rename ?? renameSync;
  const applied: Move[] = [];
  const skipped: string[] = [];
  const pathMap = new Map<string, string>();
  const staged: { move: Move; tmp: string }[] = [];

  for (const move of moves) {
    const from = path.join(root, move.from);
    if (!existsSync(from)) {
      skipped.push(move.from);
      continue;
    }
    const tmp = `${from}.__nametmp`;
    rename(from, tmp);
    if (existsSync(path.join(root, sidecarOf(move.from)))) {
      rename(path.join(root, sidecarOf(move.from)), path.join(root, sidecarOf(`${move.from}.__nametmp`)));
    }
    staged.push({ move, tmp });
  }

  for (const { move, tmp } of staged) {
    const ext = path.posix.extname(move.to);
    const stem = move.to.slice(0, move.to.length - ext.length);
    let to = move.to;
    let n = 1;
    while (existsSync(path.join(root, to))) {
      n += 1;
      to = `${stem}-${n}${ext}`;
    }
    rename(tmp, path.join(root, to));
    const tmpSidecar = path.join(root, sidecarOf(`${move.from}.__nametmp`));
    if (existsSync(tmpSidecar)) rename(tmpSidecar, path.join(root, sidecarOf(to)));
    pathMap.set(move.from, to);
    applied.push({ from: move.from, to, suffix: Math.max(move.suffix, n > 1 ? n : 0) });
  }

  return { applied, skipped, pathMap };
}
