/**
 * app/src/lib/vine-gallery.ts — the deterministic variety gallery and repair pass.
 *
 * The candidate sequence is the Halton low-discrepancy sequence from
 * `vine-variety.ts`, not a random-number generator. A deterministic repair pass
 * starts from the original clear vine and accepts only clear geometry changes:
 * spine curvature/arc count, branch curl size/count, branch node/side/curl
 * direction, subbranches off interior branch stations, leaf locations and berry
 * locations. Geometry is checked before foliage, then leaves and berries are
 * placed and checked at the full clearance floor.
 *
 * Each accepted candidate is placed in a small MAP-Elites aesthetic grid: the
 * columns score harmony (how evenly the vine fills both sides of its ground
 * axis) and the rows score variety (how widely the branch reaches spread).
 */

import { buildVineFromVariant, resolveOptions, vnum, type VineDesign, type VineOptions } from "./vine.ts";
import { clearanceReport, designEntities } from "./vine-clearance.ts";
import { clearanceAgainst } from "./collision.ts";
import { designBounds } from "./vine-svg.ts";
import {
  BASE_VARIANT,
  BRANCH_TABLES,
  LEAF_DEGREES,
  LEAF_OPTIONS,
  LEAF_REPAIR_OPTIONS,
  summarizeVariant,
  variantFor,
  type VineVariant,
  type VariantLeafSpec,
  type VariantSubBranch,
} from "./vine-variety.ts";

export const GALLERY_COLUMNS = 4;
export const GALLERY_ROWS = 3;
export const GALLERY_CANDIDATES = 18;
/** fixed cell edges measured on the vine's own feature scale */
export const HARMONY_EDGES = [0.74, 0.79, 0.9];
export const VARIETY_EDGES = [0.61, 0.74];

export interface VineGalleryEntry {
  /** deterministic Halton iteration number (0 is the original vine) */
  iteration: number;
  /** measured harmony in [0, 1] — even fill on both sides of the ground axis */
  harmony: number;
  /** measured variety in [0, 1] — spread of branch reach from the foot */
  variety: number;
  /** MAP-Elites cell name, e.g. "H2/V1" */
  cell: string;
  /** sampled clearance (model units) used to keep the clearest representative */
  minGap: number;
  summary: string;
}

export interface VineGallery {
  entries: VineGalleryEntry[];
  /** clear candidate iterations that did not enter the MAP-Elites selection */
  extras: VineGalleryEntry[];
  evaluated: number;
  rejected: number;
}

const clamp01 = (value: number): number => Math.max(0, Math.min(1, value));
const clone = (variant: VineVariant): VineVariant => JSON.parse(JSON.stringify(variant)) as VineVariant;

/** two visual descriptors measured from the exact geometry (drawn bounds are sampled) */
export function variantFeatures(design: VineDesign): { harmony: number; variety: number } {
  const bounds = designBounds(design);
  const left = Math.max(0, -bounds.minX);
  const right = Math.max(0, bounds.maxX);
  const harmony = clamp01(1 - Math.abs(left - right) / (left + right || 1));
  const reaches = design.strokes
    .filter((stroke) => stroke.id.startsWith("b-") || stroke.id.startsWith("sub-"))
    .map((stroke) => {
      let best = 0;
      for (const station of stroke.stations) {
        const [x, y] = vnum(station);
        best = Math.max(best, Math.hypot(x, y));
      }
      return best;
    });
  const maxReach = reaches.length ? Math.max(...reaches) : 0;
  const minReach = reaches.length ? Math.min(...reaches) : 0;
  const variety = maxReach > 0 ? clamp01((maxReach - minReach) / maxReach) : 0;
  return { harmony, variety };
}

const cellName = (harmony: number, variety: number): { key: number; name: string } => {
  const column = Math.min(GALLERY_COLUMNS - 1, HARMONY_EDGES.filter((edge) => harmony >= edge).length);
  const row = Math.min(GALLERY_ROWS - 1, VARIETY_EDGES.filter((edge) => variety >= edge).length);
  return { key: row * GALLERY_COLUMNS + column, name: `H${column + 1}/V${row + 1}` };
};

/** check one leaf against every other entity at the requested sampled spacing */
const leafClearAt = (variant: VineVariant, leafIndex: number, spacing = 2.5): boolean => {
  const design = buildVineFromVariant({}, variant);
  const entities = designEntities(design);
  const leafId = `leaf-${leafIndex + 1}`;
  const leafEntity = entities.find((entity) => entity.id === leafId);
  if (!leafEntity) return false;
  const others = entities.filter((entity) => entity.id !== leafId);
  return clearanceAgainst(leafEntity, others, { floor: 8, spacing, exclusion: 14 }).clear;
};

const strokesClearAt = (variant: VineVariant, spacing: number): boolean =>
  clearanceReport(buildVineFromVariant({ leaves: false, berries: false }, variant), 8, spacing).collisions
    .length === 0;

/** deterministic fallback leaf placements: outward at stations 1–3 first, then every rational direction */
function fallbackLeafOptions(owner: string): VariantLeafSpec[] {
  const out: VariantLeafSpec[] = [];
  for (const station of [1, 2, 3]) out.push({ on: owner, station, outward: true });
  for (const station of [1, 2, 3]) {
    for (const dir of LEAF_DEGREES) out.push({ on: owner, station, dir });
  }
  return out;
}

/** try one geometry mutation, keep it only when the strokes still clear the floor */
function keepGeometryIfClear(
  variant: VineVariant,
  mutate: (draft: VineVariant) => void,
  spacing = 4,
): boolean {
  const draft = clone(variant);
  mutate(draft);
  if (!strokesClearAt(draft, spacing)) return false;
  Object.assign(variant, draft);
  return true;
}

const repaired = new Map<number, VineVariant>();

/**
 * The deterministic clear variant for a Halton iteration. Iteration 0 is the
 * original vine. Risky proposals from `variantFor(n)` are offered one at a
 * time and dropped if they collide; geometry is checked before leaves/berries,
 * then the full drawing is checked at the clearance floor.
 */
export function clearVariantFor(iterationInput: number): VineVariant {
  const iteration = Math.max(0, Math.round(Number.isFinite(iterationInput) ? iterationInput : 0));
  const cached = repaired.get(iteration);
  if (cached) return cached;
  if (iteration === 0) {
    repaired.set(0, BASE_VARIANT);
    return BASE_VARIANT;
  }
  const desired = variantFor(iteration);

  // 1 · geometry first, without foliage. Start from the clear base and keep each
  // clear spine, crown and branch-size change on its own, so one clash does not
  // discard the whole spine choice.
  const core = clone(BASE_VARIANT);
  core.iteration = iteration;
  core.leaves = [];
  core.subBranches = [];
  core.berryBack = { crown: 0 };
  const applyCore = (mutate: (draft: VineVariant) => void): boolean => {
    const draft = clone(core);
    mutate(draft);
    if (!strokesClearAt(draft, 4)) return false;
    Object.assign(core, draft);
    return true;
  };
  const applyDesiredCore = (draft: VineVariant): void => {
    draft.stem = desired.stem.map((step) => ({ ...step }));
    draft.crownRadius = desired.crownRadius;
    draft.crownArcs = desired.crownArcs;
    for (let i = 0; i < draft.branches.length; i++) {
      draft.branches[i].arcRadius = desired.branches[i].arcRadius;
      draft.branches[i].curlRadius = desired.branches[i].curlRadius;
      draft.branches[i].curlCount = desired.branches[i].curlCount;
    }
  };
  if (!applyCore(applyDesiredCore)) {
    applyCore((draft) => {
      draft.stem = desired.stem.map((step) => ({ ...step }));
    });
    applyCore((draft) => {
      draft.crownRadius = desired.crownRadius;
      draft.crownArcs = desired.crownArcs;
    });
    for (let i = 0; i < core.branches.length; i++) {
      const wants = desired.branches[i];
      applyCore((draft) => {
        draft.branches[i].arcRadius = wants.arcRadius;
        draft.branches[i].curlRadius = wants.curlRadius;
        draft.branches[i].curlCount = wants.curlCount;
      });
    }
  }

  // 2 · risky branch proposals: orientation (angle and side), node station and curl
  // direction — one at a time, trying the branch table's remaining options when the
  // first choice collides. The bottom two branches use the same tables, so they are
  // no longer locked to the original pose.
  const variant = clone(core);
  for (let i = 0; i < variant.branches.length; i++) {
    const wants = desired.branches[i];
    const table = BRANCH_TABLES[i];
    const current = variant.branches[i];
    if (wants.rotate !== current.rotate || wants.rotateTurn !== current.rotateTurn) {
      const seen = new Set<string>();
      const candidates = [wants, ...table.turns].filter((option) => {
        const key = `${option.rotate}${option.rotateTurn}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      for (const option of candidates.slice(0, 2)) {
        const now = variant.branches[i];
        if (option.rotate === now.rotate && option.rotateTurn === now.rotateTurn) continue;
        const ok = keepGeometryIfClear(variant, (draft) => {
          draft.branches[i].rotate = option.rotate;
          draft.branches[i].rotateTurn = option.rotateTurn;
        });
        if (ok) break;
      }
    }
    if (wants.node !== variant.branches[i].node) {
      const nodes = [wants.node, ...table.nodes];
      let tried = 0;
      for (const node of nodes) {
        if (tried >= 2) break;
        if (node === variant.branches[i].node || node > variant.stem.length) continue;
        tried += 1;
        const ok = keepGeometryIfClear(variant, (draft) => {
          draft.branches[i].node = node;
        });
        if (ok) break;
      }
    }
    if (wants.curlTurn !== variant.branches[i].curlTurn) {
      keepGeometryIfClear(variant, (draft) => {
        draft.branches[i].curlTurn = wants.curlTurn;
      });
    }
  }

  // 3 · subbranches off interior branch stations; accepted only when geometry stays clear
  for (const wants of desired.subBranches) {
    const accepted = keepGeometryIfClear(variant, (draft) => {
      draft.subBranches.push({ ...wants });
    });
    if (accepted) continue;
    const parent = variant.branches[0];
    const fallback: VariantSubBranch = {
      ...wants,
      parent: parent.id,
      parentStation: Math.min(parent.curlCount, 3),
      rotate: "a",
      rotateTurn: -1,
      arcTurn: parent.arcTurn,
      arcTurnSign: -1,
      arcRadius: 40,
      curlRadius: 30,
      curlCount: 4,
      curlTurn: 1,
    };
    if (fallback.parent !== wants.parent || fallback.parentStation !== wants.parentStation) {
      keepGeometryIfClear(variant, (draft) => {
        draft.subBranches.push({ ...fallback });
      });
    }
  }
  for (const sub of variant.subBranches) {
    variant.berryBack[sub.id] = desired.berryBack[sub.id] ?? 0;
  }
  for (const id of ["crown", ...variant.branches.map((branch) => branch.id)]) {
    variant.berryBack[id] = desired.berryBack[id] ?? 0;
  }

  // 4 · place leaves greedily from their exact options, then check the full drawing
  const placeFoliage = (target: VineVariant, desiredBerry: Record<string, number>): boolean => {
    const baseLeaves = BASE_VARIANT.leaves;
    const curveIds = [
      "crown",
      ...target.branches.map((branch) => branch.id),
      ...target.subBranches.map((sub) => sub.id),
      "stem",
    ];
    const uniqueOptions = (options: VariantLeafSpec[]): VariantLeafSpec[] => {
      const seen = new Set<string>();
      const out: VariantLeafSpec[] = [];
      for (const option of options) {
        const key = `${option.on}:${option.station}:${option.dir ?? "out"}:${option.outward ? 1 : 0}`;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(option);
      }
      return out;
    };
    const leafAttempts: VariantLeafSpec[][] = [];
    for (let i = 0; i < baseLeaves.length; i++) {
      const options = LEAF_OPTIONS[i];
      const owner = options[0].on;
      const wanted = desired.leaves[i];
      const others = curveIds.filter((id) => id !== owner).flatMap((id) => fallbackLeafOptions(id));
      leafAttempts.push(
        uniqueOptions([...(wanted ? [wanted] : []), ...options, ...fallbackLeafOptions(owner), ...others]),
      );
    }
    for (const sub of target.subBranches) {
      const others = curveIds.filter((id) => id !== sub.id).flatMap((id) => fallbackLeafOptions(id));
      leafAttempts.push(
        uniqueOptions([
          { on: sub.id, station: 1, outward: true },
          { on: sub.id, station: 2, outward: true },
          ...fallbackLeafOptions(sub.id),
          ...others,
        ]),
      );
    }
    for (const berryMap of [
      desiredBerry,
      Object.fromEntries(Object.keys(desiredBerry).map((id) => [id, 0])),
    ]) {
      const trial = clone(target);
      trial.leaves = [];
      trial.berryBack = { ...berryMap };
      let ok = true;
      for (const options of leafAttempts) {
        let placed = false;
        for (const option of options) {
          const draft = clone(trial);
          draft.leaves.push({ ...option });
          const leafIndex = draft.leaves.length - 1;
          if (leafClearAt(draft, leafIndex, 4)) {
            trial.leaves = draft.leaves;
            placed = true;
            break;
          }
        }
        if (!placed) {
          ok = false;
          break;
        }
      }
      if (ok) {
        Object.assign(target, trial);
        return true;
      }
    }
    return false;
  };

  const stripSubs = (source: VineVariant): VineVariant => {
    const draft = clone(source);
    const subIds = new Set(draft.subBranches.map((sub) => sub.id));
    draft.subBranches = [];
    draft.leaves = draft.leaves.filter((leaf) => !subIds.has(leaf.on));
    for (const id of subIds) delete draft.berryBack[id];
    return draft;
  };

  // 5 · dense final pass: check and repair at the default sampled spacing, one
  // colliding leaf at a time. A leaf is accepted once its own collisions are gone;
  // other unrelated colliding leaves are repaired in the following passes.
  const reportOf = (candidate: VineVariant) => clearanceReport(buildVineFromVariant({}, candidate));
  const repairDense = (source: VineVariant): VineVariant | null => {
    let candidate = clone(source);
    for (let round = 0; round < 12; round++) {
      const report = reportOf(candidate);
      if (report.collisions.length === 0) return candidate;
      const badLeafIds = new Set<number>();
      const badBerryOwners = new Set<string>();
      for (const pair of report.collisions) {
        for (const id of [pair.a, pair.b]) {
          const leafMatch = /^leaf-(\d+)$/.exec(id);
          if (leafMatch) badLeafIds.add(Number(leafMatch[1]) - 1);
          const berryMatch = /^berry-(\d+)$/.exec(id);
          if (berryMatch) {
            const owner = candidate.berryBack && Object.keys(candidate.berryBack)[Number(berryMatch[1]) - 1];
            if (owner) badBerryOwners.add(owner);
          }
        }
      }
      let moved = false;
      for (const leafIndex of badLeafIds) {
        const leafId = `leaf-${leafIndex + 1}`;
        const current = candidate.leaves[leafIndex];
        if (!current) continue;
        const stillBad = reportOf(candidate).collisions.some(
          (pair) => pair.a === leafId || pair.b === leafId,
        );
        if (!stillBad) continue;
        const curveIds = [
          current.on,
          "crown",
          ...candidate.branches.map((branch) => branch.id),
          ...candidate.subBranches.map((sub) => sub.id),
          "stem",
        ];
        const seen = new Set<string>();
        const repairOptions: VariantLeafSpec[] = [];
        const addOption = (option: VariantLeafSpec): void => {
          const key = `${option.on}:${option.station}:${option.dir ?? "out"}:${option.outward ? 1 : 0}`;
          if (seen.has(key)) return;
          seen.add(key);
          repairOptions.push(option);
        };
        for (const option of LEAF_REPAIR_OPTIONS[leafIndex] ?? []) addOption(option);
        for (const id of curveIds) for (const option of fallbackLeafOptions(id)) addOption(option);
        for (const option of repairOptions) {
          if (JSON.stringify(option) === JSON.stringify(current)) continue;
          const draft = clone(candidate);
          draft.leaves[leafIndex] = { ...option };
          if (leafClearAt(draft, leafIndex, 2.5)) {
            candidate = draft;
            moved = true;
            break;
          }
        }
      }
      if (!moved && badBerryOwners.size) {
        const draft = clone(candidate);
        for (const owner of badBerryOwners) draft.berryBack[owner] = 0;
        const draftReport = reportOf(draft);
        if (draftReport.collisions.length < report.collisions.length) {
          candidate = draft;
          moved = true;
        }
      }
      if (!moved) return null;
    }
    return reportOf(candidate).collisions.length === 0 ? candidate : null;
  };

  const foliageCandidates: VineVariant[] = [];
  const first = clone(variant);
  if (placeFoliage(first, { ...first.berryBack })) foliageCandidates.push(first);
  if (!foliageCandidates.length) {
    const stripped = stripSubs(clone(variant));
    if (placeFoliage(stripped, { ...stripped.berryBack })) foliageCandidates.push(stripped);
  }
  if (!foliageCandidates.length) {
    const coreTrial = clone(core);
    if (placeFoliage(coreTrial, { ...coreTrial.berryBack })) foliageCandidates.push(coreTrial);
  }

  let final: VineVariant | null = null;
  for (const candidate of foliageCandidates) {
    const fixed = repairDense(candidate);
    if (fixed) {
      final = fixed;
      break;
    }
  }
  if (!final) {
    const stripped = stripSubs(clone(variant));
    if (placeFoliage(stripped, { ...stripped.berryBack })) {
      const fixed = repairDense(stripped);
      if (fixed) final = fixed;
    }
  }
  if (!final) {
    const simple = clone(core);
    simple.leaves = [];
    simple.subBranches = [];
    simple.berryBack = { crown: 0 };
    for (const branch of simple.branches) simple.berryBack[branch.id] = 0;
    if (placeFoliage(simple, { ...simple.berryBack })) {
      const fixed = repairDense(simple);
      if (fixed) final = fixed;
    }
  }
  if (!final) {
    final = clone(BASE_VARIANT);
    final.iteration = iteration;
  }

  final.summary = summarizeVariant(final);
  repaired.set(iteration, final);
  return final;
}

/** build the desk figure for a variant iteration with its deterministic clear choices */
export function buildCycleVine(options: VineOptions = {}): VineDesign {
  const opt = resolveOptions(options);
  const variant = clearVariantFor(opt.variant);
  return buildVineFromVariant(options, variant);
}

let cachedGallery: VineGallery | null = null;

/** how many varied structural choices a repaired variant carries (for gallery selection) */
function variantRisk(variant: VineVariant): number {
  let score = variant.subBranches.length * 2;
  const stemKey = (steps: VineVariant["stem"]): string =>
    steps.map((s) => `${s.turnName}${s.turn}:${s.radius}`).join("/");
  if (stemKey(variant.stem) !== stemKey(BASE_VARIANT.stem)) score += 4;
  if (variant.crownRadius !== BASE_VARIANT.crownRadius) score += 1;
  if (variant.crownArcs !== BASE_VARIANT.crownArcs) score += 1;
  for (let i = 0; i < variant.branches.length; i++) {
    const branch = variant.branches[i];
    const base = BASE_VARIANT.branches[i];
    if (branch.node !== base.node) score += 2;
    if (branch.rotate !== base.rotate) score += 2;
    if (branch.rotateTurn !== base.rotateTurn) score += 2;
    if (branch.curlTurn !== base.curlTurn) score += 2;
    if (branch.arcRadius !== base.arcRadius) score += 1;
    if (branch.curlRadius !== base.curlRadius) score += 1;
    if (branch.curlCount !== base.curlCount) score += 1;
  }
  const movedLeaves = variant.leaves.filter((leaf, index) => {
    const base = BASE_VARIANT.leaves[index];
    if (!base) return false;
    return leaf.station !== base.station || leaf.dir !== base.dir || Boolean(leaf.outward);
  }).length;
  score += movedLeaves;
  const movedBerries = Object.values(variant.berryBack).filter((back) => back !== 0).length;
  score += movedBerries;
  return score;
}

/** build (once) the deterministic MAP-Elites gallery of clear vine variants */
export function getVineGallery(): VineGallery {
  if (cachedGallery) return cachedGallery;
  const best = new Map<number, { entry: VineGalleryEntry; risk: number }>();
  const clearCandidates: VineGalleryEntry[] = [];
  let evaluated = 0;
  let rejected = 0;

  const entryFor = (iteration: number): VineGalleryEntry | null => {
    evaluated += 1;
    const variant = clearVariantFor(iteration);
    const design = buildVineFromVariant({}, variant);
    const features = variantFeatures(design);
    const cell = cellName(features.harmony, features.variety);
    const report = clearanceReport(design);
    if (report.collisions.length > 0) {
      rejected += 1;
      return null;
    }
    return {
      iteration,
      harmony: Number(features.harmony.toFixed(4)),
      variety: Number(features.variety.toFixed(4)),
      cell: cell.name,
      minGap: Number(report.minGap.toFixed(2)),
      summary: variant.summary,
    };
  };

  // iteration 0 is the original vine and always anchors the gallery
  const base = entryFor(0);
  for (let iteration = 1; iteration <= GALLERY_CANDIDATES; iteration++) {
    const entry = entryFor(iteration);
    if (!entry) continue;
    clearCandidates.push(entry);
    const risk = variantRisk(clearVariantFor(iteration));
    const key = cellName(entry.harmony, entry.variety).key;
    const old = best.get(key);
    if (
      !old ||
      risk > old.risk ||
      (risk === old.risk && entry.minGap > old.entry.minGap) ||
      (risk === old.risk && entry.minGap === old.entry.minGap && entry.iteration < old.entry.iteration)
    ) {
      best.set(key, { entry, risk });
    }
  }
  const rest = [...best.values()]
    .map((row) => row.entry)
    .sort((a, b) => a.cell.localeCompare(b.cell) || a.iteration - b.iteration);
  const entries = base ? [base, ...rest] : rest;
  const selected = new Set(entries.map((entry) => entry.iteration));
  const extras = clearCandidates
    .filter((entry) => !selected.has(entry.iteration))
    .sort((a, b) => a.iteration - b.iteration);
  cachedGallery = { entries, extras, evaluated, rejected };
  return cachedGallery;
}

export interface VariantCycle {
  iteration: number;
  entry: VineGalleryEntry;
  position: number;
  count: number;
}

/**
 * Step Previous/Next through the deterministic gallery. If a loaded iteration is
 * not in the gallery, Next starts from the first gallery entry and Previous from
 * the last, so a cycle always lands on a clear variant.
 */
export function cycleVariant(current: number, direction: 1 | -1): VariantCycle {
  const gallery = getVineGallery().entries;
  if (!gallery.length) throw new Error("the vine gallery is empty");
  const found = gallery.findIndex((entry) => entry.iteration === current);
  let next: number;
  if (found >= 0) {
    next = (found + direction + gallery.length) % gallery.length;
  } else {
    next = direction === 1 ? 0 : gallery.length - 1;
  }
  const entry = gallery[next];
  return { iteration: entry.iteration, entry, position: next, count: gallery.length };
}
