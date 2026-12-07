// The starred curves from /exp-survey/, kept in exp/starred.json.
//
// A working page needs a place to put a choice that the next build can read, so
// the list is a file in the repo rather than browser storage. It is written by
// the local dev server; a deployed copy would need a database, and says so.
import type { APIRoute } from "astro";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { repoRoot } from "../../lib/gallery.js";

export interface StarSpec {
  uid: string;
  name: string;
  domain: [number, number];
  xRoots: number[];
  yRoots: number[];
  xT?: boolean;
  yT?: boolean;
  xLead?: number;
}

const file = path.join(repoRoot(), "exp", "starred.json");

async function read(): Promise<StarSpec[]> {
  try {
    const text = await readFile(file, "utf8");
    const parsed = JSON.parse(text);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const json = (value: unknown) =>
  new Response(JSON.stringify(value), {
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

export const GET: APIRoute = async () => json(await read());

export const POST: APIRoute = async ({ request }) => {
  let body: { item?: StarSpec; on?: boolean };
  try {
    body = await request.json();
  } catch {
    return new Response("bad json", { status: 400 });
  }
  const item = body.item;
  if (!item || typeof item.uid !== "string" || !Array.isArray(item.xRoots) || !Array.isArray(item.yRoots)) {
    return new Response("item needs uid, xRoots and yRoots", { status: 400 });
  }
  const list = await read();
  const rest = list.filter((row) => row.uid !== item.uid);
  const next = body.on ? [item, ...rest] : rest;
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(next, null, 2)}\n`);
  return json(next);
};
