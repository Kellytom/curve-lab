// The three d3 functions /picks/ uses, declared here because the app installs
// d3 itself but no `@types/d3` package, and installing one would need the
// network. This is a shim for what the figures call, not a rewrite of d3:
// `scaleLinear` for the axes, `line` for a path, `curveCatmullRom` for the
// smooth joining of sampled stations.
//
// If a later page needs more of d3, add the function it needs here, with real
// types — an `any` in this file hides exactly the faults `astro check` exists
// to catch.

declare module "d3" {
  export interface LinearScale {
    domain(values: number[]): LinearScale;
    range(values: number[]): LinearScale;
    ticks(count?: number): number[];
    (value: number): number;
  }

  export function scaleLinear(): LinearScale;

  export interface LineGenerator<T> {
    x(accessor: (datum: T) => number): LineGenerator<T>;
    y(accessor: (datum: T) => number): LineGenerator<T>;
    curve(factory: unknown): LineGenerator<T>;
    (data: T[]): string | null;
  }

  export function line<T = [number, number]>(): LineGenerator<T>;

  export const curveCatmullRom: {
    alpha(value: number): unknown;
  };
}

// /exp/ needs the zoom behaviour. Same rule as above: declare only what the
// page calls, with real types, so a wrong call is still an error.
declare module "d3-selection" {
  export interface Selection {
    call<A extends unknown[]>(fn: (...args: [Selection, ...A]) => unknown, ...args: A): Selection;
    attr(name: string, value: string): Selection;
    on(name: string, handler: ((event: unknown) => void) | null): Selection;
  }
  export function select(node: Element | string): Selection;
}

declare module "d3-zoom" {
  export interface ZoomTransform {
    k: number;
    x: number;
    y: number;
    toString(): string;
  }
  export interface ZoomEvent {
    transform: ZoomTransform;
  }
  export interface ZoomBehaviour {
    (selection: unknown, ...args: unknown[]): void;
    scaleExtent(extent: [number, number]): ZoomBehaviour;
    on(name: "zoom", handler: (event: ZoomEvent) => void): ZoomBehaviour;
    transform(selection: unknown, transform: ZoomTransform): ZoomBehaviour;
  }
  export const zoomIdentity: ZoomTransform;
  export function zoom(): ZoomBehaviour;
}
