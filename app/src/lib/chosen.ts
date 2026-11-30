// The operator's "chosen" mark: the curves he picked out of the starred ones.
//
// A star is a "like" — many curves have one. Chosen is the pick: the ten or so
// that go forward, and the input no loop can produce. The file is the record:
// `workbench/chosen.json`, written by `/api/chosen` and read by the plates page.
//
// Operator, 2026-11-30: "add a 'chosen' button with a special ascii mark and we
// will mark them."

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

export type Chosen = { uid: string; name: string; at: string };

const FILE = "chosen.json";
const UID = /^c-[0-9]{4}$/;

export function chosenFile(root: string): string {
  return path.join(root, "workbench", FILE);
}

export function readChosen(root: string): Chosen[] {
  const file = chosenFile(root);
  if (!existsSync(file)) return [];
  try {
    const data = JSON.parse(readFileSync(file, "utf8"));
    return Array.isArray(data.curves) ? (data.curves as Chosen[]) : [];
  } catch {
    return []; // a broken file is an empty list, not a crashed page
  }
}

export function writeChosen(root: string, curves: Chosen[]): void {
  const file = chosenFile(root);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(
    file,
    JSON.stringify(
      {
        format: "chosen/1",
        note: "The curves the operator marked ** chosen on /plates. A star is a like; chosen is the pick.",
        count: curves.length,
        curves,
      },
      null,
      1,
    ) + "\n",
    "utf8",
  );
}

// One click flips one curve. The uid is checked first, so a bad id writes nothing.
export function toggleChosen(
  root: string,
  uid: string,
  name = "",
): { curves: Chosen[]; added: boolean } {
  if (!UID.test(uid)) {
    const error = new Error(`not a curve uid: ${uid || "(empty)"}`);
    (error as Error & { status?: number }).status = 400;
    throw error;
  }
  const curves = readChosen(root);
  const at = new Date().toISOString().slice(0, 16).replace("T", " ");
  const found = curves.findIndex((one) => one.uid === uid);
  if (found >= 0) {
    curves.splice(found, 1);
    writeChosen(root, curves);
    return { curves, added: false };
  }
  curves.push({ uid, name, at });
  writeChosen(root, curves);
  return { curves, added: true };
}
