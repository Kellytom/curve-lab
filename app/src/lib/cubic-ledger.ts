/**
 * app/src/lib/cubic-ledger.ts — the groups and tables of the cubic-chain ledger.
 *
 * /cubic-chains/ and /cubic-chains-simple/ are the same page; the second adds a simplify
 * button to every card. Both read their groups from here, so the two cannot drift.
 * The numbers come from each export's JSON (`cubic-exports.ts`); nothing is typed twice.
 */
import { CARRIED_ELSEWHERE, cubicExports, type CubicExport } from "./cubic-exports.ts";
import { readFigureNotes } from "./figure-notes.ts";
import { chosenCurves } from "./curve-notes.ts";

export interface LedgerItem {
  e: CubicExport;
  n: number | null;
}
export interface LedgerGroup {
  id: string;
  title: string;
  lede: string;
  items: LedgerItem[];
}
export interface ChoosePage {
  href: string;
  title: string;
  what: string;
  why: string;
}
export interface LedgerNote {
  stars?: number;
  chosen?: boolean;
}
export interface PlateRow {
  uid: string;
  name?: string;
  importance: number;
}

export interface Ledger {
  dir: string;
  groups: LedgerGroup[];
  choosePages: ChoosePage[];
  notes: Map<string, LedgerNote>;
  elsewhere: Array<{ id: string; title: string; page: string; stars: number }>;
  platesWithoutChain: PlateRow[];
  platesCount: number;
  tens: number;
  drawings: number;
}

/** the mixed-pair family together: Fig. 14 and its three siblings, then the asked set */
const CHOSEN = ["14b", "14c", "14d", "mixed14", "fig14", "zeta-spiral"];

/** the sixteen the operator named on 2026-12-08, from /chebyshev/ and /chebyshev-search/ */
const ASKED = [
  "fig13",
  "t6g",
  "fig4",
  "fig6",
  "fig8",
  "fig9",
  "fig21",
  // every rule figure the operator named, 47 to 55 (including the variants 48, 51–54),
  // and 57, which is 47's geometry and is listed anyway because it was asked for by name
  ...["47", "48", "49", "50", "50b", "50c", "51", "52", "53", "54", "55", "57"].map((n) => `fig${n}`),
];

export async function cubicLedger(self = "/cubic-chains/", exportDir = "out/chebyshev"): Promise<Ledger> {
  const exports = cubicExports(exportDir);
  const figureNotes = (await readFigureNotes()).figures as Array<{
    id: string;
    page?: string;
    title: string;
    stars: number;
    chosen?: boolean;
    source?: string;
  }>;
  const notes = new Map<string, LedgerNote>(
    figureNotes.map((f) => [f.id, { stars: f.stars, chosen: f.chosen }]),
  );
  // figures chosen on another page (the zeta spiral, for one) have no export card here,
  // so the ledger lists them by name, rating and page; this is the one place to see them
  const elsewhere = figureNotes
    .filter((f) => f.chosen && !exports.some((e) => e.id === f.id))
    .map((f) => ({ id: f.id, title: f.title, page: f.page ?? "", stars: f.stars }));
  const plates = (await chosenCurves()) as PlateRow[];
  const exportById = new Map(exports.map((e) => [e.id, e]));
  // a chosen plate with its own card below is not drawn again here
  const platesWithoutChain = plates.filter(
    (c) => !exportById.has(c.uid) && !(CARRIED_ELSEWHERE as readonly string[]).includes(c.uid),
  );
  const tens = plates.filter((c) => c.importance === 10).length;
  // one list of groups, each id taken once, so a card cannot be listed twice
  const shown = new Set<string>();
  const pick = (ids: string[]) =>
    ids
      .map((id) => exports.find((e) => e.id === id))
      .filter((e): e is CubicExport => Boolean(e))
      .filter((e) => {
        if (shown.has(e.id)) return false;
        shown.add(e.id);
        return true;
      });
  // Fig. 17b sits immediately after Fig. 17 (fig50): the same curve, zoomed in
  ASKED.splice(ASKED.indexOf("fig50") + 1, 0, "fig50d");
  const chosen = pick(CHOSEN);
  const asked = pick(ASKED);
  const earlier = pick(["t47", "t35"]);
  // every chosen catalogue curve: divided by what the chain actually is, because that is the
  // difference a reader acts on: an exact curve can be trusted span by span, a fitted one
  // carries a measured error, and a sampled one follows a drawing rather than a formula.
  // only curves the operator has actually chosen: a file on disk is not a choice.
  const chosenUids = new Set(plates.map((c) => c.uid));
  const catalogueAll = exports.filter(
    (e) => !shown.has(e.id) && e.kind === "chain" && /^c-\d{4}[a-z]?$/.test(e.id) && chosenUids.has(e.id),
  );
  // the groups describe the FORMULA, not the chain: every formula here is exact except the
  // three carried on /euler-log-chains/, while the cubic chain is a fit above degree three
  const byKind = (kind: string) => catalogueAll.filter((e) => (e.formulaKind ?? "polynomial") === kind);
  const cataloguePolynomial = byKind("polynomial");
  const catalogueRational = byKind("rational");
  const catalogueSampledOnly = byKind("sampled");
  const catalogueDrawings = byKind("drawing");
  // the chosen /exp/ panels, each from its own position formula; listed at the foot
  const expPanels = exports.filter((e) => e.collection === "exp" && !shown.has(e.id));
  // a copy or a zoom sits immediately after the curve it comes from, so the pair is read together
  const withCopies = (items: CubicExport[]): CubicExport[] => {
    const byId = new Map(items.map((e) => [e.id, e]));
    const children = new Map<string, CubicExport[]>();
    for (const e of items) {
      if (e.copyOf && byId.has(e.copyOf)) {
        const list = children.get(e.copyOf) ?? [];
        list.push(e);
        children.set(e.copyOf, list);
      }
    }
    const out: CubicExport[] = [];
    const placed = new Set<string>();
    const add = (e: CubicExport) => {
      if (placed.has(e.id)) return;
      placed.add(e.id);
      out.push(e);
      for (const child of children.get(e.id) ?? []) add(child);
    };
    for (const e of items) if (!e.copyOf || !byId.has(e.copyOf)) add(e);
    for (const e of items) add(e);
    return out;
  };

  const rawGroups: Array<{ id: string; title: string; lede: string; items: CubicExport[] }> = [
    { id: "chosen", title: "The chosen figures", lede: "", items: withCopies(chosen) },
    { id: "asked", title: "The figures you asked for", lede: "", items: withCopies(asked) },
    ...(cataloguePolynomial.length
      ? [{
          id: "exact",
          title: `The chosen catalogue curves — polynomial formulae (${cataloguePolynomial.length})`,
          lede:
            "The formula is x(t), y(t) as a polynomial with rational coefficients: exact. The cubic chain reproduces it exactly only when its degree is three or less; above that the chain is a fit with the proven control-net bound, and the card prints its measured error.",
          items: withCopies(cataloguePolynomial),
        }]
      : []),
    ...(catalogueRational.length
      ? [{
          id: "fitted",
          title: `The chosen catalogue curves — rational formulae (${catalogueRational.length})`,
          lede:
            "The formula is exact: x and y are ratios of polynomials (images of the rational circle). A ratio is not a polynomial, so no cubic can reproduce a span and every chain here is a fit; the card prints the error measured at 65 points per span.",
          items: withCopies(catalogueRational),
        }]
      : []),
    ...(catalogueSampledOnly.length
      ? [{
          id: "sampled",
          title: `The chosen catalogue curves — sampled formulae (${catalogueSampledOnly.length})`,
          lede:
            "The formula contains cos or sin, so it is sampled: the chain is a fit to the formula, never an exact reproduction.",
          items: withCopies(catalogueSampledOnly),
        }]
      : []),
    ...(catalogueDrawings.length
      ? [{
          id: "drawings",
          title: `The chosen catalogue curves — stored drawings (${catalogueDrawings.length})`,
          lede:
            "Each record is a drawing: a half of a curve and its mirror, cut at the line y = x. The chain follows the stored stations (centripetal Catmull-Rom between them), and the card says so.",
          items: withCopies(catalogueDrawings),
        }]
      : []),
    { id: "earlier", title: "The earlier experiments", lede: "", items: earlier },
    { id: "drawings", title: "Working drawings", lede: "", items: pick(["mixed14-splits"]) },
    ...(expPanels.length
      ? [{
          id: "exp",
          title: `From /exp/ — the chosen composed curves (${expPanels.filter((e) => !e.zoom).length} panels, two details)`,
          lede:
            "The panels chosen on /exp/, each written from its own position formula x(t), y(t): the composed Chebyshev pairs with their bend, the blends, the pasted curves, and the curves saved on the desk. A desk curve's file says its position was integrated exactly from the desk's p and flat spots, because that is all the desk stores; nothing here draws from a speed row. The two details the operator named are square windows, a little wider than the page's zooms, and sit beside their parents.",
          items: withCopies(expPanels),
        }]
      : []),
  ];

  // the page's own numbering, in display order; the source figure stays in the title
  let figNo = 0;
  const groups: LedgerGroup[] = rawGroups.map((g) => ({
    id: g.id,
    title: g.title,
    lede: g.lede,
    items: g.items.map((e) => ({ e, n: e.kind === "working drawing" ? null : ++figNo })),
  }));

  // The pages where a curve can be chosen. Measured, not guessed.
  const choosePages: ChoosePage[] = [
    {
      href: "/chebyshev/",
      title: "the Chebyshev curves",
      what: "the family simplest first, the legs, the cross and the eye, the 45° turns, the counterbalance and the ten integration rules",
      why: "the purest set of exact curves: every figure is a formula you can rate on its shape alone",
    },
    {
      href: "/chebyshev-search/",
      title: "the seven attempts",
      what: "higher degrees, the cube rule, the bend, the mixed pairs (Figs 14–14d), the G3 pair, the station cross-ratio, the ring",
      why: "the experiments; a failure is printed as a failure, so a choice here is a choice about a direction",
    },
    {
      href: "/cubic-chains/",
      title: `the cubic chains${self === "/cubic-chains/" ? " (this page)" : ""}`,
      what: `${groups.reduce((n, g) => n + g.items.length, 0)} drawings: the chosen exports, the sixteen asked for, the chosen catalogue curves, the earlier ones, the split points and the chosen /exp/ panels`,
      why: "the curves already written for Inkscape, with their span count and measured error",
    },
    ...(self === "/cubic-chains/"
      ? [{
          href: "/cubic-chains-simple/",
          title: "the cubic chains, simple",
          what: "the same exports, each with a simplify button that halves, quarters or eighths its span count",
          why: "tuning the price of a drawing: fewer spans, with the deviation from the exported chain printed beside it",
        }]
      : [{
          href: "/cubic-chains-simple/",
          title: "the cubic chains, simple (this page)",
          what: "the same exports, each with a simplify button that halves, quarters or eighths its span count",
          why: "tuning the price of a drawing: fewer spans, with the deviation from the exported chain printed beside it",
        }]),
    {
      href: "/picks/",
      title: "the picks",
      what: "58 catalogued curves, drawn by formula, with their cuts and chains",
      why: "the catalogue's best, named by hand; it carries no rating row, so a judgement made here is made in the word, not the click",
    },
    {
      href: "/exp/",
      title: "the composed curves",
      what: "the Chebyshev pairs with the bend, the keepers and the expansions",
      why: "the hand-made reads: where a loop's balance and a leg's length are the choice",
    },
    {
      href: "/plates/",
      title: "the plates",
      what: "the book's set (2/10 and above), each with its provenance",
      why: "it already carries the 1–10 stars and the ** chosen mark, so it is the desk to compare against",
    },
    {
      href: "/zeta-spiral/",
      title: "the zeta spiral",
      what: "the Riemann–Siegel clock from 0 to 21.022040, built from rational turns",
      why: "one curve, unlike any other here: whether it belongs is a single judgement",
    },
  ];

  return {
    dir: exportDir,
    groups,
    choosePages,
    notes,
    elsewhere,
    platesWithoutChain,
    platesCount: plates.length,
    tens,
    drawings: groups.reduce((n, g) => n + g.items.length, 0),
  };
}
