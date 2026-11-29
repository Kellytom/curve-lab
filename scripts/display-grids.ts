/**
 * Which pixel widths divide the 746,496 master grid, and what lands on a whole
 * pixel at each.
 *
 *   node scripts/display-grids.ts
 *
 * A width W is usable when 746,496 / W is an integer (the master units per
 * pixel). A fraction k/q of the width lands on a whole pixel iff W is divisible
 * by q.
 */
const MASTER = 746496;
const widths = [1024, 1152, 1296, 1536];
const fractions = [2, 3, 4, 5, 6, 8, 9, 12, 16];

console.log(`master grid ${MASTER} = 2^10 * 3^6 = 1024 * 729`);
for (const width of widths) {
  if (MASTER % width !== 0) {
    console.log(`${width}: not a divisor of ${MASTER}`);
    continue;
  }
  const units = MASTER / width;
  const whole = fractions.filter((q) => width % q === 0).map((q) => `1/${q}`);
  console.log(`${width} px: ${units} master units per px, whole pixels at ${whole.join(", ")}`);
}
