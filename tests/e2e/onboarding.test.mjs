import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const cli = join(root, "scripts/es.mjs");
const onboardingSkillCli = join(root, ".agents/skills/project-onboarding/scripts/onboard.mjs");
const fixedTime = "2026-12-02T08:00:00.000Z";
const standardsVersion = (await readFile(join(root, "VERSION"), "utf8")).trim();

function run(args, cwd, extraEnv = {}) {
  return spawnSync(process.execPath, [cli, ...args], {cwd, encoding: "utf8", env: {...process.env, ES_FIXED_TIME: fixedTime, ...extraEnv}});
}

function runOnboardingSkill(args, cwd) {
  return spawnSync(process.execPath, [onboardingSkillCli, ...args], {cwd, encoding: "utf8", env: {...process.env, ES_FIXED_TIME: fixedTime}});
}

async function put(path, content) {
  await mkdir(dirname(path), {recursive: true});
  await writeFile(path, content, "utf8");
}

test("two existing projects onboard idempotently, enforce overrides, upgrade independently and roll back", async (context) => {
  const sandbox = await mkdtemp(join(tmpdir(), "engineering-standards-e2e-"));
  context.after(() => rm(sandbox, {recursive: true, force: true}));
  const projectA = join(sandbox, "project-a");
  const projectB = join(sandbox, "project-b");
  const projectC = join(sandbox, "project-c");

  await put(join(projectA, "AGENTS.md"), "# Existing project rules\n\nKeep the legacy API compatible.\n");
  await put(join(projectA, "package.json"), JSON.stringify({name: "project-a", dependencies: {"@supabase/supabase-js": "2.0.0"}}));
  await put(join(projectA, "src/auth.ts"), "export const canonicalEmail = (email:string) => email.trim().toLowerCase();\nexport const otp = 'verification-code';\nexport const rateLimit = 429;\nexport const session = 'jwt refresh_token';\n");
  await put(join(projectA, "supabase/migrations/001.sql"), "alter table accounts enable row level security;\ncreate policy owner_policy on accounts using (user_id = auth.uid());\n");
  await put(join(projectA, "tests/auth.test.ts"), "// cross-account and concurrent OTP tests\n");
  await put(join(projectA, "wrangler.jsonc"), "{\"assets\":{\"directory\":\"./public\"}}\n");

  let result = run(["onboard", "--project", projectA], projectA);
  assert.equal(result.status, 0, result.stderr);
  const firstAgents = await readFile(join(projectA, "AGENTS.md"), "utf8");
  assert.match(firstAgents, /Keep the legacy API compatible/u);
  assert.equal((firstAgents.match(/engineering-standards:begin/gu) || []).length, 1);
  const firstBaseline = JSON.parse(await readFile(join(projectA, ".engineering-standards/compliance-baseline.json"), "utf8"));
  assert.equal(firstBaseline.rules.find((rule) => rule.id === "AUTH-OTP-001").applicability, "applicable");
  assert.equal(firstBaseline.rules.find((rule) => rule.id === "AUTH-VERIFY-001").applicability, "applicable");
  assert.equal(firstBaseline.rules.find((rule) => rule.id === "CF-STATIC-001").applicability, "applicable");

  result = run(["onboard", "--project", projectA], projectA);
  assert.equal(result.status, 0, result.stderr);
  const secondAgents = await readFile(join(projectA, "AGENTS.md"), "utf8");
  assert.equal(secondAgents, firstAgents);
  assert.equal((secondAgents.match(/engineering-standards:begin/gu) || []).length, 1);

  const configPathA = join(projectA, ".engineering-standards/project-config.yaml");
  const configA = JSON.parse(await readFile(configPathA, "utf8"));
  configA.overrides["ERR-PROBLEM-001"] = {value: "legacy-envelope", reason: "公开旧客户端需要迁移期"};
  await writeFile(configPathA, `${JSON.stringify(configA, null, 2)}\n`);
  result = run(["onboard", "--project", projectA], projectA);
  assert.equal(result.status, 0, result.stderr);

  configA.overrides["AUTHZ-SERVER-001"] = {value: false, reason: "test must rejection"};
  await writeFile(configPathA, `${JSON.stringify(configA, null, 2)}\n`);
  result = run(["onboard", "--project", projectA], projectA);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /禁止覆盖 MUST/u);
  delete configA.overrides["AUTHZ-SERVER-001"];
  await writeFile(configPathA, `${JSON.stringify(configA, null, 2)}\n`);

  await put(join(projectB, "pyproject.toml"), "[project]\nname='project-b'\nversion='1.0.0'\n");
  await put(join(projectB, "migrations/001.sql"), "create table notes(id bigint primary key);\n");
  await put(join(projectB, "test/test_notes.py"), "def test_notes(): assert True\n");
  result = run(["onboard", "--project", projectB], projectB);
  assert.equal(result.status, 0, result.stderr);
  const baselineB = JSON.parse(await readFile(join(projectB, ".engineering-standards/compliance-baseline.json"), "utf8"));
  assert.equal(baselineB.rules.find((rule) => rule.id === "AUTH-OTP-001").applicability, "not_applicable");
  assert.equal(baselineB.rules.find((rule) => rule.id === "AUTH-VERIFY-001").applicability, "not_applicable");

  await put(join(projectC, "package.json"), JSON.stringify({name: "project-c"}));
  await put(join(projectC, "src/two-factor.ts"), "export const imageCaptcha = 'captcha';\nexport const mobileAuthenticator = 'totp';\n");
  result = run(["onboard", "--project", projectC], projectC);
  assert.equal(result.status, 0, result.stderr);
  const profileC = JSON.parse(await readFile(join(projectC, ".engineering-standards/project-profile.json"), "utf8"));
  assert.ok(profileC.capabilities.includes("captcha"));
  assert.ok(profileC.capabilities.includes("totp"));
  const baselineC = JSON.parse(await readFile(join(projectC, ".engineering-standards/compliance-baseline.json"), "utf8"));
  const verificationRuleC = baselineC.rules.find((rule) => rule.id === "AUTH-VERIFY-001");
  assert.equal(verificationRuleC.applicability, "applicable");
  assert.ok(verificationRuleC.evidence.some((item) => item.file === "src/two-factor.ts"));

  const lockPathA = join(projectA, ".engineering-standards/standards-lock.yaml");
  const lockA = JSON.parse(await readFile(lockPathA, "utf8"));
  lockA.standardsVersion = "0.0.9";
  lockA.standardsCommit = "old-a";
  lockA.rulesDigest = "old-a";
  await writeFile(lockPathA, `${JSON.stringify(lockA, null, 2)}\n`);
  const lockPathB = join(projectB, ".engineering-standards/standards-lock.yaml");
  const lockB = JSON.parse(await readFile(lockPathB, "utf8"));
  lockB.standardsVersion = "0.0.9";
  lockB.standardsCommit = "old-b";
  lockB.rulesDigest = "old-b";
  await writeFile(lockPathB, `${JSON.stringify(lockB, null, 2)}\n`);

  result = run(["upgrade", "--project", projectB, "--dry-run"], projectB);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).changed, true);
  result = run(["upgrade", "--project", projectB], projectB);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(await readFile(lockPathB, "utf8")).standardsVersion, standardsVersion);
  assert.equal(JSON.parse(await readFile(lockPathA, "utf8")).standardsVersion, "0.0.9", "unupgraded project must remain pinned");

  result = run(["rollback", "--project", projectB, "--latest"], projectB);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(await readFile(lockPathB, "utf8")).standardsVersion, "0.0.9");
});

test("user installation is repeatable, refuses unmanaged global rules, and uninstalls only managed skills", async (context) => {
  const fakeHome = await mkdtemp(join(tmpdir(), "engineering-standards-home-"));
  context.after(() => rm(fakeHome, {recursive: true, force: true}));
  let result = run(["install", "--user-home", fakeHome], root);
  assert.equal(result.status, 0, result.stderr);
  const manifest = JSON.parse(await readFile(join(fakeHome, ".engineering-standards/install-manifest.json"), "utf8"));
  assert.equal(manifest.skills.length, 7);
  await readFile(join(fakeHome, ".agents/skills/project-onboarding/SKILL.md"), "utf8");

  result = run(["sync", "--user-home", fakeHome], root);
  assert.equal(result.status, 0, result.stderr);

  await put(join(fakeHome, ".codex/AGENTS.md"), "# User custom global rules\n");
  result = run(["install", "--user-home", fakeHome, "--global-agents", "--dry-run"], root);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /拒绝覆盖/u);

  await writeFile(join(fakeHome, ".codex/AGENTS.md"), "", "utf8");
  result = run(["install", "--user-home", fakeHome, "--global-agents"], root);
  assert.equal(result.status, 0, result.stderr);
  const globalManifest = JSON.parse(await readFile(join(fakeHome, ".engineering-standards/install-manifest.json"), "utf8"));
  assert.match(await readFile(join(fakeHome, ".codex/AGENTS.md"), "utf8"), /engineering-standards:begin/u);
  assert.equal(await readFile(globalManifest.globalAgents.backup, "utf8"), "");

  result = run(["uninstall", "--user-home", fakeHome], root);
  assert.equal(result.status, 0, result.stderr);
  const uninstall = JSON.parse(result.stdout);
  assert.equal(uninstall.removed.length, 7);
  assert.equal(await readFile(join(fakeHome, ".codex/AGENTS.md"), "utf8"), "");
});

test("project-onboarding skill wrapper runs from an arbitrary existing project", async (context) => {
  const sandbox = await mkdtemp(join(tmpdir(), "engineering-standards-skill-"));
  context.after(() => rm(sandbox, {recursive: true, force: true}));
  const project = join(sandbox, "existing-project");
  await put(join(project, "package.json"), JSON.stringify({name: "existing-project"}));

  let result = runOnboardingSkill(["--project", project, "--dry-run"], project);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).mode, "dry-run");
  await assert.rejects(readFile(join(project, ".engineering-standards/standards-lock.yaml"), "utf8"), {code: "ENOENT"});

  result = runOnboardingSkill(["--project", project], project);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).mode, "applied");
  await readFile(join(project, ".engineering-standards/standards-lock.yaml"), "utf8");

  result = runOnboardingSkill(["--project", project, "--audit-only"], project);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).standardsVersion, standardsVersion);
});

test("invalid paths and unknown commands fail without partial project mutation", async (context) => {
  const sandbox = await mkdtemp(join(tmpdir(), "engineering-standards-errors-"));
  context.after(() => rm(sandbox, {recursive: true, force: true}));
  const notDirectory = join(sandbox, "not-directory");
  await writeFile(notDirectory, "x", "utf8");
  let result = run(["install", "--user-home", notDirectory], root);
  assert.notEqual(result.status, 0);
  result = run(["unknown-command"], root);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /未知命令/u);
});

test("auto-sync updates skills, shared rules, multi-tool managed blocks and workspace projects without clobbering custom rules", async (context) => {
  const sandbox = await mkdtemp(join(tmpdir(), "engineering-standards-autosync-"));
  context.after(() => rm(sandbox, {recursive: true, force: true}));
  const fakeHome = join(sandbox, "home");
  const workspace = join(sandbox, "workspace");
  const managedProject = join(workspace, "site-a");
  const unmanagedProject = join(workspace, "site-b");

  await put(join(fakeHome, ".gemini/config/GEMINI.md"), "# Private Supabase Rules\n\nKeep private intact.\n\n<!-- engineering-standards:begin -->\nold block\n<!-- engineering-standards:end -->\n");
  await put(join(fakeHome, ".codex/AGENTS.md"), "<!-- engineering-standards:begin -->\nold codex block\n<!-- engineering-standards:end -->\n");
  await put(join(fakeHome, ".claude/CLAUDE.md"), "# Unmanaged custom Claude rules only\n");
  await put(join(workspace, "AGENTS.md"), "# Workspace Header\n\n<!-- engineering-standards:begin -->\nold workspace block\n<!-- engineering-standards:end -->\n");

  await put(join(managedProject, "package.json"), JSON.stringify({name: "site-a"}));
  await put(join(managedProject, "AGENTS.md"), "# Site A custom rules\n\n<!-- engineering-standards:begin -->\nold project block\n<!-- engineering-standards:end -->\n");
  await put(join(managedProject, ".engineering-standards/standards-lock.yaml"), JSON.stringify({schemaVersion: 1, standardsVersion: "0.3.0", standardsCommit: "old", rulesDigest: "old"}));
  await put(join(unmanagedProject, "AGENTS.md"), "# Site B untouched\n");

  const configPath = join(fakeHome, ".engineering-standards/sync-config.json");
  await put(configPath, JSON.stringify({
    schemaVersion: 1,
    branch: "main",
    toolFiles: ["~/.codex/AGENTS.md", "~/.gemini/config/GEMINI.md", "~/.claude/CLAUDE.md"],
    workspaceFiles: [join(workspace, "AGENTS.md")],
    workspaceRoots: [workspace],
    upgradeProjects: false
  }, null, 2));

  const result = run(["auto-sync", "--user-home", fakeHome, "--config", configPath], root);
  assert.equal(result.status, 0, result.stderr);
  const summary = JSON.parse(result.stdout);
  assert.equal(summary.ok, true);
  assert.equal(summary.projects.length, 1);
  assert.equal(summary.projects[0].agents, "updated");

  const geminiText = await readFile(join(fakeHome, ".gemini/config/GEMINI.md"), "utf8");
  assert.match(geminiText, /Keep private intact/u);
  assert.match(geminiText, /PERF-BUDGET-001/u);
  assert.doesNotMatch(geminiText, /old block/u);

  const claudeText = await readFile(join(fakeHome, ".claude/CLAUDE.md"), "utf8");
  assert.equal(claudeText, "# Unmanaged custom Claude rules only\n");

  const siteAText = await readFile(join(managedProject, "AGENTS.md"), "utf8");
  assert.match(siteAText, /# Site A custom rules/u);
  assert.match(siteAText, /PERF-BUDGET-001/u);
  assert.doesNotMatch(siteAText, /old project block/u);

  const sharedRule = await readFile(join(fakeHome, ".agents/rules/performance-by-default.md"), "utf8");
  assert.match(sharedRule, /Performance-by-Default/u);

  const logLines = (await readFile(join(fakeHome, ".engineering-standards/sync.log"), "utf8")).trim().split(/\r?\n/u);
  assert.equal(logLines.length, 1);
  assert.equal(JSON.parse(logLines[0]).ok, true);
});
