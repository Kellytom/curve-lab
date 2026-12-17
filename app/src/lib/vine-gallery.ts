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
import { clearanceReport } from "./vine-clearance.ts";
import { designBounds } from "./vine-svg.ts";
import {
  BASE_VARIANT,
  LEAF_OPTIONS,
  LEAF_REPAIR_OPTIONS,
  summarizeVariant,
  variantFor,
  type VineVariant,
} from "./vine-variety.ts";

export const GALLERY_COLUMNS = 3;
export const GALLERY_ROWS = 2;
export const GALLERY_CANDIDATES = 5;
/** fixed cell edges measured on the vine's own feature scale */
export const HARMONY_EDGES = [0.79, 0.83];
export const VARIETY_EDGES = [0.707];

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

const clearAt = (variant: VineVariant, spacing: number): boolean =>
  clearanceReport(buildVineFromVariant({}, variant), 8, spacing).collisions.length === 0;

const strokesClearAt = (variant: VineVariant, spacing: number): boolean =>
  clearanceReport(buildVineFromVariant({ leaves: false, berries: false }, variant), 8, spacing).collisions
    .length === 0;

/** try one geometry mutation, keep it only when the strokes still clear the floor */
function keepGeometryIfClear(
  variant: VineVariant,
  mutate: (draft: VineVariant) => void,
  spacing = 14,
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

  // 1 · geometry first: spine radii/crown/branch core sizes, without foliage
  const core = clone(BASE_VARIANT);
  core.iteration = iteration;
  core.leaves = [];
  core.subBranches = [];
  core.berryBack = { crown: 0 };
  core.stem = desired.stem.map((step) => ({ ...step }));
  core.crownRadius = desired.crownRadius;
  core.crownArcs = desired.crownArcs;
  for (let i = 0; i < core.branches.length; i++) {
    const branch = core.branches[i];
    const wants = desired.branches[i];
    branch.node = Math.min(core.stem.length, BASE_VARIANT.branches[i].node);
    branch.arcRadius = wants.arcRadius;
    branch.curlRadius = wants.curlRadius;
    branch.curlCount = wants.curlCount;
  }
  if (!strokesClearAt(core, 14)) {
    // rare core clash: start from the base geometry and keep clear pieces one at a time
    core.stem = BASE_VARIANT.stem.map((step) => ({ ...step }));
    core.crownRadius = BASE_VARIANT.crownRadius;
    core.crownArcs = BASE_VARIANT.crownArcs;
    for (let i = 0; i < core.branches.length; i++) {
      core.branches[i] = { ...BASE_VARIANT.branches[i] };
    }
    const applyCore = (mutate: (draft: VineVariant) => void): void => {
      const draft = clone(core);
      mutate(draft);
      if (strokesClearAt(draft, 14)) Object.assign(core, draft);
    };
    applyCore((draft) => {
      draft.stem = desired.stem.map((step) => ({ ...step }));
    });
    applyCore((draft) => {
      draft.crownRadius = desired.crownRadius;
      draft.crownArcs = desired.crownArcs;
    });
    for (let i = 0; i < core.branches.length; i++) {
      applyCore((draft) => {
        draft.branches[i].arcRadius = desired.branches[i].arcRadius;
        draft.branches[i].curlRadius = desired.branches[i].curlRadius;
        draft.branches[i].curlCount = desired.branches[i].curlCount;
      });
    }
  }

  // 2 · risky branch proposals: location, side, curl direction — one at a time
  const variant = clone(core);
  for (let i = 0; i < variant.branches.length; i++) {
    const wants = desired.branches[i];
    if (wants.node !== variant.branches[i].node) {
      keepGeometryIfClear(variant, (draft) => {
        draft.branches[i].node = wants.node;
      });
    }
    if (wants.rotateTurn !== variant.branches[i].rotateTurn) {
      keepGeometryIfClear(variant, (draft) => {
        draft.branches[i].rotateTurn = wants.rotateTurn;
      });
    }
    if (wants.curlTurn !== variant.branches[i].curlTurn) {
      keepGeometryIfClear(variant, (draft) => {
        draft.branches[i].curlTurn = wants.curlTurn;
      });
    }
  }

  // 3 · subbranches off interior branch stations; accepted only when geometry stays clear
  for (const wants of desired.subBranches) {
    keepGeometryIfClear(variant, (draft) => {
      draft.subBranches.push({ ...wants });
    });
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
    const leafAttempts: VariantLeafSpec[][] = [];
    for (let i = 0; i < baseLeaves.length; i++) {
      const options = LEAF_OPTIONS[i];
      const wanted = desired.leaves[i];
      const ordered = wanted
        ? [wanted, ...options.filter((o) => JSON.stringify(o) !== JSON.stringify(wanted))]
        : options;
      leafAttempts.push(ordered);
    }
    for (const sub of target.subBranches) {
      leafAttempts.push([
        { on: sub.id, station: 1, outward: true },
        { on: sub.id, station: 2, outward: true },
      ]);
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
          if (clearAt(draft, 14)) {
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

  let final = variant;
  let placed = placeFoliage(final, { ...final.berryBack });
  if (!placed) final = stripSubs(final);
  if (!placed) placed = placeFoliage(final, { ...final.berryBack });
  if (!placed) {
    // risky geometry left no clear foliage placement: keep only the core geometry
    final = clone(core);
    placed = placeFoliage(final, { ...final.berryBack });
  }
  if (!placed) {
    final = clone(BASE_VARIANT);
    final.iteration = iteration;
  }

  // 5 · dense final pass: close leaf-to-branch gaps are checked and repaired
  const denseClear = (candidate: VineVariant): boolean =>
    clearanceReport(buildVineFromVariant({}, candidate), 8, 4).collisions.length === 0;
  if (!denseClear(final)) {
    let fixed = false;
    for (let round = 0; round < 4 && !fixed; round++) {
      const report = clearanceReport(buildVineFromVariant({}, final), 8, 4);
      if (report.collisions.length === 0) {
        fixed = true;
        break;
      }
      const badLeafIds = new Set<number>();
      const badBerryOwners = new Set<string>();
      for (const pair of report.collisions) {
        for (const id of [pair.a, pair.b]) {
          const leafMatch = /^leaf-(\d+)$/.exec(id);
          if (leafMatch) badLeafIds.add(Number(leafMatch[1]) - 1);
          const berryMatch = /^berry-(\d+)$/.exec(id);
          if (berryMatch) {
            const owner = final.berryBack && Object.keys(final.berryBack)[Number(berryMatch[1]) - 1];
            if (owner) badBerryOwners.add(owner);
          }
        }
      }
      let moved = false;
      for (const leafIndex of badLeafIds) {
        const current = final.leaves[leafIndex];
        if (!current) continue;
        const repairOptions = current.on.startsWith("sub-")
          ? [
              { on: current.on, station: 1, outward: true },
              { on: current.on, station: 2, outward: true },
            ]
          : (LEAF_REPAIR_OPTIONS[leafIndex] ?? [current]);
        for (const option of repairOptions) {
          if (JSON.stringify(option) === JSON.stringify(current)) continue;
          const draft = clone(final);
          draft.leaves[leafIndex] = { ...option };
          if (denseClear(draft)) {
            final = draft;
            moved = true;
            fixed = true;
            break;
          }
        }
        if (fixed) break;
      }
      if (!fixed && badBerryOwners.size) {
        const draft = clone(final);
        for (const owner of badBerryOwners) draft.berryBack[owner] = 0;
        if (denseClear(draft)) {
          final = draft;
          moved = true;
          fixed = true;
        }
      }
      if (!moved) break;
    }
    if (!fixed) {
      // last resort: keep branch changes if possible, then fall back to clear core
      const withoutSubs = stripSubs(final);
      if (placeFoliage(withoutSubs, { ...withoutSubs.berryBack }) && denseClear(withoutSubs)) {
        final = withoutSubs;
      } else {
        const simple = clone(core);
        simple.leaves = [];
        simple.subBranches = [];
        simple.berryBack = { crown: 0 };
        for (const branch of simple.branches) simple.berryBack[branch.id] = 0;
        if (placeFoliage(simple, { ...simple.berryBack }) && denseClear(simple)) {
          final = simple;
        } else {
          const bare = clone(BASE_VARIANT);
          bare.iteration = iteration;
          final = bare;
        }
      }
    }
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
  for (let i = 0; i < variant.branches.length; i++) {
    const branch = variant.branches[i];
    const base = BASE_VARIANT.branches[i];
    if (branch.node !== base.node) score += 2;
    if (branch.rotateTurn !== base.rotateTurn) score += 2;
    if (branch.curlTurn !== base.curlTurn) score += 2;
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
  let evaluated = 0;
  let rejected = 0;

  const entryFor = (iteration: number, coarse: boolean): VineGalleryEntry | null => {
    evaluated += 1;
    const variant = clearVariantFor(iteration);
    const design = buildVineFromVariant({}, variant);
    const features = variantFeatures(design);
    const cell = cellName(features.harmony, features.variety);
    const report = coarse ? clearanceReport(design, 8, 10, 14) : clearanceReport(design);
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
  const base = entryFor(0, false);
  for (let iteration = 1; iteration <= GALLERY_CANDIDATES; iteration++) {
    const entry = entryFor(iteration, true);
    if (!entry) continue;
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
  cachedGallery = { entries: base ? [base, ...rest] : rest, evaluated, rejected };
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
