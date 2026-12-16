#!/usr/bin/env node
// Fails if any file tracked by git looks like raw sleep-study data or licensed
// material. Runs in CI on every pull request and can be run locally with
// `npm run check:raw`. See docs/SECURITY.md ("Raw study data").
import { execFileSync } from "node:child_process";
import { openSync, readSync, closeSync, statSync } from "node:fs";

const FORBIDDEN_EXTENSIONS = [".edf", ".rml", ".lck", ".pdf", ".bdf"];
const MAX_BYTES = 5 * 1024 * 1024; // nothing in this repo should be this big

const files = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], {
  encoding: "utf8",
})
  .split("\0")
  .filter(Boolean);

const problems = [];

for (const file of files) {
  const lower = file.toLowerCase();
  if (FORBIDDEN_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
    problems.push(`${file}: file type is not allowed in this repository`);
    continue;
  }
  let size;
  try {
    size = statSync(file).size;
  } catch {
    continue; // deleted in the working tree
  }
  if (size > MAX_BYTES) {
    problems.push(`${file}: larger than 5 MB (${size} bytes)`);
    continue;
  }
  // EDF files start with an 8-byte version field "0       ".
  if (size >= 256) {
    const fd = openSync(file, "r");
    const buf = Buffer.alloc(8);
    readSync(fd, buf, 0, 8, 0);
    closeSync(fd);
    if (buf.toString("latin1") === "0       ") {
      problems.push(`${file}: looks like an EDF recording (header match)`);
    }
  }
}

if (problems.length > 0) {
  console.error("Raw study data or licensed material found:\n");
  for (const p of problems) console.error(`  - ${p}`);
  console.error("\nRemove these files. Raw studies stay in STA's secure storage (see docs/SECURITY.md).");
  process.exit(1);
}
console.log(`check-no-raw-data: ${files.length} files checked, none forbidden.`);
