// GET  /api/figure-notes — the rating and pick on every figure that is not a curve row.
// POST /api/figure-notes — merge {figures: [{id, page, title, stars?, chosen?}]}.

import { readFigureNotes, saveFigureNotes } from "../../lib/figure-notes.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

export const GET = async () => {
  try {
    return json({ format: "curve-lab.figure-notes/1", ...(await readFigureNotes()) });
  } catch (error) {
    return json({ error: String((error as Error).message || error) }, 500);
  }
};

export const POST = async ({ request }: { request: Request }) => {
  try {
    const payload = await request.json();
    const result = await saveFigureNotes(payload);
    return json(result);
  } catch (error) {
    const status = (error as { status?: number }).status || 400;
    return json({ error: String((error as Error).message || error) }, status);
  }
};
