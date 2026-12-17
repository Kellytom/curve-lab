/**
 * app/src/lib/vine-dynamics.ts — compatibility re-export for the vine desk.
 *
 * The exact bifurcation and chaos functions live in `chaos.ts`; the pre-solved
 * cusp manifold and catastrophe switch live in `catastrophe.ts`. Existing vine
 * pages, tests and scripts import from this file, so it re-exports both modules
 * unchanged.
 */

export * from "./chaos.ts";
export * from "./catastrophe.ts";
