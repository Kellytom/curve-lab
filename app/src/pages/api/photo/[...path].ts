// GET /api/photo/<album>/<file>
//
// Serve one picture from the public tier at ~/Pictures/photo-public. The folder is
// outside the app, and Vite will not follow a symlink out of its root, so the bytes
// come through here: one route, a path guard, an immutable cache header.
import type { APIRoute } from "astro";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

const ROOT = path.join(homedir(), "Pictures", "photo-public");
const TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".heic": "image/heic",
};

export const prerender = false;

export const GET: APIRoute = ({ params }) => {
  const rel = decodeURIComponent(params.path ?? "");
  const full = path.join(ROOT, rel);
  const inside = path.resolve(full).startsWith(path.resolve(ROOT) + path.sep);
  if (!inside || !existsSync(full)) return new Response("not found", { status: 404 });
  const type = TYPES[path.extname(full).toLowerCase()] ?? "application/octet-stream";
  return new Response(readFileSync(full), {
    headers: { "content-type": type, "cache-control": "public, max-age=31536000, immutable" },
  });
};
