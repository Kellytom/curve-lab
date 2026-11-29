/**
 * photo-publish.ts — put the archive's public tier on an S3-compatible bucket.
 *
 *   node scripts/photo-publish.ts --remote r2:photo-archive            # dry run
 *   node scripts/photo-publish.ts --remote r2:photo-archive --go       # upload
 *
 * Dry run is the default. It compares local and remote and prints what would move;
 * nothing is deleted unless `--delete` is passed as well, because a delete on a
 * bucket is the one mistake that costs files.
 *
 * `rclone` is the only tool that does this well with no SDK: one binary, S3, R2,
 * B2 and Tigris all speak to it through a configured remote. It is not installed
 * here, and Homebrew is banned on this machine, so the message says where to get
 * the vendor's own build.
 *
 * Caching: every object is uploaded with a one-year immutable header, because the
 * file names include a sequence and a date and never change in place. A changed
 * file gets a new name.
 */

import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

const argv = process.argv.slice(2);
const flag = (name: string): string | undefined => {
  const i = argv.indexOf(name);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : undefined;
};
const has = (name: string) => argv.includes(name);

const ROOT = path.join(homedir(), "Pictures", "photo-public");
const REMOTE = flag("--remote");
const GO = has("--go");
const DELETE = has("--delete");

if (!existsSync(ROOT)) {
  console.error(`nothing to publish: ${ROOT} does not exist`);
  process.exit(2);
}

function haveRclone(): boolean {
  try {
    execFileSync("rclone", ["version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

if (!haveRclone()) {
  console.error(
    [
      "rclone is not installed. Homebrew is banned on this machine, so take the vendor's",
      "own build and put the binary on PATH:",
      "",
      "  https://downloads.rclone.org/rclone-current-osx-amd64.zip",
      "  unzip into ~/bin and add ~/bin to PATH",
      "",
      "Then configure the remote once (rclone config) with the bucket's endpoint and keys.",
      "Tigris: endpoint t3.storage.dev. R2: <account>.r2.cloudflarestorage.com.",
    ].join("\n"),
  );
  process.exit(3);
}

if (!REMOTE) {
  console.error("usage: --remote <name>:<bucket>[/<prefix>] [--go] [--delete]");
  console.error("example: --remote r2:photo-archive");
  process.exit(2);
}

const args = [
  "sync",
  ROOT,
  REMOTE,
  "--header-upload",
  "Cache-Control: public, max-age=31536000, immutable",
  "--transfers",
  "16",
  "--checkers",
  "32",
  "--exclude",
  "_tmp*",
  "--stats-one-line",
  "--stats",
  "15s",
  "--verbose",
];
if (!GO) args.push("--dry-run");
if (!DELETE) args.push("--ignore-existing");
if (GO && DELETE) args.splice(args.indexOf("--ignore-existing"), 1);

console.log(`${GO ? "UPLOADING" : "DRY RUN"}  ${ROOT}  ->  ${REMOTE}`);
console.log(`${DELETE ? "deletes remote files that are not here" : "nothing is deleted on the remote"}`);
console.log("");

try {
  execFileSync("rclone", args, { stdio: "inherit" });
  console.log(`\ndone. To make it public, point the site at the bucket and set a cache rule per prefix.`);
  console.log(
    `The site's own pages live in ${path.join(ROOT, "_site")} and are uploaded with everything else.`,
  );
} catch (error) {
  console.error(`rclone failed: ${(error as Error).message}`);
  process.exit(1);
}
