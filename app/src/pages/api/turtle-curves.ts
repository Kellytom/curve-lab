// GET  /api/turtle-curves — list saved turtle-curve records.
// POST /api/turtle-curves — validate and save one numbered turtle script.
// DELETE /api/turtle-curves?uid=... — remove a saved turtle-curve record.

import type { APIRoute } from "astro";
import { prisma } from "../../lib/db.js";
import { buildTurtle, turtleRecordPayload } from "../../lib/turtle-path.ts";
import { parseRational } from "../../lib/turtle-commands.ts";

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

const parseJson = <T>(text: string | null, fallback: T): T => {
  if (!text) return fallback;
  try {
    return JSON.parse(text) as T;
  } catch {
    return fallback;
  }
};

const recordOut = (row: {
  uid: string;
  name: string;
  sourceSentence: string | null;
  script: string;
  commands: string;
  highLevel: string;
  companions: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}) => {
  const commands = parseJson<{ lines?: unknown[]; tableVersion?: string }>(row.commands, {});
  const companions = parseJson<Record<string, unknown> | null>(row.companions, null);
  return {
    format: "curve-lab.turtle-curve/1",
    uid: row.uid,
    name: row.name,
    sourceSentence: row.sourceSentence,
    script: row.script,
    tableVersion: commands.tableVersion ?? "turtle-tables/1",
    lines: commands.lines ?? [],
    highLevel: parseJson<unknown>(row.highLevel, null),
    companions,
    varietyFit:
      companions && companions.familyId
        ? {
            familyId: companions.familyId,
            familyName: companions.familyName,
            formula: companions.formula,
            formulaWithParams: companions.formulaWithParams,
            params: companions.params,
            residual: companions.residual,
            maxDropSlope: companions.maxDropSlope,
            leftWidth: companions.leftWidth,
            rightWidth: companions.rightWidth,
            leftParams: companions.leftParams,
            rightParams: companions.rightParams,
            leftFormulaWithParams: companions.leftFormulaWithParams,
            rightFormulaWithParams: companions.rightFormulaWithParams,
          }
        : null,
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
};

export const GET: APIRoute = async () => {
  try {
    const rows = await prisma.turtleCurve.findMany({ orderBy: { uid: "asc" } });
    return json({ format: "curve-lab.turtle-curve-list/1", rows: rows.map(recordOut) });
  } catch (error) {
    return json({ error: String((error as Error).message || error) }, 500);
  }
};

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const script = String(body.script ?? "");
    const name = String(body.name ?? "").trim();
    if (!script.trim()) return json({ error: "script is empty" }, 422);
    if (!name) return json({ error: "name is required" }, 422);
    const widthText = body.width == null || body.width === "" ? undefined : String(body.width);
    let width;
    try {
      width = widthText ? parseRational(widthText) : undefined;
    } catch {
      return json({ error: `cannot read width "${widthText}"` }, 422);
    }
    const readSideWidth = (value: unknown, name: string): number | undefined | Response => {
      if (value == null || value === "") return undefined;
      const number = Number(value);
      if (!Number.isFinite(number) || number < 0) {
        return json({ error: `${name} must be a non-negative number` }, 422);
      }
      return number;
    };
    const leftWidth = readSideWidth(body.leftWidth, "leftWidth");
    if (leftWidth instanceof Response) return leftWidth;
    const rightWidth = readSideWidth(body.rightWidth, "rightWidth");
    if (rightWidth instanceof Response) return rightWidth;
    const result = buildTurtle(script, { width, leftWidth, rightWidth });
    const payload = turtleRecordPayload(result, {
      script,
      sourceSentence: String(body.sourceSentence ?? ""),
    });
    if (!result.ok) {
      return json({ error: "invalid turtle script", ...payload }, 422);
    }
    let uid = String(body.uid ?? "").trim();
    if (!uid) {
      const existing = (await prisma.turtleCurve.findMany({ select: { uid: true } })) as Array<{
        uid: string;
      }>;
      const prefix = "study-variety-turtle-";
      const numbers = existing
        .map((row: { uid: string }) =>
          row.uid.startsWith(prefix) ? Number(row.uid.slice(prefix.length)) : NaN,
        )
        .filter((value: number) => Number.isInteger(value));
      const next = (numbers.length ? Math.max(...numbers) : 0) + 1;
      uid = `${prefix}${String(next).padStart(4, "0")}`;
    }
    const data = {
      name,
      sourceSentence: String(body.sourceSentence ?? "") || null,
      script,
      commands: JSON.stringify({ tableVersion: result.tableVersion, lines: result.lines }),
      highLevel: JSON.stringify(payload.highLevel),
      companions: JSON.stringify(payload.companions),
      status: "in-progress",
    };
    const row = await prisma.turtleCurve.upsert({
      where: { uid },
      create: { uid, ...data },
      update: data,
    });
    return json(recordOut(row));
  } catch (error) {
    return json({ error: String((error as Error).message || error) }, 400);
  }
};

export const DELETE: APIRoute = async ({ url }) => {
  try {
    const uid = String(url.searchParams.get("uid") ?? "").trim();
    if (!uid) return json({ error: "uid is required" }, 422);
    await prisma.turtleCurve.delete({ where: { uid } });
    return json({ deleted: uid });
  } catch (error) {
    return json({ error: String((error as Error).message || error) }, 404);
  }
};
