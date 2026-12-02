import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("repository validator accepts the checked-in standard", () => {
  const result = spawnSync(process.execPath, [join(root, "scripts/es.mjs"), "check"], {cwd: root, encoding: "utf8"});
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const report = JSON.parse(result.stdout);
  assert.equal(report.ok, true);
  assert.ok(report.counts.rules >= 15);
  assert.equal(report.counts.skills, 7);
});

test("rule IDs are unique and required levels stay constrained", async () => {
  const data = JSON.parse(await readFile(join(root, "standards/rules.json"), "utf8"));
  const ids = data.rules.map((rule) => rule.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual([...new Set(data.rules.map((rule) => rule.level))].sort(), ["DEFAULT", "MUST", "SHOULD"]);
});

test("policy defaults keep documented OTP boundaries", async () => {
  const auth = JSON.parse(await readFile(join(root, "policies/authentication.yaml"), "utf8"));
  const limits = JSON.parse(await readFile(join(root, "policies/rate-limits.yaml"), "utf8"));
  assert.equal(auth.otp.length, 6);
  assert.equal(auth.otp.ttlSeconds, 300);
  assert.equal(auth.otp.maxVerificationFailures, 5);
  assert.equal(limits.otp.targetCooldownSeconds, 60);
  assert.equal(limits.otp.targetPerHour, 5);
  assert.equal(limits.otp.targetPerDay, 10);
  assert.equal(limits.otp.ipPerHour, 20);
  assert.equal(limits.otp.ipPerDay, 100);
});

test("all skill folders have one entrypoint and no scaffold placeholders", async () => {
  const skillsRoot = join(root, ".agents/skills");
  const folders = (await readdir(skillsRoot, {withFileTypes: true})).filter((entry) => entry.isDirectory());
  assert.equal(folders.length, 7);
  for (const folder of folders) {
    const content = await readFile(join(skillsRoot, folder.name, "SKILL.md"), "utf8");
    assert.match(content, new RegExp(`^---\\nname: ${folder.name}\\n`, "u"));
    assert.doesNotMatch(content, /\[TODO|TODO:/u);
  }
});
