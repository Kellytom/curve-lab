/**
 * app/src/lib/vine-gallery.ts — the deterministic variety gallery.
 *
 * The candidate sequence is the Halton low-discrepancy sequence from
 * `vine-variety.ts`, not a random-number generator. Each candidate is placed in
 * a small MAP-Elites aesthetic grid: the columns score harmony (how evenly the
 * vine fills both sides of its ground axis) and the rows score variety (how
 * widely the five branch reaches spread). Each occupied cell keeps one clear
 * representative, so empty cells are not repeated and collisions are rejected.
 */

import { vnum, buildVine, type VineDesign } from "./vine.ts";
import { clearanceReport } from "./vine-clearance.ts";
import { designBounds } from "./vine-svg.ts";
import { variantFor } from "./vine-variety.ts";

export const GALLERY_COLUMNS = 3;
export const GALLERY_ROWS = 2;
export const GALLERY_CANDIDATES = 20;
/** fixed cell edges measured on the vine's own feature scale */
export const HARMONY_EDGES = [0.81, 0.86];
export const VARIETY_EDGES = [0.7];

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

/** two visual descriptors measured from the exact geometry (drawn bounds are sampled) */
export function variantFeatures(design: VineDesign): { harmony: number; variety: number } {
  const bounds = designBounds(design);
  const left = Math.max(0, -bounds.minX);
  const right = Math.max(0, bounds.maxX);
  const harmony = clamp01(1 - Math.abs(left - right) / (left + right || 1));
  const reaches = design.strokes
    .filter((stroke) => stroke.id.startsWith("b-"))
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

let cachedGallery: VineGallery | null = null;

/** build (once) the deterministic MAP-Elites gallery of clear vine variants */
export function getVineGallery(): VineGallery {
  if (cachedGallery) return cachedGallery;
  const best = new Map<number, VineGalleryEntry>();
  let evaluated = 0;
  let rejected = 0;

  const entryFor = (iteration: number, coarse: boolean): VineGalleryEntry | null => {
    evaluated += 1;
    const design = buildVine({ variant: iteration });
    const features = variantFeatures(design);
    const cell = cellName(features.harmony, features.variety);
    // a coarse sampled clearance keeps the gallery build quick; the desk and
    // the tests check every chosen entry at the full default spacing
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
      summary: variantFor(iteration).summary,
    };
  };

  // iteration 0 is the original vine and always anchors the gallery
  const base = entryFor(0, false);
  for (let iteration = 1; iteration <= GALLERY_CANDIDATES; iteration++) {
    const entry = entryFor(iteration, true);
    if (!entry) continue;
    const key = cellName(entry.harmony, entry.variety).key;
    const old = best.get(key);
    if (
      !old ||
      entry.minGap > old.minGap ||
      (entry.minGap === old.minGap && entry.iteration < old.iteration)
    ) {
      best.set(key, entry);
    }
  }
  const rest = [...best.values()].sort((a, b) => a.cell.localeCompare(b.cell) || a.iteration - b.iteration);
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
 * the last, so a cycle always lands on a clear variant with fixed counts.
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
