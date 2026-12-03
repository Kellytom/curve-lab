// POST /api/curve-status — keep, suppress or reject a curve, without deleting it.
//
//   { uids: ["c-0289", …], status: "suppressed" | "kept" | "rejected" }
//
// The operator, 2026-12-01: "make a suppress button, indicating the curve might be ok, but
// we are not going to pursue it." So suppressing is a status on the row: the curve keeps its
// uid, its plate, its formula and its place in the seed, and every list that asks isKept
// leaves it out. Restoring is the same call with "kept".
//
// The status lives on Curve (the row every reader already joins), so one write and one
// export are the whole job.

import { z } from "zod";
import { prisma } from "../../lib/db.js";
import { exportTable } from "../../lib/data-export.js";

const Uid = z
  .string()
  .regex(/^[a-z0-9-]+$/)
  .max(40);
const Payload = z
  .object({
    uid: Uid.optional(),
    uids: z.array(Uid).min(1).max(400).optional(),
    status: z.enum(["kept", "suppressed", "rejected"]),
  })
  .refine((value) => value.uid || value.uids?.length, { message: "give uid or uids" });

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

export const POST = async ({ request }) => {
  let body;
  try {
    body = Payload.parse(await request.json());
  } catch (error) {
    return json({ error: `not saved: ${String(error.message || error)}` }, 400);
  }
  const list = body.uids?.length ? body.uids : [body.uid];
  try {
    const result = await prisma.curve.updateMany({
      where: { uid: { in: list } },
      data: { status: body.status },
    });
    let warning;
    try {
      await exportTable("curves");
    } catch (error) {
      warning = `status saved, but the JSON copy is stale: ${String(error.message || error)}`;
    }
    return json({ status: body.status, changed: result.count, warning });
  } catch (error) {
    return json({ error: `not saved: ${String(error.message || error)}` }, 500);
  }
};
