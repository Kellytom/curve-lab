/**
 * photo-verify.ts — the one decision `verify-photos.ts --fix-records` may take.
 *
 * A dimension that disagrees with the file is usually not a fault: a portrait phone
 * photo can be recorded at its display size and read by `sharp` at its stored size.
 * The one case that is a plain mistake is a **swap** — the two numbers are right and
 * the order is not (67 rows, measured 2026-11-29 on portrait HEIC). Only a swap is
 * repairable; anything else is left alone and reported.
 */

export type Size = { width: number | null; height: number | null };

export function repairSwap(recorded: Size, onDisk: Size): Size | null {
  if (!recorded.width || !recorded.height || !onDisk.width || !onDisk.height) return null;
  const swapped = recorded.width === onDisk.height && recorded.height === onDisk.width;
  if (!swapped) return null;
  if (onDisk.width === onDisk.height) return null; // a square cannot be swapped into a fault
  return { width: onDisk.width, height: onDisk.height };
}
