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
  note?: string;
  spans: number;
  chains: ExportChain[];
  tolerance?: number;
  /** the SVG markup alone: no XML prolog, so it can sit inline in the page */
  svg: string;
  widthMm?: number;
  heightMm?: number;
  /** chain: the per-figure export; earlier: the station-based Fig. 14 export;
      drawing: a working drawing with no JSON of its own */
  kind: "chain" | "earlier export" | "working drawing";
}

/** the operator's chosen figures lead; the earlier experiments follow */
const ORDER = ["14b", "14c", "14d", "g3pair", "t47", "t35", "mixed14", "fig14", "mixed14-splits"];

const TITLES: Record<string, string> = {
  "14b": "Fig. 14b — the station quartic with 7·U6",
  "14c": "Fig. 14c — the asymmetric station cubic with 7·U6",
  "14d": "Fig. 14d — the station cubic with 5·U4",
  g3pair: "the G3 join — T4, T7 with T6, T7",
  t47: "T4, T7 — the Chebyshev pair",
  t35: "T3, T5 — the Chebyshev pair",
  mixed14: "Fig. 14 — the mixed pair",
  fig14: "Fig. 14 — the station-based export (48 spans)",
  "mixed14-splits": "the split points — where the chain is cut",
};

interface ChainJson {
  format?: string;
  name?: string;
  formula?: { x?: string; y?: string; u?: string; v?: string; rule?: string; box?: string };
  note?: string;
  tolerance?: number;
  errorReference?: string;
  spansTotal?: number;
  chain?: { spans?: number; worstPercentOfReference?: number };
  chains?: Array<{ name?: string; referenceSize?: number; chain?: { spans?: number; worstPercentOfReference?: number } }>;
  deviation?: { maxRelativeToSize?: number; note?: string };
  svg?: { widthMm?: number; heightMm?: number };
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

export function cubicExports(): CubicExport[] {
  const dir = path.join(repoRoot(), "out", "chebyshev");
  if (!existsSync(dir)) return [];
  const ids = readdirSync(dir)
    .filter((f) => f.endsWith(".svg"))
    .map((f) => f.replace(/\.svg$/, ""));
  const rank = (id: string) => {
    const at = ORDER.indexOf(id);
    return at === -1 ? ORDER.length : at;
  };
  ids.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));

  return ids.map((id) => {
    const raw = readFileSync(path.join(dir, `${id}.svg`), "utf8");
    const start = raw.indexOf("<svg");
    const end = raw.lastIndexOf("</svg>");
    const svg = start === -1 ? "" : raw.slice(start, end + 6);
    const jsonPath = path.join(dir, `${id}.json`);
    const title = TITLES[id] ?? id;

    if (!existsSync(jsonPath)) {
      return {
        id,
        title,
        formula: { x: "", y: "", box: "" },
        note: "a working drawing: it shows the cuts, it is not a curve of its own",
        spans: 0,
        chains: [],
        svg,
        kind: "working drawing",
      } as CubicExport;
    }

    const j = JSON.parse(readFileSync(jsonPath, "utf8")) as ChainJson;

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
      note: j.note,
      spans: j.spansTotal ?? chains.reduce((s, c) => s + c.spans, 0),
      chains,
      tolerance: j.tolerance,
      svg,
      widthMm: j.svg?.widthMm,
      heightMm: j.svg?.heightMm,
      kind: "chain",
    } as CubicExport;
  });
}

/** the export's own files, for the links under a card */
export function exportFiles(id: string): { svg: string; json: string | null } {
  const dir = path.join("out", "chebyshev");
  return {
    svg: `${dir}/${id}.svg`,
    json: existsSync(path.join(repoRoot(), dir, `${id}.json`)) ? `${dir}/${id}.json` : null,
  };
}
