/**
 * app/src/lib/turtle-gallery.ts — twenty archetypal turtle variety curves.
 *
 * Each example is a readable, line-numbered turtle script built from the
 * project's variety methods: rational elevation profiles, logistic
 * bifurcation trees and orbit sweeps, cusp pitchfork and surface slices,
 * A2/A4 catastrophe cascades, bimodal crisis maps, rational circle/torus waves
 * and Shilnikov spiral loops. The new branch, diverge, fork and spiral commands
 * supply the forking and looping geometry; the existing arc/curve/turn/drop
 * commands supply the catastrophe drops. Every script begins and ends on the
 * x-axis and is checked by tests/js/turtle.test.ts and the browser check.
 */

import { TURTLE_EXAMPLE_SCRIPT, TURTLE_EXAMPLE_SENTENCE, scaleTurtleScript } from "./turtle-commands.ts";

export type TurtleGalleryKind = "profile" | "bifurcation" | "catastrophe" | "chaos";
export type TurtleGalleryFamily = "reference" | "family-1" | "family-2" | "edits";

export interface TurtleGalleryExample {
  /** stable four-digit id inside the gallery (variants use 0023b etc.) */
  id: string;
  /** stable database-style uid, study-variety-turtle-0001 … 0044 */
  uid: string;
  name: string;
  /** the variety method consulted for this archetype */
  method: string;
  kind: TurtleGalleryKind;
  /** one sentence describing the shape and the commands that make it */
  caption: string;
  sourceSentence: string;
  script: string;
  /** gallery family grouping */
  family: TurtleGalleryFamily;
  /** for the edit copies 0024–0044: the original id that was copied */
  copyOf?: string;
  /** hold one fit family out so two cards can compare different solved curves */
  excludeFitFamilies?: string[];
}

// The compact lines below use the small construction sizes (1/2/4) and are
// scaled ×5 to the preset 5 / 10 / 20 lattice used by every displayed script.
const S = (...lines: string[]): string => scaleTurtleScript(lines.join("\n"), 5);

const GALLERY_SEEDS: Array<Omit<TurtleGalleryExample, "family">> = [
  {
    id: "0001",
    uid: "study-variety-turtle-0001",
    name: "S-curve with drop and recovery",
    method: "rational elevation profile + arc weave",
    kind: "profile",
    caption:
      "The worked S-curve: an exact-rational rise, a sharp drop, and a closing arc on the x-axis. This is the reference record study-variety-turtle-0001.",
    sourceSentence: TURTLE_EXAMPLE_SENTENCE,
    script: TURTLE_EXAMPLE_SCRIPT,
  },
  {
    id: "0002",
    uid: "study-variety-turtle-0002",
    name: "Cliff with a fork fan",
    method: "logistic bifurcation tree",
    kind: "bifurcation",
    caption:
      "A binary fork fan grows from the crest on the way into the drop; the fork ratio halves each level so the outer branches stay short.",
    sourceSentence:
      "begin with the worked S-curve, fork 2 levels at 25 degrees with length 1 and ratio 1/2 at the crest, then drop and close on the x-axis.",
    script: S(
      "begin",
      "forward 1 E",
      "arc left to 80° radius 1",
      "fork levels 2 angle 25 length 1 ratio 1/2",
      "curve left by 15° radius 2",
      "curve right by 15° radius 2",
      "turn right to S",
      "forward 1",
      "curve left to 280° radius 4",
      "arc left to 0° on x-axis",
      "end",
    ),
  },
  {
    id: "0003",
    uid: "study-variety-turtle-0003",
    name: "Pitchfork cusp arch",
    method: "cusp pitchfork slice",
    kind: "catastrophe",
    caption:
      "Two symmetric curved branches diverge from the arch crest, then the main curve closes on the x-axis like the cusp pitchfork slice z³ − a z = 0.",
    sourceSentence:
      "begin, forward 1 east, arc left to 80 degrees radius 1, diverge both ways by 35 degrees radius 2, then close with a left arc to 0 degrees on the x-axis.",
    script: S(
      "begin",
      "forward 1 E",
      "arc left to 80° radius 1",
      "diverge both by 35 radius 2",
      "arc left to 0° on x-axis",
      "end",
    ),
  },
  {
    id: "0004",
    uid: "study-variety-turtle-0004",
    name: "A2 catastrophe arch",
    method: "A2 catastrophe surface",
    kind: "catastrophe",
    caption:
      "A broad arched rise splits into a pair of straight diverging branches with a short curved neck — the A2 cliff cross-section with its two sides.",
    sourceSentence:
      "begin, forward 1 east, arc left to 70 degrees radius 2, diverge both ways by 50 degrees radius 1 forward 1, then arc left to 0 degrees on the x-axis.",
    script: S(
      "begin",
      "forward 1 E",
      "arc left to 70° radius 2",
      "diverge both by 50 radius 1 forward 1",
      "arc left to 0° on x-axis",
      "end",
    ),
  },
  {
    id: "0005",
    uid: "study-variety-turtle-0005",
    name: "Cusp surface wireframe",
    method: "projected cusp surface A3",
    kind: "catastrophe",
    caption:
      "Curved divergence at the shoulder and a nested two-level fork echo the projected cusp sheet b = z³ − a z as a small wireframe.",
    sourceSentence:
      "begin, forward 1 east, arc left to 65 degrees radius 1, diverge both ways 45 degrees radius 1 forward 1, curve left gently, fork 2 levels at 30 degrees, then close on the x-axis.",
    script: S(
      "begin",
      "forward 1 E",
      "arc left to 65° radius 1",
      "diverge both by 45 radius 1 forward 1",
      "curve left by 15° radius 1",
      "fork levels 2 angle 30 length 1 ratio 1/2",
      "arc left to 0° on x-axis",
      "end",
    ),
  },
  {
    id: "0006",
    uid: "study-variety-turtle-0006",
    name: "Swallowtail cascade",
    method: "A4 swallowtail cascade",
    kind: "catastrophe",
    caption:
      "A three-level fork nests two diverging curved branches over the S-curve drop, giving a cascade with three scales of turning.",
    sourceSentence:
      "begin, arc up to 75 degrees, fork 3 levels at 28 degrees ratio 3/5, diverge both ways 40 degrees radius 1, curve over the crest, drop S 1, recover and close on the x-axis.",
    script: S(
      "begin",
      "forward 1 E",
      "arc left to 75° radius 1",
      "fork levels 3 angle 28 length 1 ratio 3/5",
      "diverge both by 40 radius 1",
      "curve left by 15° radius 2",
      "curve right by 15° radius 2",
      "turn right to S",
      "forward 1",
      "curve left to 280° radius 4",
      "arc left to 0° on x-axis",
      "end",
    ),
  },
  {
    id: "0007",
    uid: "study-variety-turtle-0007",
    name: "Logistic bifurcation tree",
    method: "logistic bifurcation tree",
    kind: "bifurcation",
    caption:
      "A four-level fork with 22° steps and ratio 3/5 grows a period-doubling tree from the crest of the arch while the main curve closes below it.",
    sourceSentence:
      "begin, forward 1 east, arc left to 80 degrees radius 1, fork 4 levels at 22 degrees length 2 ratio 3/5, then close with a left arc to 0 degrees on the x-axis.",
    script: S(
      "begin",
      "forward 1 E",
      "arc left to 80° radius 1",
      "fork levels 4 angle 22 length 2 ratio 3/5",
      "arc left to 0° on x-axis",
      "end",
    ),
  },
  {
    id: "0008",
    uid: "study-variety-turtle-0008",
    name: "Bimodal crisis tree",
    method: "bimodal crisis map",
    kind: "chaos",
    caption:
      "Two fork clusters with different angles and lengths stand for the two humps of the bimodal crisis map f_r(x) = r x(1−x)((x−c)²+d)/(1+b x²).",
    sourceSentence:
      "begin, arc up to 75 degrees, fork 2 levels at 35 degrees, curve left gently, fork 3 levels at 28 degrees ratio 2/3, then close on the x-axis.",
    script: S(
      "begin",
      "forward 1 E",
      "arc left to 75° radius 1",
      "fork levels 2 angle 35 length 2 ratio 1/2",
      "curve left by 15° radius 1",
      "fork levels 3 angle 28 length 1 ratio 2/3",
      "arc left to 0° on x-axis",
      "end",
    ),
  },
  {
    id: "0009",
    uid: "study-variety-turtle-0009",
    name: "Diverge fan arch",
    method: "cusp pitchfork slice",
    kind: "catastrophe",
    caption:
      "Three diverge pairs fire at successive stations along the rising arch, each wider and longer than the last, like a pitchfork opening its branches.",
    sourceSentence:
      "begin the S-curve, diverge both ways by 25 degrees radius 1 at the first bend, diverges by 40 radius 2 at the crest, diverges by 55 forward 2, then drop and recover.",
    script: S(
      "begin",
      "forward 1 E",
      "arc left to 80° radius 1",
      "diverge both by 25 radius 1 forward 1",
      "curve left by 15° radius 2",
      "diverge both by 40 radius 2",
      "curve right by 15° radius 2",
      "diverge both by 55 forward 2",
      "turn right to S",
      "forward 1",
      "curve left to 280° radius 4",
      "arc left to 0° on x-axis",
      "end",
    ),
  },
  {
    id: "0010",
    uid: "study-variety-turtle-0010",
    name: "Shilnikov spiral loop",
    method: "Shilnikov rational spiral-loop",
    kind: "chaos",
    caption:
      "A rational shrinking spiral makes one full turn of four quarter arcs, with a curved branch leaving the eye as the spiral loop's return.",
    sourceSentence:
      "begin, forward 1 east, spiral left one turn radius 1 ratio 3/4, branch left 40 degrees radius 2 forward 1, curve right gently and close on the x-axis.",
    script: S(
      "begin",
      "forward 1 E",
      "spiral left turns 1 radius 1 ratio 3/4",
      "branch left by 40 radius 2 forward 1",
      "curve right by 15° radius 1",
      "arc left to 0° on x-axis",
      "end",
    ),
  },
  {
    id: "0011",
    uid: "study-variety-turtle-0011",
    name: "Expanding torus spiral",
    method: "rational circle / torus map",
    kind: "chaos",
    caption:
      "A growing spiral opens outward with ratio 5/4, while a symmetric diverge pair marks the torus wave's two departing sides.",
    sourceSentence:
      "begin, forward 1 east, spiral left one turn radius 1 ratio 5/4, diverge both ways by 30 degrees radius 1, curve left gently and close on the x-axis.",
    script: S(
      "begin",
      "forward 1 E",
      "spiral left turns 1 radius 1 ratio 5/4",
      "diverge both by 30 radius 1",
      "curve left by 15° radius 1",
      "arc right to 0° on x-axis",
      "end",
    ),
  },
  {
    id: "0012",
    uid: "study-variety-turtle-0012",
    name: "Double spiral braid",
    method: "Shilnikov spiral-loop / torus map",
    kind: "chaos",
    caption:
      "A shrinking spiral and an expanding opposite-hand spiral are joined by a short step, then a diverge pair opens at their meeting.",
    sourceSentence:
      "begin, forward 1 east, spiral left one turn radius 1 ratio 3/4, forward 1 east, spiral right one turn radius 1 ratio 5/4, diverge both ways, curve right and close.",
    script: S(
      "begin",
      "forward 1 E",
      "spiral left turns 1 radius 1 ratio 3/4",
      "forward 1 E",
      "spiral right turns 1 radius 1 ratio 5/4",
      "diverge both by 35 radius 1 forward 1",
      "curve right by 15° radius 1",
      "arc left to 0° on x-axis",
      "end",
    ),
  },
  {
    id: "0013",
    uid: "study-variety-turtle-0013",
    name: "Cusp lips with hooks",
    method: "cusp manifold",
    kind: "catastrophe",
    caption:
      "Four curved branches lift off the arch like cusp lips and hooks, two large at the shoulder and a small left hook before the drop.",
    sourceSentence:
      "begin the S-curve, branch left and right 60 degrees radius 2 forward 1, curve left gently, branch left 25 degrees radius 1 forward 2, then drop and close.",
    script: S(
      "begin",
      "forward 1 E",
      "arc left to 80° radius 1",
      "branch left by 60 radius 2 forward 1",
      "branch right by 60 radius 2 forward 1",
      "curve left by 15° radius 2",
      "branch left by 25 radius 1 forward 2",
      "curve right by 15° radius 2",
      "turn right to S",
      "forward 1",
      "curve left to 280° radius 4",
      "arc left to 0° on x-axis",
      "end",
    ),
  },
  {
    id: "0014",
    uid: "study-variety-turtle-0014",
    name: "Crisis burst",
    method: "bimodal crisis map",
    kind: "chaos",
    caption:
      "A fork with expanding ratio 3/2 and a wide diverge pair burst out of the crest in one step, the sudden explosion of a bimodal crisis.",
    sourceSentence:
      "begin the S-curve, fork 2 levels at 45 degrees length 1 ratio 3/2, diverge both ways 60 degrees forward 2, then drop and recover.",
    script: S(
      "begin",
      "forward 1 E",
      "arc left to 80° radius 1",
      "fork levels 2 angle 45 length 1 ratio 3/2",
      "diverge both by 60 forward 2",
      "curve left by 15° radius 2",
      "curve right by 15° radius 2",
      "turn right to S",
      "forward 1",
      "curve left to 280° radius 4",
      "arc left to 0° on x-axis",
      "end",
    ),
  },
  {
    id: "0015",
    uid: "study-variety-turtle-0015",
    name: "Rational circle wave",
    method: "rational circle / torus map",
    kind: "chaos",
    caption:
      "A gentle rational wave arches over with a diverge pair at the shoulder and a curved branch springing from the crest.",
    sourceSentence:
      "begin, forward 1 east, arc left to 70 degrees radius 1, diverge both ways 30 degrees radius 1 forward 1, curve left gently, branch left 35 degrees radius 2 forward 1, close on the x-axis.",
    script: S(
      "begin",
      "forward 1 E",
      "arc left to 70° radius 1",
      "diverge both by 30 radius 1 forward 1",
      "curve left by 15° radius 1",
      "branch left by 35 radius 2 forward 1",
      "arc left to 0° on x-axis",
      "end",
    ),
  },
  {
    id: "0016",
    uid: "study-variety-turtle-0016",
    name: "Logistic orbit ribbon",
    method: "logistic single-orbit sweep",
    kind: "chaos",
    caption:
      "Two straight branches leave the ribbon at different angles and the main curve waves over the crest before dropping and closing.",
    sourceSentence:
      "begin, forward 1 east, arc left to 80 degrees radius 1, curve right gently, branch left 30 degrees forward 2, curve left 30 degrees, branch right 45 degrees forward 2, drop and close.",
    script: S(
      "begin",
      "forward 1 E",
      "arc left to 80° radius 1",
      "curve right by 15° radius 1",
      "branch left by 30 forward 2",
      "curve left by 30° radius 1",
      "branch right by 45 forward 2",
      "curve right by 15° radius 2",
      "turn right to S",
      "forward 1",
      "curve left to 280° radius 4",
      "arc left to 0° on x-axis",
      "end",
    ),
  },
  {
    id: "0017",
    uid: "study-variety-turtle-0017",
    name: "Cliff and cusp branch",
    method: "rational elevation profile + cusp branch",
    kind: "catastrophe",
    caption:
      "A diverge pair opens at the crest and a second curved pair leaves the falling tail, tying the A3 cusp to the catastrophic drop.",
    sourceSentence:
      "begin the S-curve, diverge both ways 35 degrees radius 1 forward 1 at the crest, drop, diverge both ways 45 degrees radius 2 on the tail, then close.",
    script: S(
      "begin",
      "forward 1 E",
      "arc left to 80° radius 1",
      "diverge both by 35 radius 1 forward 1",
      "curve left by 15° radius 2",
      "curve right by 15° radius 2",
      "turn right to S",
      "forward 1",
      "diverge both by 45 radius 2",
      "curve left to 280° radius 4",
      "arc left to 0° on x-axis",
      "end",
    ),
  },
  {
    id: "0018",
    uid: "study-variety-turtle-0018",
    name: "Bifurcation steps",
    method: "logistic bifurcation tree",
    kind: "bifurcation",
    caption:
      "Two diverge pairs step up the arch at widening angles and a two-level fork crowns the rise before the S-curve drops home.",
    sourceSentence:
      "begin, forward 1 east, arc left to 70 degrees radius 1, diverge both ways 25 forward 1, curve left gently, diverge both ways 35 forward 2, curve left gently, fork 2 levels at 20 degrees, drop and close.",
    script: S(
      "begin",
      "forward 1 E",
      "arc left to 70° radius 1",
      "diverge both by 25 forward 1",
      "curve left by 15° radius 1",
      "diverge both by 35 forward 2",
      "curve left by 15° radius 1",
      "fork levels 2 angle 20 length 1 ratio 1/2",
      "turn right to S",
      "forward 2",
      "arc right to 0° on x-axis",
      "end",
    ),
  },
  {
    id: "0019",
    uid: "study-variety-turtle-0019",
    name: "Twin falls and forks",
    method: "bimodal two-drop forks",
    kind: "chaos",
    caption:
      "Two pairs of curved branches flank the crest and a two-level fork sits between them while the main curve makes its single sharp drop.",
    sourceSentence:
      "begin the S-curve, branch left and right 55 degrees radius 2 forward 1, fork 2 levels at 30 degrees, drop, branch left 40 degrees radius 3 forward 1, recover and close.",
    script: S(
      "begin",
      "forward 1 E",
      "arc left to 80° radius 1",
      "branch left by 55 radius 2 forward 1",
      "branch right by 55 radius 2 forward 1",
      "fork levels 2 angle 30 length 1 ratio 1/2",
      "curve left by 15° radius 2",
      "curve right by 15° radius 2",
      "turn right to S",
      "forward 1",
      "branch left by 40 radius 3 forward 1",
      "curve left to 280° radius 4",
      "arc left to 0° on x-axis",
      "end",
    ),
  },
  {
    id: "0020",
    uid: "study-variety-turtle-0020",
    name: "Variety crown",
    method: "composite variety: spiral + cusp + bifurcation",
    kind: "chaos",
    caption:
      "All four new moves meet: a shrinking spiral, a symmetric diverge pair, a two-level fork and a curved branch over the S-curve drop.",
    sourceSentence:
      "begin, forward 1 east, spiral left one turn radius 1 ratio 3/4, diverge both ways 40 degrees radius 1 forward 1, fork 2 levels at 30 degrees, branch left 50 degrees radius 2 forward 1, curve right gently and close on the x-axis.",
    script: S(
      "begin",
      "forward 1 E",
      "spiral left turns 1 radius 1 ratio 3/4",
      "diverge both by 40 radius 1 forward 1",
      "fork levels 2 angle 30 length 1 ratio 1/2",
      "branch left by 50 radius 2 forward 1",
      "curve right by 15° radius 1",
      "arc left to 0° on x-axis",
      "end",
    ),
  },
  {
    id: "0021",
    uid: "study-variety-turtle-0021",
    name: "Slow rise, E crest and S wave",
    method: "rational elevation profile + S-wave",
    kind: "profile",
    caption:
      "A slow quarter-circle climb to 90°, a right arc that carries the heading east, then a slow right arc down toward south-east and a left closing arc back to the x-axis: the typical S-shaped wave.",
    sourceSentence:
      "begin, forward 5 east, arc left to 90 degrees radius 10, arc right to 0 degrees radius 10 going east, arc right to 315 degrees radius 10 toward south-east, then arc left to 0 degrees on the x-axis.",
    script: S(
      "begin",
      "forward 1 E",
      "arc left to 90° radius 2",
      "arc right to 0° radius 2",
      "arc right to 315° radius 2",
      "arc left to 0° on x-axis",
      "end",
    ),
  },
  {
    id: "0022",
    uid: "study-variety-turtle-0022",
    name: "Vertical rise, rounded crest and S fall",
    method: "cusp pitchfork + aligned cliff crest",
    kind: "catastrophe",
    caption:
      "A vertical 5-unit climb north, a right quarter-circle to the crest heading east at 0°, a sharp right turn to 270°, then a left quarter-circle closing on the x-axis. The smoothstep cliff family aligns to the early crest; card 0023 solves the same turtle curve with the convexity rule.",
    sourceSentence:
      "begin, forward 5 north, arc right to 0 degrees radius 10, turn right to 270 degrees, arc left to 0 degrees on the x-axis, end.",
    script: [
      "begin",
      "forward 5 N",
      "arc right to 0° radius 10",
      "turn right to 270°",
      "arc left to 0° on x-axis",
      "end",
    ].join("\n"),
    excludeFitFamilies: ["convex-cliff"],
  },
  {
    id: "0023",
    uid: "study-variety-turtle-0023",
    name: "Vertical rise, rounded crest and S fall — convexity-rule solve",
    method: "convex cliff with convex rational-conic segments",
    kind: "catastrophe",
    caption:
      "The same turtle curve as 0022, solved with the convexity rule: a vertical wall, a strictly convex rational-conic rise with weight 17/24 and a convex conic fall. The first part now follows the vertical wall and circular arc instead of the smoothstep S-shape.",
    sourceSentence:
      "begin, forward 5 north, arc right to 0 degrees radius 10, turn right to 270 degrees, arc left to 0 degrees on the x-axis, end.",
    script: [
      "begin",
      "forward 5 N",
      "arc right to 0° radius 10",
      "turn right to 270°",
      "arc left to 0° on x-axis",
      "end",
    ].join("\n"),
  },
  {
    id: "0023b",
    uid: "study-variety-turtle-0023b",
    name: "0023 variation b — taller wall, radius 10 rise",
    method: "convex cliff with convex rational-conic segments",
    kind: "catastrophe",
    caption:
      "Variation of 0023: the vertical climb is 10 instead of 5 while the rise and closing radius stays 10, making the wall taller in the same crest family.",
    sourceSentence:
      "begin, forward 10 north, arc right to 0 degrees radius 10, turn right to 270 degrees, arc left to 0 degrees on the x-axis, end.",
    script: [
      "begin",
      "forward 5 N",
      "arc right to 0° radius 10",
      "turn right to 270°",
      "arc left to 0° on x-axis",
      "end",
    ]
      .map((line) => (line === "forward 5 N" ? "forward 10 N" : line))
      .join("\n"),
  },
  {
    id: "0023c",
    uid: "study-variety-turtle-0023c",
    name: "0023 variation c — wider rise arc, radius 15",
    method: "convex cliff with convex rational-conic segments",
    kind: "catastrophe",
    caption:
      "Variation of 0023: the climb stays 5 while the rise quarter-circle is radius 15, shifting the crest alignment and widening the rounded approach.",
    sourceSentence:
      "begin, forward 5 north, arc right to 0 degrees radius 15, turn right to 270 degrees, arc left to 0 degrees on the x-axis, end.",
    script: [
      "begin",
      "forward 5 N",
      "arc right to 0° radius 15",
      "turn right to 270°",
      "arc left to 0° on x-axis",
      "end",
    ].join("\n"),
  },
  {
    id: "0023d",
    uid: "study-variety-turtle-0023d",
    name: "0023 variation d — taller wall and radius 15 rise",
    method: "convex cliff with convex rational-conic segments",
    kind: "catastrophe",
    caption:
      "Variation of 0023 with both changes: a 10-unit wall and a radius 15 rise, giving a broader crest and a longer closing arc.",
    sourceSentence:
      "begin, forward 10 north, arc right to 0 degrees radius 15, turn right to 270 degrees, arc left to 0 degrees on the x-axis, end.",
    script: [
      "begin",
      "forward 5 N",
      "arc right to 0° radius 15",
      "turn right to 270°",
      "arc left to 0° on x-axis",
      "end",
    ]
      .map((line) => (line === "forward 5 N" ? "forward 10 N" : line))
      .join("\n"),
  },
];

const familyOf = (id: string): TurtleGalleryFamily => {
  if (id === "0001") return "reference";
  if (id.startsWith("0023")) return "family-2";
  return "family-1";
};
const BASE_GALLERY: TurtleGalleryExample[] = GALLERY_SEEDS.map((seed) => ({
  ...seed,
  family: familyOf(seed.id),
}));
const EDIT_SOURCE_IDS = BASE_GALLERY.filter((example) => example.family === "family-1");
const EDIT_COPIES: TurtleGalleryExample[] = EDIT_SOURCE_IDS.map((original, index) => {
  const newId = String(24 + index).padStart(4, "0");
  return {
    ...original,
    id: newId,
    uid: `study-variety-turtle-${newId}`,
    name: `${original.name} — edit copy of ${original.id}`,
    family: "edits",
    copyOf: original.id,
  };
});

export const TURTLE_GALLERY: TurtleGalleryExample[] = [...BASE_GALLERY, ...EDIT_COPIES];

export const turtleGalleryByUid = (uid: string): TurtleGalleryExample | null =>
  TURTLE_GALLERY.find((example) => example.uid === uid) ?? null;

export const TURTLE_GALLERY_METHODS = [...new Set(TURTLE_GALLERY.map((example) => example.method))];
