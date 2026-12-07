// The curves saved on /exp-drive/, kept in exp/driven.json.
//
// A desk needs a place to put a curve that the next build can read, so the list
// is a file in the repo rather than browser storage. Written by the local dev
// server; a deployed copy would need a database, and says so.
import type { APIRoute } from "astro";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { repoRoot } from "../../lib/gallery.js";

export interface Driven {
  uid: string;
  name: string;
  roots: string;
  amp: number;
  p: string[];
  pName: string;
  degree: number;
  crossings: number;
  net: number;
  total: number;
  speed: number;
  /** the swing-target range over which the curve reads well, when known */
  swingMin?: number;
  swingMax?: number;
  savedAt: string;
}

const file = path.join(repoRoot(), "exp", "driven.json");

const json = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

async function read(): Promise<Driven[]> {
  try {
    const text = await readFile(file, "utf8");
    const parsed = JSON.parse(text);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function slug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
}

export const GET: APIRoute = async () => json(await read());

export const POST: APIRoute = async ({ request }) => {
  let body: Partial<Driven>;
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad json" }, 400);
  }
  const name = String(body.name ?? "").trim();
  if (!name) return json({ error: "give the curve a name" }, 400);
  const roots = String(body.roots ?? "").trim();
  if (!roots) return json({ error: "give at least one flat spot" }, 400);
  const amp = Number(body.amp);
  if (!Number.isFinite(amp) || amp <= 0) return json({ error: "amplitude must be a positive number" }, 400);
  const pRows = Array.isArray(body.p) && body.p.length ? body.p.map(String) : ["1"];

  const list = await read();
  if (list.some((row) => row.name.toLowerCase() === name.toLowerCase())) {
    return json({ error: `a curve called ${name} is already saved` }, 409);
  }

  const record: Driven = {
    uid: `${slug(name) || "curve"}-${list.length + 1}`,
    name,
    roots,
    amp,
    p: pRows,
    pName: String(body.pName ?? "constant 1"),
    degree: Number(body.degree ?? 0),
    crossings: Number(body.crossings ?? 0),
    net: Number(body.net ?? 0),
    total: Number(body.total ?? 0),
    speed: Number(body.speed ?? 0),
    savedAt: new Date().toISOString(),
  };

  const next = [record, ...list];
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(next, null, 2)}\n`);
  return json(record, 201);
};

export const PATCH: APIRoute = async ({ request }) => {
  let body: { uid?: string; swingMin?: number; swingMax?: number };
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad json" }, 400);
  }
  const uid = String(body.uid ?? "");
  const min = Number(body.swingMin);
  const max = Number(body.swingMax);
  if (!uid) return json({ error: "uid is required" }, 400);
  if (!Number.isFinite(min) || !Number.isFinite(max) || min > max) {
    return json({ error: "give a range with the low end first" }, 400);
  }
  const list = await read();
  const at = list.findIndex((row) => row.uid === uid);
  if (at < 0) return json({ error: "no such curve" }, 404);
  list[at] = { ...list[at], swingMin: min, swingMax: max };
  await writeFile(file, `${JSON.stringify(list, null, 2)}\n`);
  return json(list[at]);
};

export const DELETE: APIRoute = async ({ request }) => {
  const uid = new URL(request.url).searchParams.get("uid");
  if (!uid) return json({ error: "uid is required" }, 400);
  const list = await read();
  const next = list.filter((row) => row.uid !== uid);
  if (next.length === list.length) return json({ error: "no such curve" }, 404);
  await writeFile(file, `${JSON.stringify(next, null, 2)}\n`);
  return json({ removed: uid, count: next.length });
};
