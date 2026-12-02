#!/usr/bin/env node
import { access, readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const here = dirname(fileURLToPath(import.meta.url));
const repoCandidate = resolve(here, "../../../../scripts/es.mjs");
const manifestPath = resolve(homedir(), ".engineering-standards/install-manifest.json");
let cli = repoCandidate;
try {
  await access(cli);
} catch {
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  cli = resolve(manifest.repositoryPath, "scripts/es.mjs");
  await access(cli);
}

const args = process.argv.slice(2);
const auditOnly = args.includes("--audit-only");
const forwarded = args.filter((item) => item !== "--audit-only");
const result = spawnSync(process.execPath, [cli, auditOnly ? "audit" : "onboard", ...forwarded], {stdio: "inherit"});
process.exit(result.status ?? 1);
