/**
 * The type-size ladder: the numbers the header's A− / A+ buttons step through.
 *
 * The control lives in `app/src/scripts/type-size.ts`; the arithmetic lives here so a
 * test can check it without a browser. The scale is applied to `main` as a CSS `zoom`,
 * and `app-shell.css` divides the width, the ceiling and the padding by the same
 * number, so the type grows and the half-inch margin stays put.
 *
 * Operator, 2026-11-30: "put a +- button in every astro css so wiwiwig what i want is
 * what i get: 1/2 margins and type that gets bigger or smaller depending on my needs".
 */

/** The steps a reader can reach. 1 is the page as written. */
export const STEPS: readonly number[] = [0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.8, 2];

/** The page as written. */
export const DEFAULT_SCALE = 1;

/** A saved value outside this range is a mistake, not a size. */
const MIN_SCALE = 0.5;
const MAX_SCALE = 2.5;

/** Keep a saved or hand-set scale usable, falling back to 100%. */
export function normaliseScale(raw: number): number {
  return Number.isFinite(raw) && raw >= MIN_SCALE && raw <= MAX_SCALE ? raw : DEFAULT_SCALE;
}

/**
 * The next step up or down from here, so a hand-set 113% still moves one notch rather
 * than jumping to the next multiple. At the end of the ladder the scale stays put.
 */
export function nextScale(from: number, direction: number): number {
  const ladder = direction > 0 ? STEPS : [...STEPS].reverse();
  const found = ladder.find((value) => (direction > 0 ? value > from + 0.001 : value < from - 0.001));
  return found ?? from;
}
