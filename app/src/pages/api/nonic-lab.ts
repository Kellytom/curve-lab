// POST /api/nonic-lab — save the nonic lab's ten points as a new curve.
//
//   { points: [[x, y], …], name: "wave3-nonic", base: "c-0022" }
//
// To the standard in state/DESK-STANDARD-int.md: the name is a key and a collision
// is refused with its owner named; the uid is minted beside the parent; the registry
// seed, the database rows and the exports are written once, and a failure puts the
// seed back and removes the rows it made. The plan itself is pure and lives in
// lib/nonic-record.ts, so the rules can be tested without a server.

import { spawn } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { prisma } from "../../lib/db.js";
import { exportTable } from "../../lib/data-export.js";
import { planNonic, type Point, type Taken } from "../../lib/nonic-record.ts";

const ROOT = path.resolve(import.meta.dirname, "..", "..", "..", "..");
const REGISTRY = path.join(ROOT, "workbench", "curve-registry.json");
const BACKUP = path.join(ROOT, "state", "backups", "curve-registry.backup.json");

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

export const POST = async ({ request }: { request: Request }): Promise<Response> => {
  let raw: {
    points?: Point[];
    name?: string;
    base?: string;
    baseName?: string;
    original?: Point[];
    regular?: Record<string, unknown>;
    transform?: Record<string, unknown>;
    lattice?: string;
  };
  try {
    raw = (await request.json()) as typeof raw;
  } catch {
    return json({ error: "the save needs a JSON body" }, 400);
  }
  const points = Array.isArray(raw.points) ? raw.points : [];
  const base = String(raw.base || "").trim();

  try {
    const registry = JSON.parse(readFileSync(REGISTRY, "utf8")) as {
      curves: Record<string, unknown>[];
      sets?: Record<string, unknown>[];
    };
    const deskRows: { name: string }[] = await prisma.sandboxCurve.findMany().catch(() => []);

    const taken: Taken = new Map();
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

    const plan = planNonic({
      points,
      name: String(raw.name || ""),
      baseUid: base,
      baseName,
      original: Array.isArray(raw.original) ? raw.original : undefined,
      regular: raw.regular && typeof raw.regular === "object" ? raw.regular : undefined,
      transform: raw.transform && typeof raw.transform === "object" ? raw.transform : undefined,
      lattice: raw.lattice === "triangle" ? "triangle" : undefined,
      taken,
      uids,
    });
    if (!plan.ok) return json({ error: plan.error }, plan.status);

    const { uid, name, record } = plan;
    const library = record.library as Record<string, unknown>;
    const formula = record.formula as Record<string, unknown>;

    mkdirSync(path.dirname(BACKUP), { recursive: true });
    copyFileSync(REGISTRY, BACKUP);
    registry.curves.push(library);
    // the seed keeps one set per record, as every other writer does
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
            family: "nonic",
            lists: JSON.stringify(["nonic"]),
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
            widthPct: 1.5,
            plus: 2.5,
            minus: 0.1,
            profile: "bow",
            formula: JSON.stringify(formula),
            originX: String((formula.origin as string[])[0]),
            originY: String((formula.origin as string[])[1]),
            // the offset is the middle: centred + offset = plain (DESK-STANDARD, rule 4)
            midX: String((formula.offset as string[])[0]),
            midY: String((formula.offset as string[])[1]),
            params: JSON.stringify(library.params),
            grid: null,
            stationRule: null,
            algorithm: "nonic",
            // the slot every record reserves (register row 71): what it is, and where
            // it would go next if it were converted to another format
            conversion: JSON.stringify({
              algorithm: "nonic",
              status: "native",
              target: "nonic",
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

    // A render never blocks the save (DESK-STANDARD, rule 5): the plate and the figure
    // are a detached child; the record is already written and the reply does not wait.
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
      return json({ uid, name, base, url: `/nonic-lab/?uid=${uid}`, warning: "the plate did not start rendering" });
    }

    return json({ uid, name, base, url: `/nonic-lab/?uid=${uid}` });
  } catch (error) {
    return json({ error: String((error as Error).message || error) }, 500);
  }
};
