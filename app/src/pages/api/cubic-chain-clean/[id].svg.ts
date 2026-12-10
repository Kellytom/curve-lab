// GET /api/cubic-chain-clean/<id>.svg — the curve only, for Inkscape.
//
// The simple set's file carries the previous chain as a second path
// (<path class="chain-underlay" stroke="#0000ff">). This route serves the same file with that
// path removed on the fly, so it is always current after a re-export and needs no second
// folder. The red refactored curve is page-only and never in the file.

import { readFile } from "node:fs/promises";
import path from "node:path";
import { repoRoot } from "../../../lib/gallery.js";

const DIR = "out/chebyshev-simple";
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
    const clean = source
      .replace(/\s*<path class="chain-underlay"[\s\S]*?\/>/g, "")
      .replace(/<path /g, '<path vector-effect="non-scaling-stroke" ');
    return new Response(clean, {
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
