// POST /api/tag  { src, tag?, on?, tags?, name? }
//
// Two shapes:
//   { src, tag, on }            toggle one tag
//   { src, tags: [...], name }  set the whole set and the display name
//
// The sidecar beside the picture is the record, and the same words are written to
// the macOS Finder tag attribute so the operator can filter in Finder without this
// page. The file itself keeps its machine name; `name` is the human one and the
// site shows it.

import type { APIRoute } from "astro";
import { setTags, tagsOf, toggleTag } from "../../lib/photo-tags.ts";

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      src?: string;
      tag?: string;
      on?: boolean;
      tags?: string[];
      name?: string;
    };
    const src = String(body.src ?? "");
    if (!src) return json({ error: "src is required" }, 400);

    if (Array.isArray(body.tags)) {
      const tags = setTags(src, body.tags, body.name);
      return json({ src, tags, name: body.name ?? "" });
    }

    const tag = String(body.tag ?? "");
    if (!tag) return json({ error: "tag or tags is required" }, 400);
    const tags = toggleTag(src, tag, Boolean(body.on));
    return json({ src, tags, all: tagsOf(src) });
  } catch (error) {
    return json({ error: (error as Error).message }, 400);
  }
};
