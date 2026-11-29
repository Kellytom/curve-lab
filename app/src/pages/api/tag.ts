// POST /api/tag  { src, tag, on }
//
// Toggle one tag on one photograph. The sidecar beside the file is the record:
// `~/Pictures/photo-reduced/<album>/<file>.tags.json`. The static site reads the
// index rebuilt from those sidecars, so a tag travels with the picture.
//
// The page is /tag. This endpoint exists because a browser cannot write a file.

import type { APIRoute } from "astro";
import { toggleTag } from "../../lib/photo-tags.ts";

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = (await request.json().catch(() => ({}))) as { src?: string; tag?: string; on?: boolean };
    const src = String(body.src ?? "");
    const tag = String(body.tag ?? "");
    if (!src || !tag) return json({ error: "src and tag are required" }, 400);
    const tags = toggleTag(src, tag, Boolean(body.on));
    return json({ src, tags });
  } catch (error) {
    return json({ error: (error as Error).message }, 400);
  }
};
