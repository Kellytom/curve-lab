/**
 * app/src/lib/variety-studies.ts — deterministic clean variety studies for the
 * bottom gallery: two studies each for bifurcation, catastrophe and chaos-like
 * parameter regions, generated from the same rational profile and arc weave.
 */

import {
  DEFAULT_VARIETY_PARAMS,
  buildVarietyCurve,
  type VarietyCurve,
  type VarietyCurveParams,
} from "./variety-curves.ts";
import { DEFAULT_FRAME, buildArcVine, type ArcVine, type ArcWeaveOptions } from "./variety-arcs.ts";
import { smoothBezierFromArcs, type SmoothArcVine } from "./variety-bezier-chain.ts";

export type VarietyKind = "bifurcation" | "catastrophe" | "chaos";

export interface VarietyStudyPreset {
  id: string;
  kind: VarietyKind;
  name: string;
  caption: string;
  params: VarietyCurveParams;
  options: ArcWeaveOptions;
}

export interface VarietyStudy {
  preset: VarietyStudyPreset;
  curve: VarietyCurve;
  arcs: ArcVine;
  smooth: SmoothArcVine;
}

export const VARIETY_STUDY_PRESETS: VarietyStudyPreset[] = [
  {
    id: "bifurcation-fork",
    kind: "bifurcation",
    name: "balanced fork",
    caption: "gentle rise, rounded crest, moderate drop",
    params: {
      ...DEFAULT_VARIETY_PARAMS,
      riseSlope: { n: 600n, d: 1n },
      crestWeight: { n: 4n, d: 1n },
      fallSlope: { n: -800n, d: 1n },
      recoverySlope: { n: 200n, d: 1n },
    },
    options: { frame: DEFAULT_FRAME },
  },
  {
    id: "bifurcation-split",
    kind: "bifurcation",
    name: "high split",
    caption: "steep rise, wide frame, long branches",
    params: {
      ...DEFAULT_VARIETY_PARAMS,
      riseSlope: { n: 1500n, d: 1n },
      crestWeight: { n: 8n, d: 1n },
      fallSlope: { n: -800n, d: 1n },
      recoverySlope: { n: 600n, d: 1n },
    },
    options: {
      frame: { minX: -90, maxX: 690, minZ: -30, maxZ: 450 },
    },
  },
  {
    id: "catastrophe-deep",
    kind: "catastrophe",
    name: "deep drop",
    caption: "steep catastrophe fall from the plateau",
    params: {
      ...DEFAULT_VARIETY_PARAMS,
      crestWeight: { n: 4n, d: 1n },
      fallSlope: { n: -1600n, d: 1n },
    },
    options: { frame: DEFAULT_FRAME },
  },
  {
    id: "catastrophe-soft",
    kind: "catastrophe",
    name: "soft lip",
    caption: "broad crest before a shallow fall",
    params: {
      ...DEFAULT_VARIETY_PARAMS,
      riseSlope: { n: 900n, d: 1n },
      crestWeight: { n: 1n, d: 1n },
      fallSlope: { n: -400n, d: 1n },
      recoverySlope: { n: 200n, d: 1n },
    },
    options: { frame: DEFAULT_FRAME },
  },
  {
    id: "chaos-dense",
    kind: "chaos",
    name: "dense weave",
    caption: "48 tighter arcs with larger turning angles",
    params: { ...DEFAULT_VARIETY_PARAMS },
    options: { frame: DEFAULT_FRAME, arcs: 48, minAngleDegrees: 80, maxAngleDegrees: 180 },
  },
  {
    id: "chaos-tight",
    kind: "chaos",
    name: "tight frame",
    caption: "branches turning repeatedly inside a close frame",
    params: {
      ...DEFAULT_VARIETY_PARAMS,
      crestWeight: { n: 4n, d: 1n },
      fallSlope: { n: -1600n, d: 1n },
    },
    options: {
      frame: { minX: 20, maxX: 580, minZ: 70, maxZ: 360 },
    },
  },
];

export function buildVarietyStudy(preset: VarietyStudyPreset): VarietyStudy {
  const curve = buildVarietyCurve(preset.params);
  const arcs = buildArcVine(curve, preset.options);
  const smooth = smoothBezierFromArcs(arcs, curve.fitted.scale);
  return { preset, curve, arcs, smooth };
}

export function buildVarietyStudies(): VarietyStudy[] {
  return VARIETY_STUDY_PRESETS.map(buildVarietyStudy);
}
