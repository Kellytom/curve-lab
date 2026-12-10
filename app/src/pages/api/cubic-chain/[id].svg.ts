// GET /api/cubic-chain/<id>.svg — one exported chain, as the SVG file Inkscape opens.
//
// The exports live in out/chebyshev/ at the repo root, outside the app, so they are
// read from disk rather than copied into public/. The id is checked before it reaches
// the filesystem, and the resolved path must stay inside that folder.

import { readFile } from "node:fs/promises";
import path from "node:path";
import { repoRoot } from "../../../lib/gallery.js";

const DIR = "out/chebyshev";
const ID = /^[a-z0-9][a-z0-9-]*$/;

export const GET = async ({ params }: { params: { id?: string } }) => {
  const id = params.id;
  if (!ID.test(id || "")) {
    return new Response("bad export id\n", { status: 400 });
  }
  const dir = path.join(repoRoot(), DIR);
  const file = path.resolve(dir, `${id}.svg`);
  if (path.dirname(file) !== path.resolve(dir)) {
    return new Response("bad export id\n", { status: 400 });
  }
  try {
    const source = await readFile(file, "utf8");
    const withEffect = source.replace(/<path /g, '<path vector-effect="non-scaling-stroke" ');
    return new Response(withEffect, {
      status: 200,
      headers: {
        "content-type": "image/svg+xml",
        "cache-control": "public, max-age=60",
      },
    });
  } catch {
    return new Response("no such export\n", { status: 404 });
  }
};
