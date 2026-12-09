// SPEED ROWS ARE THE DERIVATIVE, NOT THE CURVE (operator, 2026-12-08; AGENTS.md THE SECOND RULE).
// A curve is x(t), y(t) and an origin; speedX/speedY are its derivative. This file reads
// them only as derivative data. Read them to derive the formula (integrating is exact) and never as the curve itself.
// GET /api/curve/<uid> — one curve's drawing data, for the live tuning lab.
//
// Only what a drawing needs travels: the two speed rows, or the stored points and their
// kind (`path` is spine-only, `polyline` takes the plate's rail branch).

import { readFile } from "node:fs/promises";
import path from "node:path";
import { repoRoot } from "../../../lib/gallery.js";

const UID = /^[a-z0-9-]{1,40}$/;

export const GET = async ({ params }) => {
  const uid = params.uid || "";
  if (!UID.test(uid)) return new Response("bad uid\n", { status: 400 });

  const file = path.join(repoRoot(), "workbench", "curve-registry.json");
  const registry = JSON.parse(await readFile(file, "utf8"));
  const record = (registry.curves || []).find((row) => row.uid === uid);
  if (!record) return new Response("no such curve\n", { status: 404 });

  return new Response(JSON.stringify({
    uid: record.uid,
    name: record.name,
    speedX: record.speedX || [],
    speedY: record.speedY || [],
    path: record.path || null,
    kind: record.kind || null,
    // the exact object a lab record keeps: its ten points, in their own units
    params: record.params || null,
  }), {
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
};
