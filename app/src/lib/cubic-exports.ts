/**
 * app/src/lib/cubic-exports.ts — what /cubic-chains/ lists.
 *
 * The page is an index of everything in out/chebyshev/: the exact curve is the
 * record, the SVG is the drawing Inkscape receives, and the JSON carries the
 * formula, the exact controls and the chain's measured error. Every number here
 * is read from the export's own JSON; the page types none of them twice.
 *
 * The operator, 2026-12-08: "could yoi please make a page just for the curves
 * exported to svg inkscape so i can keep track..."
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { repoRoot } from "./gallery.js";

export interface ExportChain {
  name: string;
  spans: number;
  /** the worst error, as a percentage of the reference */
  percent: number;
  reference: string;
}

export interface CubicExport {
  id: string;
  title: string;
  formula: { x: string; y: string; box: string };
  /** the drawn curve's box in model units, for measuring what a formula change costs */
  box?: { x0: number; y0: number; x1: number; y1: number; width: number; height: number };
  /** a square window on the model, when the export is a [CZ] zoom */
  view?: { x: number; y: number; side: number };
  note?: string;
  spans: number;
  chains: ExportChain[];
  tolerance?: number;
  /** the span cap the export declared for this figure */
  maxSpans?: number;
  /** what the chain is against the record: exact rows, a rational fit, or a sampled drawing */
  tier?: "exact" | "fitted" | "sampled";
  /** what the formula IS: polynomial, rational function, a decimal fit, sampled, or a drawing */
  formulaKind?: "polynomial" | "rational" | "fit" | "sampled" | "drawing";
  /** the operator's span rule, when the export applied it */
  spanRule?: {
    degree: number;
    target: number;
    previousSpans: number;
    previousWorstPercent: number;
    errorPercent: number;
  };
  /** the previous 0.1% chain, drawn behind in grey because the rule's error is big */
  underlay?: { shown: boolean; spans?: number; worstPercent?: number };
  /** true when the degree rule was applied, including a multi-piece figure whose rule is per piece */
  ruleApplied?: boolean;
  /** the title is shown exactly as written; the ledger does not renumber it */
  fixedTitle?: boolean;
  /** the id this card copies or zooms; it sits beside that one and carries [CZ] */
  copyOf?: string;
  zoom?: boolean;
  /** a collection that gets its own group at the foot of the page: the /exp/ panels */
  collection?: "exp";
  /** the SVG markup alone: no XML prolog, so it can sit inline in the page */
  svg: string;
  widthMm?: number;
  heightMm?: number;
  /** chain: the per-figure export; earlier: the station-based Fig. 14 export;
      drawing: a working drawing with no JSON of its own */
  kind: "chain" | "earlier export" | "working drawing";
}

/** a catalogue curve's own name, so a card reads "1of2-butterfly-2 (c-0366)" and not a uid */
const catalogueNames = (() => {
  try {
    const raw = readFileSync(path.join(repoRoot(), "workbench", "curve-notes.json"), "utf8");
    const rows = (JSON.parse(raw) as { curves?: Array<{ uid: string; name?: string }> }).curves ?? [];
    return new Map(rows.map((r) => [r.uid, r.name ?? r.uid]));
  } catch {
    return new Map<string, string>();
  }
})();

/** the three fitted curves: their chains live on /euler-log-chains/ until the construction is recovered */
export const CARRIED_ELSEWHERE = ["c-0015", "c-0017", "c-0018", "c-0008a"] as const;

/** the operator's chosen figures lead; the earlier experiments follow */
const ORDER = [
  "14b", "14c", "14d",
  "fig13", "t6g", "fig4", "fig6", "fig8", "fig9", "fig21",
  "fig47", "fig48", "fig49", "fig50", "fig50b", "fig50c", "fig51", "fig52", "fig53", "fig54", "fig55", "fig57",
  "t47", "t35", "mixed14", "fig14", "mixed14-splits",
];

const TITLES: Record<string, string> = {
  "14b": "Fig. 14b — the station quartic with 7·U6",
  "14c": "Fig. 14c — the asymmetric station cubic with 7·U6",
  "14d": "Fig. 14d — the station cubic with 5·U4",
  fig4: "T2, T3 — family card 4",
  fig6: "T3, T4 — family card 6",
  fig8: "T4, T5 — family card 8",
  fig9: "Fig. 9 — the eye of T2, T3",
  fig21: "Fig. 21 — T2, T3 joined to T4, T5 at (1, 1)",
  fig13: "Fig. 13 — u = 4·U3, v = a bent station cubic",
  t6g: "the exp notes' bend — x = T6(g), g = (t + t³)/2 (17 crossings, degree 18)",
  fig47: "Fig. 47 — the PH rule, (u + iv)² (Fig. 57 is this same curve)",
  fig48: "Fig. 48 — the PH rule, mirrored: (u − iv)²",
  fig49: "Fig. 49 — the cube, (u + iv)³",
  fig50: "Fig. 50 — the fourth power, y′ = 4u³v − 4uv³ (the algebra)",
  fig50b: "Fig. 50b — the page's rule, y′ = 4u³v − 4uv²",
  fig50c: "Fig. 50c — the page's rule, y′ = 4u³v − 4uv²",
  fig51: "Fig. 51 — each coordinate its own square, (u², v²)",
  fig52: "Fig. 52 — the PH rule, quarter-turned: (2uv, u² − v²)",
  fig53: "Fig. 53 — the sum of squares: (u² + v², 2uv)",
  fig54: "Fig. 54 — the PH rule plus the speed: (u² − v² + u, 2uv)",
  fig55: "Fig. 55 — the difference: (u² − v², u v)",
  fig57: "Fig. 57 — the PH curve of T4, T7's own speed pair",
  t47: "T4, T7 — the Chebyshev pair",
  t35: "T3, T5 — the Chebyshev pair",
  mixed14: "Fig. 14 — the mixed pair, the same curve as the 48-span fig14 export",
  fig14: "Fig. 14 — the station-based export (48 spans)",
  "mixed14-splits": "the split points — where the chain is cut",
};

interface ChainJson {
  format?: string;
  name?: string;
  title?: string;
  fixedTitle?: boolean;
  collection?: string;
  formula?: { x?: string; y?: string; u?: string; v?: string; rule?: string; box?: string };
  note?: string;
  tolerance?: number;
  maxSpans?: number;
  tier?: "exact" | "fitted" | "sampled";
  copyOf?: string;
  zoom?: boolean;
  formulaKind?: "polynomial" | "rational" | "fit" | "sampled" | "drawing";
  spanRule?: {
    degree: number;
    target: number;
    previousSpans: number;
    previousWorstPercent: number;
    errorPercent: number;
  };
  underlay?: { shown: boolean; spans?: number; worstPercent?: number };
  underlayShown?: boolean;
  errorReference?: string;
  spansTotal?: number;
  box?: { x0: number; y0: number; x1: number; y1: number; width: number; height: number };
  chain?: { spans?: number; worstPercentOfReference?: number };
  chains?: Array<{ name?: string; referenceSize?: number; spanRule?: unknown; chain?: { spans?: number; worstPercentOfReference?: number } }>;
  deviation?: { maxRelativeToSize?: number; note?: string };
  svg?: { widthMm?: number; heightMm?: number; view?: { x?: number; y?: number; side?: number } };
  figure?: string;
}

const chainPieces = (j: ChainJson): ExportChain[] => {
  if (j.chains?.length) {
    return j.chains.map((c, i) => ({
      name: c.name ?? `chain ${i + 1}`,
      spans: c.chain?.spans ?? 0,
      percent: c.chain?.worstPercentOfReference ?? 0,
      reference: j.errorReference ?? "the curve's size",
    }));
  }
  if (j.chain) {
    return [
      {
        name: j.name ?? "",
        spans: j.chain.spans ?? 0,
        percent: j.chain.worstPercentOfReference ?? 0,
        reference: j.errorReference ?? "the curve's size",
      },
    ];
  }
  return [];
};

export function cubicExports(exportDir = "out/chebyshev"): CubicExport[] {
  const dir = path.join(repoRoot(), exportDir);
  if (!existsSync(dir)) return [];
  const ids = readdirSync(dir)
    .filter((f) => f.endsWith(".svg"))
    .map((f) => f.replace(/\.svg$/, ""))
    // The G3 pair was taken off at the operator's word; fig14 is listed beside mixed14 because it
    // is chosen. The three fitted curves — the involute, the Euler spiral and the log spiral — have
    // their own page (/euler-log-chains/) until the chained Pythagorean construction is recovered:
    // the operator, 2026-12-08: "those horrible fits ... those numbers cant be right ... take them
    // out of this page, make a separate page just for those".
    .filter((id) => id !== "g3pair" && !(CARRIED_ELSEWHERE as readonly string[]).includes(id));
  const rank = (id: string) => {
    const at = ORDER.indexOf(id);
    return at === -1 ? ORDER.length : at;
  };
  ids.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));

  return ids.map((id) => exportFor(id, exportDir));
}

/** one export by id, whether or not the ledger lists it (the fitted three are carried elsewhere) */
export function cubicExport(id: string, exportDir = "out/chebyshev"): CubicExport | null {
  const dir = path.join(repoRoot(), exportDir);
  if (!existsSync(path.join(dir, `${id}.svg`))) return null;
  return exportFor(id, exportDir);
}

function exportFor(id: string, exportDir = "out/chebyshev"): CubicExport {
  {
    const dir = path.join(repoRoot(), exportDir);
    const raw = readFileSync(path.join(dir, `${id}.svg`), "utf8");
    const start = raw.indexOf("<svg");
    const end = raw.lastIndexOf("</svg>");
    const svg = start === -1 ? "" : raw.slice(start, end + 6);
    const jsonPath = path.join(dir, `${id}.json`);
    const fallbackTitle = TITLES[id] ?? (catalogueNames.has(id) ? `${catalogueNames.get(id)} (${id})` : id);

    if (!existsSync(jsonPath)) {
      return {
        id,
        title: fallbackTitle,
        formula: { x: "", y: "", box: "" },
        note: "a working drawing: it shows the cuts, it is not a curve of its own",
        spans: 0,
        chains: [],
        svg,
        kind: "working drawing",
      } as CubicExport;
    }

    const j = JSON.parse(readFileSync(jsonPath, "utf8")) as ChainJson;
    // an export writes its own title and collection; a panel name beats a bare uid
    const title = j.title ?? fallbackTitle;
    const collection = j.collection === "exp" ? ("exp" as const) : undefined;

    if (j.format === "curve-lab.chebyshev-export/1") {
      const u = j.formula?.u ?? "";
      const v = j.formula?.v ?? "";
      const rule = j.formula?.rule ?? "the square rule";
      return {
        id,
        title,
        formula: {
          x: `x = ∫(u² − v²), u = ${u}`,
          y: `y = ∫2uv, v = ${v}`,
          box: `${rule}; t ∈ [−1,1]`,
        },
        note: j.deviation?.note,
        spans: j.chain?.spans ?? 0,
        chains: [
          {
            name: "the station-based chain",
            spans: j.chain?.spans ?? 0,
            percent: (j.deviation?.maxRelativeToSize ?? 0) * 100,
            reference: "the curve's size (long side)",
          },
        ],
        svg,
        kind: "earlier export",
      } as CubicExport;
    }

    const chains = chainPieces(j);
    return {
      id,
      title,
      formula: {
        x: j.formula?.x ?? "",
        y: j.formula?.y ?? "",
        box: j.formula?.box ?? "",
      },
      box: j.box,
      view: j.svg?.view && Number.isFinite(j.svg.view.x) && Number.isFinite(j.svg.view.y) && Number.isFinite(j.svg.view.side)
        ? { x: Number(j.svg.view.x), y: Number(j.svg.view.y), side: Number(j.svg.view.side) }
        : undefined,
      note: j.note,
      spans: j.spansTotal ?? chains.reduce((s, c) => s + c.spans, 0),
      chains,
      tolerance: j.tolerance,
      maxSpans: j.maxSpans,
      tier: j.tier,
      copyOf: j.copyOf,
      zoom: j.zoom,
      formulaKind: j.formulaKind,
      collection,
      fixedTitle: j.fixedTitle,
      spanRule: j.spanRule,
      underlay: j.underlay ?? (j.underlayShown ? { shown: true } : undefined),
      ruleApplied: Boolean(j.spanRule) || Boolean(j.chains?.some((c) => c.spanRule)) || Boolean(j.underlayShown),
      svg,
      widthMm: j.svg?.widthMm,
      heightMm: j.svg?.heightMm,
      kind: "chain",
    } as CubicExport;
  }
}

/** the export's own files, for the links under a card */
export function exportFiles(id: string, exportDir = "out/chebyshev"): { svg: string; json: string | null } {
  return {
    svg: `${exportDir}/${id}.svg`,
    json: existsSync(path.join(repoRoot(), exportDir, `${id}.json`)) ? `${exportDir}/${id}.json` : null,
  };
}

/**
 * The card's display number on a ledger page, with the source figure kept as provenance:
 * "Fig. 14b — the station quartic with 7·U6" shown as
 * "Fig. 3 — the station quartic with 7·U6 (page Fig. 14b)".
 * The id, the files and the saved rating are untouched by this.
 */
export function ledgerLabel(title: string, n: number): string {
  const m = title.match(/^Fig\.\s*([0-9]+[a-z]?)\s*—\s*(.+)$/);
  if (m) return `Fig. ${n} — ${m[2]} (page Fig. ${m[1]})`;
  // a title that is not a figure, e.g. "T2, T3 — family card 4": the dash becomes a bracket
  return `Fig. ${n} — ${title.replace(/^(.+?) — (.+)$/, "$1 ($2)")}`;
}
