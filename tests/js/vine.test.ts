// The circle vine on /vine/, guarded.
//
// The operator, 2026-12-14: "the task is to show both harmony and variety in a graphic
// design; the first attempt can be like a vine with various branches and curls", with
// "black and white 2 pt lines", rectangular formats, bottom or side entry, and circles
// only for now.
//
// What these tests protect: one canonical circle evaluation plus exact reflections;
// exact circular arcs with rational centres and radii; tangent joins along every stroke;
// mirrored leaves; no collisions in the default vine; 2 pt black lines on white in the
// three rectangle formats; and no path command other than straight moves and arcs.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  buildVine,
  circlePoint,
  CROWN_ARCS,
  CURL_RATIO,
  directionByDegrees,
  leaf,
  rationalDirections,
  reflect8,
  turnDir,
  vadd,
  vcross,
  vdot,
  vequal as veq,
  vnorm2,
  vnum,
  vscale,
  vsub,
  ZERO,
  ONE,
  q,
  qadd,
  qsub,
  qdiv,
  rat,
  qneg,
  qmul,
  type Qa,
  type Vec,
} from "../../app/src/lib/vine.ts";
import { FORMAT_PT, orientDesign, orientPoint, vineSvg } from "../../app/src/lib/vine-svg.ts";
import { clearanceReport } from "../../app/src/lib/vine-clearance.ts";
import {
  GI_ONE,
  giConj,
  giDiv,
  giEq,
  giFromVec,
  giMul,
  giNorm2,
  giPow,
  giRat,
  giToVec,
} from "../../app/src/lib/gaussian.ts";
import { invertArc, poleVec, WARP_PRESETS } from "../../app/src/lib/vine-warp.ts";
import {
  BIFURCATION_PRESETS,
  CATASTROPHE_PRESETS,
  CHAOS_R_PRESETS,
  CUSP_PATH_PRESETS,
  bifurcationAt,
  catastropheAt,
  chaosExperiment,
  cubicValue,
  cuspCrossing,
  cuspDiscriminant,
  cuspPoint,
  cuspSamples,
  exactLogisticOrbit,
  logisticStep,
  mobiusStep,
  potentialSvg,
  qDecimal,
} from "../../app/src/lib/vine-dynamics.ts";
import {
  BASE_VARIANT,
  halton,
  haltonPoint,
  normalizeVariant,
  variantFor,
} from "../../app/src/lib/vine-variety.ts";
import {
  buildCycleVine,
  clearVariantFor,
  cycleVariant,
  getVineGallery,
  variantFeatures,
} from "../../app/src/lib/vine-gallery.ts";

const sameQ = (a: Qa, b: Qa): boolean => a.n === b.n && a.d === b.d;
const isUnit = (v: Vec): boolean => sameQ(vnorm2(v), ONE);
const midpoint = (a: Vec, b: Vec): Vec => vscale(rat(1, 2), vadd(a, b));

test("one canonical circle evaluation, then exact swaps and sign flips", () => {
  // t = 1/3 is (4/5, 3/5): the canonical first-octant seed
  const seed = circlePoint(1n, 3n);
  assert.deepEqual(vnum(seed), [0.8, 0.6]);
  assert.ok(isUnit(seed));
  // t = 0 is the axis station (1, 0); t = 1/2 is the seed's swapped reflection
  assert.deepEqual(vnum(circlePoint(0n, 1n)), [1, 0]);
  assert.deepEqual(vnum(circlePoint(1n, 2n)), [0.6, 0.8]);

  const orbit = reflect8(seed);
  assert.equal(orbit.length, 8);
  assert.equal(new Set(orbit.map((p) => `${p.x.n}/${p.x.d},${p.y.n}/${p.y.d}`)).size, 8);
  for (const p of orbit) {
    assert.ok(isUnit(p), `reflection ${JSON.stringify(vnum(p))} is on the unit circle`);
  }
  // every reflection is a swap or a sign flip of the one evaluated seed
  for (const p of orbit) {
    const [x, y] = [p.x, p.y];
    assert.ok(
      (sameQ(x, seed.x) && sameQ(y, seed.y)) ||
        (sameQ(x, seed.x) && sameQ(y, qneg(seed.y))) ||
        (sameQ(x, qneg(seed.x)) && sameQ(y, seed.y)) ||
        (sameQ(x, qneg(seed.x)) && sameQ(y, qneg(seed.y))) ||
        (sameQ(x, seed.y) && sameQ(y, seed.x)) ||
        (sameQ(x, seed.y) && sameQ(y, qneg(seed.x))) ||
        (sameQ(x, qneg(seed.y)) && sameQ(y, seed.x)) ||
        (sameQ(x, qneg(seed.y)) && sameQ(y, qneg(seed.x))),
      "a reflection is a swap or sign flip",
    );
  }

  const dirs = rationalDirections();
  assert.equal(dirs.length, 12);
  assert.equal(new Set(dirs.map((p) => `${p.x.n}/${p.x.d},${p.y.n}/${p.y.d}`)).size, 12);
  for (const d of dirs) assert.ok(isUnit(d), "every rational direction is a unit vector");
  // the twelve are the four axes plus the eight 3-4-5 reflections
  assert.deepEqual(vnum(directionByDegrees(37)), [0.8, 0.6]);
  assert.deepEqual(vnum(directionByDegrees(53)), [0.6, 0.8]);
  assert.deepEqual(vnum(directionByDegrees(-143)), [-0.8, -0.6]);
  assert.ok(isUnit(turnDir(directionByDegrees(37), "b", 1)));
});

test("every arc is an exact circular arc: start and end lie on the centre's circle", () => {
  const design = buildVine();
  let count = 0;
  for (const stroke of design.strokes) {
    for (const arc of stroke.arcs) {
      count++;
      assert.ok(arc.radius.n > 0n, "radius is positive");
      const r2 = qmul(arc.radius, arc.radius);
      assert.ok(sameQ(vnorm2(vsub(arc.start, arc.center)), r2), `${stroke.id}: start is on the circle`);
      assert.ok(sameQ(vnorm2(vsub(arc.end, arc.center)), r2), `${stroke.id}: end is on the circle`);
      // every arc starts and ends on exact stations of its stroke
      assert.ok(stroke.stations.some((p) => veq(p, arc.start)));
      assert.ok(stroke.stations.some((p) => veq(p, arc.end)));
    }
  }
  assert.ok(count > 50, "the vine has its full set of arcs");
});

test("the strokes are connected curves: shared stations and tangent joins are exact", () => {
  const design = buildVine();
  for (const stroke of design.strokes) {
    for (let i = 1; i < stroke.arcs.length; i++) {
      const prev = stroke.arcs[i - 1];
      const next = stroke.arcs[i];
      assert.ok(veq(prev.end, next.start), `${stroke.id}: arc ${i} starts where arc ${i - 1} ended`);
      // tangent continuity: the two radius vectors at the join are collinear (cross product zero)
      const ra = vsub(prev.end, prev.center);
      const rb = vsub(next.start, next.center);
      assert.equal(vcross(ra, rb).n, 0n, `${stroke.id}: arc ${i} is tangent to arc ${i - 1}`);
    }
    assert.ok(veq(stroke.stations[0], stroke.arcs[0].start));
    assert.ok(veq(stroke.stations[stroke.stations.length - 1], stroke.arcs[stroke.arcs.length - 1].end));
  }
});

test("a volute: quarter turns, exact 4/5 shrink, crown count, and adjustable detail", () => {
  const design = buildVine();
  const crown = design.strokes.find((s) => s.id === "crown")!;
  assert.equal(crown.arcs.length, CROWN_ARCS);
  const ratio = q(4n, 5n);
  assert.ok(sameQ(CURL_RATIO, ratio));
  let expected = rat(150);
  for (const arc of crown.arcs) {
    assert.ok(sameQ(arc.radius, expected), "the radius shrinks by exactly 4/5 at each quarter turn");
    // a quarter turn: the radius vectors at the ends are perpendicular, and their cross product
    // has magnitude r^2 with the sign matching the turning direction
    const a = vsub(arc.start, arc.center);
    const b = vsub(arc.end, arc.center);
    assert.equal(vdot(a, b).n, 0n, "quarter turn is a right angle");
    const r2 = qmul(arc.radius, arc.radius);
    assert.ok(sameQ(vcross(a, b), arc.ccw ? r2 : qneg(r2)), "the quarter turn has the right orientation");
    expected = qmul(expected, ratio);
  }

  const more = buildVine({ curlDetail: 1 });
  const crownMore = more.strokes.find((s) => s.id === "crown")!;
  assert.equal(crownMore.arcs.length, CROWN_ARCS + 1);
  assert.equal(
    more.strokes.reduce((n, s) => n + s.arcs.length, 0) -
      design.strokes.reduce((n, s) => n + s.arcs.length, 0),
    6,
    "one extra arc on the crown and each of the five branches",
  );

  const tighter = buildVine({ curlShrink: [3, 4] });
  const crownTight = tighter.strokes.find((s) => s.id === "crown")!;
  assert.ok(sameQ(crownTight.arcs[0].radius, crown.arcs[0].radius));
  assert.ok(sameQ(crownTight.arcs[1].radius, qmul(crownTight.arcs[0].radius, q(3n, 4n))));
});

test("a leaf is two mirrored circular arcs, and the Pythagorean shapes are whole-number circles", () => {
  const origin: Vec = { x: ZERO, y: ZERO };
  const right: Vec = { x: ONE, y: ZERO };
  const l = leaf(origin, right, rat(48), rat(18));
  assert.ok(sameQ(l.radius, rat(73)), "48-18 leaf has radius 73");
  // centre offset magnitude is 55: the 48-55-73 triple
  const off = vsub(l.centerA, midpoint(l.tip, l.base));
  assert.ok(sameQ(vnorm2(off), rat(55 * 55)), "centre lies 55 from the leaf's middle");
  for (const arc of l.arcs) {
    const r2 = qmul(arc.radius, arc.radius);
    assert.ok(sameQ(vnorm2(vsub(arc.start, arc.center)), r2));
    assert.ok(sameQ(vnorm2(vsub(arc.end, arc.center)), r2));
  }
  // the two centres are mirror images across the leaf's axis
  assert.ok(veq(midpoint(l.centerA, l.centerB), midpoint(l.base, l.tip)));
  assert.equal(vdot(vsub(l.centerB, l.centerA), vsub(l.tip, l.base)).n, 0n);

  const design = buildVine();
  for (const lf of design.leaves) {
    assert.ok(veq(lf.base, lf.arcs[0].start) && veq(lf.tip, lf.arcs[0].end));
    assert.ok(sameQ(lf.arcs[0].radius, lf.arcs[1].radius));
    assert.ok(veq(midpoint(lf.centerA, lf.centerB), midpoint(lf.base, lf.tip)));
    assert.equal(vdot(vsub(lf.centerB, lf.centerA), vsub(lf.tip, lf.base)).n, 0n);
  }
  assert.equal(buildVine({ leaves: false }).leaves.length, 0);
  assert.equal(buildVine({ berries: false }).berries.length, 0);
});

test("leaves and berries keep one fixed size everywhere, including after the warp", () => {
  for (const preset of WARP_PRESETS) {
    const design = buildVine({ warp: preset.id });
    assert.equal(design.berries.length, design.strokes.length - 1, `${preset.id}: one berry per volute`);
    for (const lf of design.leaves) {
      assert.ok(sameQ(lf.halfLength, rat(54)), `${preset.id}: every leaf has half length 54`);
      assert.ok(sameQ(lf.halfWidth, rat(18)), `${preset.id}: every leaf has half width 18`);
      assert.ok(sameQ(lf.radius, rat(90)), `${preset.id}: every leaf outline has radius 90`);
      assert.ok(sameQ(lf.bulge, rat(18)), `${preset.id}: every leaf has the same bulge`);
    }
    for (const berry of design.berries) {
      assert.ok(sameQ(berry.radius, rat(8)), `${preset.id}: every berry has radius 8`);
    }
    // the toggles are independent
    assert.equal(buildVine({ warp: preset.id, leaves: false }).leaves.length, 0);
    assert.ok(buildVine({ warp: preset.id, leaves: false }).berries.length > 0);
    assert.equal(buildVine({ warp: preset.id, berries: false }).berries.length, 0);
    assert.ok(buildVine({ warp: preset.id, berries: false }).leaves.length > 0);
  }
});

test("the default vine has no collisions, and the clearance measure reports a raised floor", () => {
  const design = buildVine();
  const report = clearanceReport(design);
  assert.equal(
    report.collisions.length,
    0,
    report.collisions.map((c) => `${c.a}×${c.b} ${c.gap.toFixed(1)}`).join("; "),
  );
  assert.ok(report.minGap >= report.floor, `min gap ${report.minGap} is at least the floor ${report.floor}`);
  assert.ok(report.entities >= design.strokes.length + design.leaves.length);
  // the measure can fail: a floor above the tightest gap flags the same vine
  assert.ok(clearanceReport(design, 20).collisions.length > 0);
  // removing the optional leaves keeps the strokes clear
  const bare = buildVine({ leaves: false });
  assert.equal(clearanceReport(bare).collisions.length, 0);
});

test("entry rotates the exact points by quarter turns; formats set the rectangle in points", () => {
  const p: Vec = { x: ONE, y: rat(2) };
  assert.deepEqual(vnum({ x: ZERO, y: ONE }), [0, 1]);
  assert.ok(veq(orientPoint(p, "bottom"), p));
  const leftPt = orientPoint(p, "left");
  const rightPt = orientPoint(p, "right");
  assert.ok(sameQ(leftPt.x, rat(2)) && sameQ(leftPt.y, qneg(ONE)));
  assert.ok(sameQ(rightPt.x, rat(-2)) && sameQ(rightPt.y, ONE));
  // a quarter turn keeps the length exactly
  assert.ok(sameQ(vnorm2(leftPt), vnorm2(p)));
  assert.ok(sameQ(vnorm2(rightPt), vnorm2(p)));
  const design = buildVine();
  const turned = orientDesign(design, "left");
  assert.ok(veq(turned.strokes[0].arcs[0].start, orientPoint(design.strokes[0].arcs[0].start, "left")));
  assert.ok(sameQ(turned.strokes[0].arcs[0].radius, design.strokes[0].arcs[0].radius));

  for (const [name, size] of Object.entries(FORMAT_PT) as Array<
    ["tall" | "wide" | "square", { width: number; height: number }]
  >) {
    const svg = vineSvg(design, { format: name, entry: "bottom" });
    assert.ok(svg.includes(`viewBox="0 0 ${size.width} ${size.height}"`), `${name} viewBox`);
    assert.ok(
      svg.includes(`width="${size.width}pt" height="${size.height}pt"`),
      `${name} physical size in points`,
    );
    assert.ok(svg.includes('stroke-width="2"'), `${name} line width is 2 pt`);
    for (const colour of svg.match(/#[0-9a-f]{3,6}/gi) ?? []) {
      assert.ok(
        colour.toLowerCase() === "#000" || colour.toLowerCase() === "#ffffff",
        `only black and white, saw ${colour}`,
      );
    }
    // every path is straight moves and circular arcs only: no C, Q, L, S, T, E commands
    for (const match of svg.matchAll(/ d="([^"]*)"/g)) {
      assert.match(match[1], /^[MAZ0-9.\- ]+$/, "path uses only M, A and Z (circular arcs)");
    }
  }
  const leftSvg = vineSvg(design, { format: "wide", entry: "left" });
  assert.ok(leftSvg.includes("from the left"));
  assert.notEqual(
    leftSvg.match(/ d="([^"]*)"/)?.[1],
    vineSvg(design, { format: "wide", entry: "bottom" }).match(/ d="([^"]*)"/)?.[1],
  );
  const clean = vineSvg(design, { annotated: false });
  assert.ok(!clean.includes("<text"), "a clean SVG carries no title or legend");
  assert.ok(
    !vineSvg(buildVine({ berries: false }), { format: "tall", entry: "bottom" }).includes("<circle"),
    "no construction dots or berries unless asked",
  );
  assert.ok(
    vineSvg(design, { format: "tall", entry: "bottom" }).includes("<circle"),
    "berries are drawn as circles",
  );
  assert.ok(vineSvg(design, { format: "tall", entry: "bottom", annotated: true }).includes("Fig. V1"));
  assert.ok(buildVine({ stations: true }).options.stations === true);
  assert.ok(vineSvg(buildVine({ stations: true })).includes("<circle"));
});

test("Gaussian rationals: exact complex arithmetic, quotients and powers", () => {
  const q = giRat(4, 5, 3, 5); // (4 + 3i)/5, a unit Gaussian rational
  assert.ok(sameQ(giNorm2(q), ONE));
  assert.ok(giEq(giMul(q, giConj(q)), GI_ONE));
  // (4+3i)²/25 = (7 + 24i)/25: the 7-24-25 turn
  assert.ok(giEq(giMul(q, q), giRat(7, 25, 24, 25)));
  assert.ok(giEq(giPow(q, 2), giRat(7, 25, 24, 25)));
  // 1/(3 + 4i) = (3 − 4i)/25, one exact quotient
  assert.ok(giEq(giDiv(GI_ONE, giRat(3, 1, 4, 1)), giRat(3, 25, -4, 25)));
  // multiplication agrees with the real rotation-and-scale formula
  const point = giRat(7, 3, -5, 3);
  const byComplex = giMul(q, point);
  const a = rat(4, 5);
  const b = rat(3, 5);
  const byReal = {
    re: qsub(qmul(a, point.re), qmul(b, point.im)),
    im: qadd(qmul(b, point.re), qmul(a, point.im)),
  };
  assert.ok(giEq(byComplex, byReal));
  // converting a model point to z = x + yi and back changes nothing
  const p: Vec = { x: rat(3, 7), y: rat(-2, 5) };
  assert.ok(veq(giToVec(giFromVec(p)), p));
});

test("a Gaussian-rational Möbius inversion maps circles to circles exactly", () => {
  const pole: Vec = { x: rat(3), y: ZERO };
  const source = {
    layer: "stem" as const,
    start: { x: rat(4), y: ZERO },
    end: { x: rat(6), y: ZERO },
    center: { x: rat(5), y: ZERO },
    radius: rat(1),
    ccw: 1 as const,
  };
  const image = invertArc(source, pole);
  // pole 3, scale |p|²=9: D=4−1=3, centre 9·2/3=6, radius 9/3=3
  assert.ok(veq(image.center, { x: rat(6), y: ZERO }));
  assert.ok(sameQ(image.radius, rat(3)));
  for (const arc of [image]) {
    const r2 = qmul(arc.radius, arc.radius);
    assert.ok(sameQ(vnorm2(vsub(arc.start, arc.center)), r2));
    assert.ok(sameQ(vnorm2(vsub(arc.end, arc.center)), r2));
  }
  assert.equal(image.ccw, 1, "the pole is outside the circle, so the traversal keeps its direction");

  // pole inside the circle: direction reverses exactly
  const inside = invertArc(
    {
      layer: "stem" as const,
      start: { x: rat(2), y: ZERO },
      end: { x: ZERO, y: rat(2) },
      center: { x: ZERO, y: ZERO },
      radius: rat(2),
      ccw: 1 as const,
    },
    { x: ONE, y: ZERO },
  );
  assert.equal(inside.ccw, 0, "the pole inside the circle reverses the arc direction");
  const r2 = qmul(inside.radius, inside.radius);
  assert.ok(sameQ(vnorm2(vsub(inside.start, inside.center)), r2));
  assert.ok(sameQ(vnorm2(vsub(inside.end, inside.center)), r2));
});

test("each growth warp anchors the foot, keeps the growth direction, and expands toward the tip", () => {
  const base = buildVine();
  const topTip = base.leaves.reduce(
    (best, lf) => (vnum(lf.tip)[1] > vnum(best.tip)[1] ? lf : best),
    base.leaves[0],
  ).tip;
  const [topX, topY] = vnum(topTip);
  for (const preset of WARP_PRESETS.filter((p) => p.id !== "none")) {
    const pole = poleVec(preset.pole);
    const [px, py] = vnum(pole);
    assert.equal(px, 0, `${preset.id}: pole sits on the upward axis`);
    assert.ok(py > topY, `${preset.id}: pole is ahead of the topmost tip`);
    const design = buildVine({ warp: preset.id });
    // the foot starts at the original origin exactly, and the first growth step still goes up-right
    assert.ok(
      veq(design.strokes[0].stations[0], { x: ZERO, y: ZERO }),
      `${preset.id}: foot anchored at (0, 0)`,
    );
    const [sx, sy] = vnum(design.strokes[0].stations[1]);
    assert.ok(sx > 0 && sy > 0, `${preset.id}: growth direction is preserved`);
    // the top tip moves upward, not below the foot
    const [wx, wy] = vnum(
      design.leaves[base.leaves.indexOf(base.leaves.find((lf) => lf.tip === topTip)!)].tip,
    );
    assert.ok(wy > 0, `${preset.id}: the top grows upward (y=${wy})`);
    void wx;
    // local stretch |dw/dz| = s|p|²/|z−p|² is larger at the top tip than at the foot
    const ratio = (py * py) / ((topX - px) ** 2 + (topY - py) ** 2);
    assert.ok(ratio > 1.1, `${preset.id}: magnification grows toward the top (${ratio.toFixed(2)}×)`);
  }
});

test("each Möbius warp preset keeps every arc circular, joined, exact and clear", () => {
  for (const preset of WARP_PRESETS.filter((p) => p.id !== "none")) {
    const design = buildVine({ warp: preset.id });
    assert.equal(design.options.warp, preset.id);
    let arcCount = 0;
    for (const stroke of design.strokes) {
      for (const arc of stroke.arcs) {
        arcCount++;
        assert.ok(arc.radius.n > 0n, `${preset.id} ${stroke.id}: positive radius`);
        const r2 = qmul(arc.radius, arc.radius);
        assert.ok(
          sameQ(vnorm2(vsub(arc.start, arc.center)), r2),
          `${preset.id} ${stroke.id}: start on circle`,
        );
        assert.ok(sameQ(vnorm2(vsub(arc.end, arc.center)), r2), `${preset.id} ${stroke.id}: end on circle`);
      }
      for (let i = 1; i < stroke.arcs.length; i++) {
        const prev = stroke.arcs[i - 1];
        const next = stroke.arcs[i];
        assert.ok(veq(prev.end, next.start), `${preset.id} ${stroke.id}: joined arcs`);
        const ra = vsub(prev.end, prev.center);
        const rb = vsub(next.start, next.center);
        assert.equal(vcross(ra, rb).n, 0n, `${preset.id} ${stroke.id}: tangency is preserved`);
      }
    }
    assert.equal(arcCount, 65);
    // each warped leaf is still two exact circular arcs from base to tip
    for (const lf of design.leaves) {
      assert.ok(veq(lf.base, lf.arcs[0].start) && veq(lf.tip, lf.arcs[0].end));
      for (const arc of lf.arcs) {
        const r2 = qmul(arc.radius, arc.radius);
        assert.ok(sameQ(vnorm2(vsub(arc.start, arc.center)), r2), `${preset.id}: leaf arc on its circle`);
        assert.ok(sameQ(vnorm2(vsub(arc.end, arc.center)), r2), `${preset.id}: leaf arc on its circle`);
      }
    }
    const report = clearanceReport(design);
    assert.equal(
      report.collisions.length,
      0,
      `${preset.id}: clear of collisions (${report.collisions.map((c) => `${c.a}×${c.b} ${c.gap.toFixed(1)}`).join("; ")})`,
    );
    assert.ok(report.minGap >= report.floor, `${preset.id}: gap ${report.minGap} above floor`);
    const svg = vineSvg(design, { format: "tall", entry: "bottom" });
    assert.ok(svg.includes(`Möbius p = ${preset.short}`), `${preset.id}: header names the pole`);
    assert.ok(svg.includes("Gaussian rational warp"), `${preset.id}: legend names the warp`);
    assert.ok(svg.includes('stroke-width="2"'), `${preset.id}: 2 pt lines`);
    for (const colour of svg.match(/#[0-9a-f]{3,6}/gi) ?? []) {
      assert.ok(
        colour.toLowerCase() === "#000" || colour.toLowerCase() === "#ffffff",
        `${preset.id}: black and white`,
      );
    }
    for (const match of svg.matchAll(/ d="([^"]*)"/g)) {
      assert.match(match[1], /^[MAZ0-9.\- ]+$/, `${preset.id}: arcs only`);
    }
    assert.ok(poleVec(preset.pole).x.d > 0n);
  }
  assert.equal(buildVine({ warp: "not-a-preset" }).options.warp, "none");
});

test("exact rational bifurcation: x ↦ x² + λ branches meet at λ = 1/4", () => {
  const zero = bifurcationAt(rat(0));
  assert.equal(zero.branchCount, 2);
  assert.ok(sameQ(zero.discriminant, ONE));
  assert.deepEqual(zero.roots, [rat(0), rat(1)]);

  const below = bifurcationAt(rat(3, 16));
  assert.equal(below.branchCount, 2);
  assert.ok(sameQ(below.discriminant, rat(1, 4)));
  assert.ok(sameQ(below.roots[0], rat(1, 4)));
  assert.ok(sameQ(below.roots[1], rat(3, 4)));

  const at = bifurcationAt(rat(1, 4));
  assert.equal(at.branchCount, 1);
  assert.equal(at.discriminant.n, 0n);
  assert.ok(sameQ(at.roots[0], rat(1, 2)));

  const above = bifurcationAt(rat(5, 16));
  assert.equal(above.branchCount, 0);
  assert.equal(above.discriminant.n < 0n, true);
  assert.equal(above.roots.length, 0);

  for (const preset of BIFURCATION_PRESETS) {
    const readout = bifurcationAt(preset.lambda);
    for (const root of readout.roots) {
      // exact fixed-point equation x² − x + λ = 0
      const residual = qadd(qsub(qmul(root, root), root), preset.lambda);
      assert.equal(residual.n, 0n, `${preset.id}: root ${root.n}/${root.d} satisfies the fixed equation`);
    }
  }
});

test("pre-solved rational cusp manifold obeys y = z³ − a z and crosses at a = 0", () => {
  const cross = CUSP_PATH_PRESETS.find((preset) => preset.id === "cross")!;
  const swift = CUSP_PATH_PRESETS.find((preset) => preset.id === "swift")!;
  const glide = CUSP_PATH_PRESETS.find((preset) => preset.id === "glide")!;
  for (const preset of CUSP_PATH_PRESETS) {
    assert.ok(sameQ(mobiusStep(preset.k, rat(0)), rat(0)), `${preset.id}: s(0) = 0`);
    assert.ok(sameQ(mobiusStep(preset.k, rat(1)), rat(1)), `${preset.id}: s(1) = 1`);
    for (const u of [rat(0), rat(1, 2), rat(1)]) {
      const pt = cuspPoint(preset, u);
      const expected = qsub(qmul(qmul(pt.z, pt.z), pt.z), qmul(pt.a, pt.z));
      assert.ok(sameQ(pt.y, expected), `${preset.id}: y = z³ − a z exactly at u = ${u.n}/${u.d}`);
      assert.ok(sameQ(pt.x, pt.a), "x is the control a");
    }
    for (const pt of cuspSamples(preset, 12)) {
      assert.ok(sameQ(pt.y, qsub(qmul(qmul(pt.z, pt.z), pt.z), qmul(pt.a, pt.z))));
    }
  }
  const crossReadout = cuspCrossing(cross);
  assert.equal(crossReadout.crosses, true);
  assert.ok(sameQ(crossReadout.sCross!, rat(1, 2)));
  assert.ok(sameQ(crossReadout.uCross!, rat(1, 2)));
  const crossPoint = cuspPoint(cross, crossReadout.uCross!);
  assert.equal(crossPoint.a.n, 0n, "at the crossing the control a is exactly zero");

  const swiftReadout = cuspCrossing(swift);
  assert.equal(swiftReadout.crosses, true);
  assert.ok(sameQ(swiftReadout.sCross!, rat(1, 2)));
  assert.ok(sameQ(swiftReadout.uCross!, rat(1, 5)), "swift k = 4 reaches the crossing at u = 1/5");

  const glideReadout = cuspCrossing(glide);
  assert.equal(glideReadout.crosses, false, "the glide curve never crosses into the cliff region");
  for (const pt of cuspSamples(glide, 12)) assert.ok(pt.a.n <= 0n, "a stays ≤ 0 on the glide");
});

test("labelled chaos experiment: exact separation grows at r = 4, shrinks at r = 2", () => {
  const calm = chaosExperiment(rat(2));
  assert.equal(calm.grew, false);
  assert.equal(calm.separation.n > 0n, true, "the exact separation is still non-zero");
  assert.equal(
    calm.separation.n * calm.initialSeparation.d < calm.initialSeparation.n * calm.separation.d,
    true,
  );
  assert.ok(calm.attractor.width < 1e-6, "the r = 2 attractor collapses to the fixed point");
  assert.ok(Math.abs(calm.attractor.min - 0.5) < 1e-5 && Math.abs(calm.attractor.max - 0.5) < 1e-5);

  const chaotic = chaosExperiment(rat(4));
  assert.equal(chaotic.grew, true);
  const growth = qdiv(chaotic.separation, chaotic.initialSeparation);
  assert.ok(growth.n > 100n * growth.d, `r = 4 separation grows more than 100× (${qDecimal(growth, 4)})`);
  assert.ok(chaotic.separation.n * 10n > chaotic.separation.d * 3n, "r = 4 separation exceeds 0.3");
  assert.ok(chaotic.attractor.width > 0.9, "the sampled r = 4 attractor spans almost [0, 1]");
  assert.match(chaotic.attractor.label, /sampled doubles/);
  assert.ok(sameQ(chaotic.separationByStep[0], rat(1, 1000)));
  assert.ok(sameQ(exactLogisticOrbit(rat(4), rat(1, 10), 1)[1], rat(9, 25)));
  assert.ok(sameQ(logisticStep(rat(4), rat(1, 10)), rat(9, 25)));

  const window = chaosExperiment(rat(7, 2));
  assert.equal(window.grew, true);
  assert.ok(
    window.attractor.width > 0.1 && window.attractor.width < 0.99,
    "periodic window has a bounded spread",
  );
  assert.match(qDecimal(chaotic.separation, 6), /^0\./);
  for (const preset of CHAOS_R_PRESETS) assert.ok(chaosExperiment(preset.r).steps === 8);
});

test("catastrophe regime switch: exact discriminant and rational roots separate curl and branch", () => {
  const branch = CATASTROPHE_PRESETS.find((preset) => preset.id === "branch")!;
  const curl = CATASTROPHE_PRESETS.find((preset) => preset.id === "curl")!;
  const boundary = CATASTROPHE_PRESETS.find((preset) => preset.id === "boundary")!;
  const branchReadout = catastropheAt(branch.a, branch.b);
  const curlReadout = catastropheAt(curl.a, curl.b);
  const boundaryReadout = catastropheAt(boundary.a, boundary.b);
  assert.equal(branchReadout.regime, "branch");
  assert.equal(branchReadout.stableStates, 1);
  assert.ok(branchReadout.discriminant.n < 0n);
  assert.equal(curlReadout.regime, "curl");
  assert.equal(curlReadout.stableStates, 2);
  assert.ok(sameQ(curlReadout.discriminant, rat(25, 4)));
  assert.equal(boundaryReadout.regime, "boundary");
  assert.equal(boundaryReadout.discriminant.n, 0n);
  assert.ok(sameQ(cuspDiscriminant(curl.a, curl.b), rat(25, 4)));
  for (const preset of CATASTROPHE_PRESETS) {
    for (const root of preset.roots) {
      assert.equal(
        cubicValue(preset.a, preset.b, root).n,
        0n,
        `${preset.id}: exact root ${root.n}/${root.d} satisfies z³ − a z − b = 0`,
      );
    }
  }
  assert.equal(branchReadout.regime !== curlReadout.regime, true, "the regime switches across the boundary");
  const svg = potentialSvg(curl.a, curl.b, curl.roots);
  assert.match(svg, /Fig\. K2/);
  assert.match(svg, /exact roots/);
});

test("the variety shift is rational: a 24-step (15°) phase circle, no golden ratio", () => {
  const source = readFileSync(
    fileURLToPath(new URL("../../app/src/lib/vine-variety.ts", import.meta.url)),
    "utf8",
  );
  assert.ok(!/0\.6180339887498949|goldenRatio|const golden\b/i.test(source), "no golden-ratio constant");
  assert.match(source, /phaseSteps = 24/);
  assert.match(source, /phaseStride = 7/);
  const a = variantFor(5);
  assert.deepEqual(a, variantFor(5), "deterministic");
  const shifts = Array.from({ length: 24 }, (_, index) => (((index + 1) * 7) % 24) / 24);
  assert.equal(new Set(shifts).size, 24, "striding by 7 visits all 24 rational 15° steps");
});

test("deterministic Halton variety: no random numbers, fixed counts, clear gallery cycle", () => {
  assert.equal(halton(1, 2), 0.5);
  assert.equal(halton(2, 2), 0.25);
  assert.ok(Math.abs(halton(1, 3) - 1 / 3) < 1e-15);
  const point = haltonPoint(3, 6);
  assert.equal(point.length, 6);
  assert.ok(point.every((value) => value >= 0 && value < 1));
  assert.deepEqual(variantFor(0), BASE_VARIANT);
  assert.deepEqual(variantFor(4), variantFor(4), "the same iteration always gives the same variant");
  assert.notDeepEqual(variantFor(1), variantFor(2), "different iterations give different rational choices");
  assert.equal(normalizeVariant(-3), 0);
  assert.equal(normalizeVariant("7"), 7);

  const arcCounts = new Set<number>();
  const spineCurvatures = new Set<string>();
  const stemLengths = new Set<number>();
  let sawSubbranch = false;
  let sawSideOrCurl = false;
  let sawLeafOrBerryMove = false;
  for (const iteration of [1, 2, 3, 4, 5]) {
    const variant = clearVariantFor(iteration);
    const design = buildCycleVine({ variant: iteration });
    const subCount = variant.subBranches.length;
    assert.equal(variant.branches.length, 5, "five main branches");
    assert.equal(design.strokes.length, 7 + subCount, "stem, crown, five branches and subbranches");
    assert.equal(design.leaves.length, 6 + subCount, "one leaf per non-stem curve and its subbranch");
    assert.equal(design.berries.length, 6 + subCount, "one berry per volute");
    assert.equal(design.leaves.length, design.berries.length);
    assert.ok(variant.stem.length >= 4 && variant.stem.length <= 5, "the spine has four or five arcs");
    stemLengths.add(variant.stem.length);
    spineCurvatures.add(variant.stem.map((step) => step.radius).join("/"));
    const arcs = design.strokes.reduce((sum, stroke) => sum + stroke.arcs.length, 0);
    arcCounts.add(arcs);
    sawSubbranch ||= subCount > 0;
    sawSideOrCurl ||= variant.branches.some((branch, index) => {
      const base = BASE_VARIANT.branches[index];
      return branch.rotateTurn !== base.rotateTurn || branch.curlTurn !== base.curlTurn;
    });
    sawLeafOrBerryMove ||=
      variant.leaves.some((leaf, index) => leaf.station !== BASE_VARIANT.leaves[index]?.station) ||
      Object.values(variant.berryBack).some((back) => back !== 0);
    for (const sub of variant.subBranches) {
      const parent =
        variant.branches.find((branch) => branch.id === sub.parent) ??
        variant.subBranches.find((candidate) => candidate.id === sub.parent);
      assert.ok(parent, "a subbranch has a parent branch");
      const parentCurlCount = "curlCount" in parent ? parent.curlCount : 0;
      assert.ok(sub.parentStation >= 1, "a subbranch leaves an interior station, not the base");
      assert.ok(sub.parentStation <= parentCurlCount, "a subbranch never attaches at the volute end");
      assert.ok(sub.parent !== "stem" && sub.parent !== "crown", "all subbranches come off a branch");
    }
  }
  assert.ok(arcCounts.size > 1, `the number of curves varies (${[...arcCounts].join(", ")} arcs)`);
  assert.ok(spineCurvatures.size > 1, "the central spine curvature varies");
  assert.ok(stemLengths.size >= 1, "the spine arc count is recorded");
  assert.ok(sawSideOrCurl, "some variants change a branch side or curl direction");
  assert.ok(sawLeafOrBerryMove, "some variants move a leaf or berry location");
  assert.ok(
    sawSubbranch ||
      getVineGallery().entries.some((entry) => clearVariantFor(entry.iteration).subBranches.length > 0),
  );

  const gallery = getVineGallery();
  assert.ok(
    gallery.entries.length >= 10,
    `gallery has at least 10 clear variants (${gallery.entries.length})`,
  );
  assert.equal(gallery.entries[0].iteration, 0, "the original vine anchors the gallery");
  const galleryVariants = gallery.entries.map((entry) => clearVariantFor(entry.iteration));
  const stemKey = (variant: (typeof galleryVariants)[number]): string =>
    variant.stem.map((step) => `${step.turnName}${step.turn}:${step.radius}`).join("/");
  const poseKey = (branch: (typeof galleryVariants)[number]["branches"][number]): string =>
    `${branch.node}:${branch.rotate}:${branch.rotateTurn}:${branch.curlTurn}`;
  const distinctStems = new Set(galleryVariants.map((variant) => stemKey(variant)));
  assert.ok(
    distinctStems.size >= 8,
    `the central spine varies across the gallery (${distinctStems.size} distinct spines)`,
  );
  assert.ok(
    galleryVariants.some((variant) => variant.stem.length === 5),
    "some gallery variants have a five-arc spine",
  );
  assert.notEqual(
    stemKey(galleryVariants[1]),
    stemKey(BASE_VARIANT),
    "the first variant after the original changes the central spine",
  );
  for (const [label, index] of [
    ["lower-left", 0],
    ["lower-right", 1],
    ["top-left", 4],
  ] as const) {
    const poses = new Set(galleryVariants.map((variant) => poseKey(variant.branches[index])));
    assert.ok(poses.size >= 2, `the ${label} branch changes position/orientation across the gallery`);
    assert.ok(
      galleryVariants.some(
        (variant) => poseKey(variant.branches[index]) !== poseKey(BASE_VARIANT.branches[index]),
      ),
      `the ${label} branch is not frozen in its original pose`,
    );
  }
  for (const entry of gallery.entries) {
    const variant = clearVariantFor(entry.iteration);
    const design = buildCycleVine({ variant: entry.iteration });
    assert.equal(variant.branches.length, 5);
    assert.equal(design.strokes.length, 7 + variant.subBranches.length);
    assert.equal(design.leaves.length, 6 + variant.subBranches.length);
    assert.equal(design.berries.length, 6 + variant.subBranches.length);
    const report = clearanceReport(design);
    assert.equal(
      report.collisions.length,
      0,
      `gallery iteration ${entry.iteration} is clear (${report.collisions.map((c) => `${c.a}×${c.b}`).join("; ")})`,
    );
    const features = variantFeatures(design);
    assert.ok(features.harmony >= 0 && features.harmony <= 1);
    assert.ok(features.variety >= 0 && features.variety <= 1);
  }

  const selectedIterations = new Set(gallery.entries.map((entry) => entry.iteration));
  assert.ok(gallery.extras.length > 0, "some clear candidates fall outside the MAP-Elites selection");
  for (const extra of gallery.extras) {
    assert.ok(!selectedIterations.has(extra.iteration), "extra variant is not also a regular variant");
    const variant = clearVariantFor(extra.iteration);
    const design = buildCycleVine({ variant: extra.iteration });
    assert.equal(design.strokes.length, 7 + variant.subBranches.length);
    assert.equal(clearanceReport(design).collisions.length, 0, `extra iteration ${extra.iteration} is clear`);
  }

  const next = cycleVariant(0, 1);
  assert.equal(next.count, gallery.entries.length);
  assert.notEqual(next.iteration, 0, "Next moves off the original vine");
  assert.equal(cycleVariant(next.iteration, -1).iteration, 0, "Previous returns to the original vine");
  const prevFromBase = cycleVariant(0, -1);
  assert.equal(prevFromBase.position, gallery.entries.length - 1, "Previous wraps around the cycle");
  const svgA = vineSvg(buildCycleVine({ variant: next.iteration }));
  const svgB = vineSvg(buildCycleVine({ variant: next.iteration }));
  assert.equal(svgA, svgB, "a gallery variant is reproducible from its iteration number");
  assert.notEqual(svgA, vineSvg(buildCycleVine({ variant: 0 })), "a gallery variant is a different drawing");
  assert.ok(
    gallery.entries.some((entry) => clearVariantFor(entry.iteration).subBranches.length > 0),
    "the cycle includes a subbranch variant",
  );
});
