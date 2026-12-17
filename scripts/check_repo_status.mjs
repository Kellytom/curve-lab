// Check the repo status registry: every active, dormant and rejected area has
// an allowed status, every named path exists, and rejected code stays out of
// active files.
//
//   node scripts/check_repo_status.mjs
//
// The spec is state/SPEC-REPO-STATUS-int.md; the machine registry is
// state/repo-status.json.

import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FILE = path.join(ROOT, "state", "repo-status.json");
const raw = readFileSync(FILE, "utf8");
const registry = JSON.parse(raw);
const problems = [];
const statuses = new Set(Object.keys(registry.statuses || {}));
const ids = new Set();

const checkPath = (label, relative) => {
  const full = path.join(ROOT, relative);
  if (!existsSync(full)) problems.push(`${label}: ${relative} does not exist`);
  else if (statSync(full).size === 0) problems.push(`${label}: ${relative} is empty`);
};

for (const [status, note] of Object.entries(registry.statuses || {})) {
  if (!["active", "dormant", "archive", "rejected"].includes(status)) {
    problems.push(`status ${status} is not active, dormant, archive or rejected`);
  }
  if (!String(note || "").trim()) problems.push(`status ${status} has no definition`);
}
if (registry.format !== "curve-lab.repo-status/1") problems.push("unknown registry format");
for (const relative of registry.external || []) checkPath("external", relative);

const tracks = registry.tracks && typeof registry.tracks === "object" ? registry.tracks : {};
const trackIds = new Set(Object.keys(tracks));
for (const required of ["core", "variety"]) {
  if (!trackIds.has(required)) problems.push(`missing workflow track ${required}`);
}
if (trackIds.size !== 2) problems.push(`expected 2 workflow tracks (core, variety), found ${trackIds.size}`);
const trackTexts = new Map();
for (const [id, track] of Object.entries(tracks)) {
  if (!String(track.title || "").trim()) problems.push(`track ${id}: no title`);
  if (!String(track.description || "").trim()) problems.push(`track ${id}: no description`);
  if (!track.reading) {
    problems.push(`track ${id}: no reading file`);
    continue;
  }
  checkPath(`track.${id}.reading`, track.reading);
  const full = path.join(ROOT, track.reading);
  if (existsSync(full)) {
    const text = readFileSync(full, "utf8");
    trackTexts.set(id, text);
    const lines = text.split("\n").length;
    if (lines > 140) problems.push(`track ${id}: reading file ${track.reading} is ${lines} lines (cap 140)`);
  }
}

const counts = { active: 0, dormant: 0, archive: 0, rejected: 0 };
for (const area of registry.areas || []) {
  if (!area.id) problems.push("area without an id");
  else if (ids.has(area.id)) problems.push(`duplicate area id ${area.id}`);
  else ids.add(area.id);
  if (!statuses.has(area.status)) {
    problems.push(`${area.id || "(no id)"}: status ${JSON.stringify(area.status)} is not defined`);
    continue;
  }
  counts[area.status] += 1;
  if (!area.track || !trackIds.has(area.track)) {
    problems.push(
      `${area.id}: track ${JSON.stringify(area.track)} is not one of ${[...trackIds].join(", ")}`,
    );
  } else if (trackTexts.has(area.track) && !trackTexts.get(area.track).includes(area.id)) {
    problems.push(`${area.id}: not named in its track reading file ${tracks[area.track].reading}`);
  }
  if (!String(area.title || "").trim()) problems.push(`${area.id}: no title`);
  if (!String(area.coupling || "").trim()) problems.push(`${area.id}: no coupling rule`);
  for (const field of ["paths", "specs", "problems", "checks", "tests", "evidence"]) {
    for (const relative of area[field] || []) checkPath(`${area.id}.${field}`, relative);
  }
  if (area.status === "rejected") {
    const evidence = [...(area.evidence || []), ...(area.paths || [])];
    if (!evidence.length) problems.push(`${area.id}: rejected area has no evidence path`);
  }
  if (area.forbidden) {
    if (!Array.isArray(area.forbidden.in) || !Array.isArray(area.forbidden.patterns)) {
      problems.push(`${area.id}: forbidden must name in[] and patterns[]`);
    } else {
      for (const relative of area.forbidden.in) {
        const full = path.join(ROOT, relative);
        if (!existsSync(full)) {
          problems.push(`${area.id}: forbidden scan path ${relative} does not exist`);
          continue;
        }
        const text = readFileSync(full, "utf8");
        for (const pattern of area.forbidden.patterns) {
          if (new RegExp(pattern).test(text)) {
            problems.push(`${area.id}: rejected pattern ${JSON.stringify(pattern)} appears in ${relative}`);
          }
        }
      }
    }
  }
}

// The active variety study list is a concrete coupling surface: rejected ids
// must not enter it, and every active study must carry a stable Study uid.
const varietyModule = path.join(ROOT, "app/src/lib/variety-studies.ts");
if (existsSync(varietyModule)) {
  const { buildVarietyStudies } = await import(`file://${varietyModule}`);
  const studies = buildVarietyStudies();
  const rejectedFormer = new Set(
    (registry.areas || [])
      .filter((area) => area.status === "rejected" && area.formerId)
      .map((area) => area.formerId),
  );
  const uids = new Set();
  for (const study of studies) {
    if (rejectedFormer.has(study.preset.id)) {
      problems.push(`rejected study ${study.preset.id} is still in buildVarietyStudies()`);
    }
    if (!/^study-variety-/.test(study.studyUid || "")) {
      problems.push(`${study.preset.id}: active variety study has no stable study-variety-* uid`);
    }
    if (uids.has(study.studyUid)) problems.push(`duplicate variety study uid ${study.studyUid}`);
    uids.add(study.studyUid);
  }
}

if (problems.length) {
  console.error(problems.map((problem) => `FAIL - ${problem}`).join("\n"));
  process.exit(1);
}
console.log(
  `repo-status: ok (${counts.active} active, ${counts.dormant} dormant, ${counts.archive} archive, ${counts.rejected} rejected; ${ids.size} areas; ${trackIds.size} tracks)`,
);
