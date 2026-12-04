// POST /api/rotator-lab — save a lettered chain as one record.
//
//   { rings: [[[x, y], …], …], latticeRings: […], chain: [ { uid, name, turn, mode,
//     reverse, orientation } ], lattice: "square", repeats: 4, angle: 90,
//     scale: 1, closed: true, name: "wave-chain", base: "c-0022k", … }
//
// To the standard in state/DESK-STANDARD-int.md: the name is a key and a collision
// is refused with its owner named; the uid is minted beside the parent; the registry
// seed, the database rows and the exports are written once, and a failure puts the
// seed back and removes the rows it made. The plan itself is pure and lives in
// lib/rotator-record.ts, so the rules can be tested without a server.

import { spawn } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { prisma } from "../../lib/db.js";
import { exportTable } from "../../lib/data-export.js";
import { planRotator, type ChainEntry, type RotatorPlanInput } from "../../lib/rotator-record.ts";
import type { Point } from "../../lib/rotator.ts";

const ROOT = path.resolve(import.meta.dirname, "..", "..", "..", "..");
const REGISTRY = path.join(ROOT, "workbench", "curve-registry.json");
const BACKUP = path.join(ROOT, "state", "backups", "curve-registry.backup.json");

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

type Body = {
  rings?: Point[][];
  latticeRings?: Point[][];
  chain?: ChainEntry[];
  lattice?: string;
  repeats?: number;
  angle?: number;
  scale?: number;
  closed?: boolean;
  name?: string;
  base?: string;
  baseName?: string;
  /** Test the plan and return the record without writing anything. */
  dry?: boolean;
};

export const POST = async ({ request }: { request: Request }): Promise<Response> => {
  let raw: Body;
  try {
    raw = (await request.json()) as Body;
  } catch {
    return json({ error: "the save needs a JSON body" }, 400);
  }

  const lattice: "square" | "triangle" = raw.lattice === "triangle" ? "triangle" : "square";
  const rings = Array.isArray(raw.rings) ? raw.rings : [];
  const chain = Array.isArray(raw.chain) ? raw.chain : [];
  const base = String(raw.base || "").trim();

  try {
    const registry = JSON.parse(readFileSync(REGISTRY, "utf8")) as {
      curves: Record<string, unknown>[];
      sets?: Record<string, unknown>[];
    };
    const deskRows: { name: string }[] = await prisma.sandboxCurve.findMany().catch(() => []);

    const taken = new Map<string, { uid: string; name: string } | null>();
    for (const curve of registry.curves) {
      const uid = String(curve.uid || "");
      const labels = [curve.name, ...((curve.aliases as string[]) || [])];
      for (const label of labels) {
        const key = String(label || "")
          .trim()
          .toLowerCase();
        if (key && !taken.has(key)) taken.set(key, { uid, name: String(curve.name || "") });
      }
    }
    for (const row of deskRows) {
      const key = String(row.name || "")
        .trim()
        .toLowerCase();
      if (key && !taken.has(key)) taken.set(key, null);
    }
    const uids = new Set<string>([
      ...registry.curves.map((curve) => String(curve.uid || "")),
      ...deskRows.map((row) => String(row.name || "")),
    ]);
    const baseCurve = registry.curves.find((curve) => curve.uid === base);
    const baseName = String((baseCurve?.name as string) || raw.baseName || base);

    const plan = planRotator({
      rings,
      latticeRings: Array.isArray(raw.latticeRings) ? raw.latticeRings : undefined,
      chain,
      lattice,
      repeats: Number.isFinite(Number(raw.repeats)) ? Number(raw.repeats) : 1,
      angle: Number.isFinite(Number(raw.angle)) ? Number(raw.angle) : 0,
      scale: Number.isFinite(Number(raw.scale)) ? Number(raw.scale) : 1,
      closed: raw.closed === true,
      name: String(raw.name || ""),
      baseUid: base,
      baseName,
      taken,
      uids,
    } satisfies RotatorPlanInput);
    if (!plan.ok) return json({ error: plan.error }, plan.status);

    const { uid, name, record } = plan;
    if (raw.dry) return json({ dry: true, uid, name, base, record });
    const library = record.library as Record<string, unknown>;
    const formula = record.formula as Record<string, unknown>;

    mkdirSync(path.dirname(BACKUP), { recursive: true });
    copyFileSync(REGISTRY, BACKUP);
    registry.curves.push(library);
    registry.sets = registry.sets || [];
    registry.sets.push({
      uid: `set-${uid}`,
      name,
      inner_uid: uid,
      border_uid: uid,
      rotation: 0,
      pieces: 1,
      perSide: 9,
      importance: 0,
    });
    const temp = `${REGISTRY}.tmp`;
    writeFileSync(temp, `${JSON.stringify(registry, null, 2)}\n`);
    renameSync(temp, REGISTRY);

    let wrote = false;
    try {
      await prisma.$transaction([
        prisma.curve.create({
          data: {
            uid,
            name,
            family: "rotator",
            lists: JSON.stringify(["rotator"]),
            aliases: JSON.stringify([]),
            starred: false,
            candidate: false,
          },
        }),
        prisma.note.create({
          data: {
            uid,
            name,
            importance: 0,
            rotation: 0,
            pieces: 1,
            borderUid: null,
            perSide: 9,
            borderTurn: 0,
            offsets: 0,
            widthPct: 1,
            plus: 2,
            minus: 0,
            profile: "bow",
            formula: JSON.stringify(formula),
            originX: "0",
            originY: "0",
            midX: "0",
            midY: "0",
            params: JSON.stringify(library.params),
            grid: null,
            stationRule: null,
            algorithm: "rotator",
            conversion: JSON.stringify({
              algorithm: "rotator",
              status: "native",
              target: "path",
              formulaNext: null,
            }),
            transform: JSON.stringify(library.transform),
            note: String(library.note || ""),
            chosen: false,
          },
        }),
        prisma.curveSet.create({
          data: {
            uid: `set-${uid}`,
            name,
            innerUid: uid,
            borderUid: uid,
            rotation: 0,
            pieces: 1,
            perSide: 9,
            importance: 0,
          },
        }),
      ]);
      wrote = true;
      await exportTable("curves");
    } catch (error) {
      try {
        copyFileSync(BACKUP, REGISTRY);
      } catch {
        /* the file is reported below */
      }
      if (wrote) {
        await prisma.curveSet.deleteMany({ where: { innerUid: uid } }).catch(() => {});
        await prisma.note.deleteMany({ where: { uid } }).catch(() => {});
        await prisma.curve.deleteMany({ where: { uid } }).catch(() => {});
      }
      return json(
        { error: `could not make the new curve: ${String((error as Error).message || error)}` },
        500,
      );
    }

    // A render never blocks the save (DESK-STANDARD, rule 5).
    const cleanEnv = { ...process.env };
    delete cleanEnv.CURVE_LAB_ROOT;
    try {
      const child = spawn(process.execPath, [path.join(ROOT, "scripts", "render_saved_curve.mjs"), uid], {
        cwd: ROOT,
        detached: true,
        stdio: "ignore",
        env: cleanEnv,
      });
      child.unref();
    } catch {
      return json({ uid, name, base, url: "/rotator-lab/", warning: "the plate did not start rendering" });
    }

    return json({ uid, name, base, url: `/rotator-lab/?chain=${uid}` });
  } catch (error) {
    return json({ error: String((error as Error).message || error) }, 500);
  }
};
