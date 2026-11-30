// GET  /api/chosen — the curves marked "chosen", from workbench/chosen.json.
// POST /api/chosen — one click flips one curve: { uid, name }.
//
// The logic is src/lib/chosen.ts so a Next or Hono route can reuse it. The file
// is the record, so a click survives a reload and a script can read the picks.

import { readChosen, toggleChosen } from "../../lib/chosen.ts";
import { repoRoot } from "../../lib/gallery.js";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

export const GET = async () => {
  try {
    return json({ format: "chosen/1", curves: readChosen(repoRoot()) });
  } catch (error) {
    return json({ error: String((error as Error).message || error) }, 500);
  }
};

export const POST = async ({ request }: { request: Request }) => {
  try {
    const payload = await request.json();
    const result = toggleChosen(repoRoot(), String(payload.uid || ""), String(payload.name || ""));
    return json({ format: "chosen/1", ...result });
  } catch (error) {
    const typed = error as Error & { status?: number };
    return json({ error: String(typed.message || typed) }, typed.status || 400);
  }
};
