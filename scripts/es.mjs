#!/usr/bin/env node
import {
  access,
  cp,
  mkdir,
  readFile,
  readdir,
  rm,
  stat,
  writeFile
} from "node:fs/promises";
import { createHash } from "node:crypto";
import { homedir } from "node:os";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const MANAGED_BEGIN = "<!-- engineering-standards:begin -->";
const MANAGED_END = "<!-- engineering-standards:end -->";
const SKIP_DIRS = new Set([".git", "node_modules", "dist", "build", "coverage", ".next", ".dart_tool", ".gradle", ".engineering-standards"]);
const TEXT_EXTENSIONS = new Set([".js", ".mjs", ".cjs", ".ts", ".tsx", ".jsx", ".py", ".sql", ".dart", ".go", ".rs", ".java", ".kt", ".json", ".jsonc", ".toml", ".yaml", ".yml", ".md", ".html", ".css", ".xml", ".gradle"]);

function parseArgs(argv) {
  const out = {_: []};
  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (!value.startsWith("--")) {
      out._.push(value);
      continue;
    }
    const [rawKey, inline] = value.slice(2).split("=", 2);
    if (inline !== undefined) out[rawKey] = inline;
    else if (argv[index + 1] && !argv[index + 1].startsWith("--")) out[rawKey] = argv[++index];
    else out[rawKey] = true;
  }
  return out;
}

function now() {
  return process.env.ES_FIXED_TIME || new Date().toISOString();
}

function json(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

async function readJson(path) {
  try {
    return JSON.parse((await readFile(path, "utf8")).replace(/^\uFEFF/u, ""));
  } catch (error) {
    throw new Error(`${path} 不是本体系要求的严格 JSON/YAML 子集：${error.message}`);
  }
}

async function writeText(path, content, dryRun = false) {
  if (dryRun) return;
  await mkdir(dirname(path), {recursive: true});
  await writeFile(path, content, "utf8");
}

function run(command, args, cwd = ROOT, extraEnv = null) {
  const env = extraEnv ? {...process.env, ...extraEnv} : process.env;
  const result = spawnSync(command, args, {cwd, encoding: "utf8", windowsHide: true, env});
  return {status: result.status, stdout: result.stdout?.trim() || "", stderr: result.stderr?.trim() || ""};
}

function git(cwd, args, extraEnv = null) {
  return run("git", ["-C", cwd, ...args], cwd, extraEnv);
}

function expandHome(targetPath, userHome = homedir()) {
  const raw = String(targetPath || "").trim();
  if (!raw) return "";
  if (raw === "~") return resolve(userHome);
  if (raw.startsWith("~/") || raw.startsWith("~\\")) return resolve(userHome, raw.slice(2));
  return resolve(raw);
}

function detectProxyEnv() {
  if (process.env.HTTP_PROXY || process.env.HTTPS_PROXY || process.env.http_proxy || process.env.https_proxy) return null;
  if (process.platform !== "win32") return null;
  const key = "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings";
  const enabled = run("reg", ["query", key, "/v", "ProxyEnable"]);
  if (enabled.status !== 0 || !/ProxyEnable\s+REG_DWORD\s+0x1\b/iu.test(enabled.stdout)) return null;
  const server = run("reg", ["query", key, "/v", "ProxyServer"]);
  if (server.status !== 0) return null;
  const match = server.stdout.match(/ProxyServer\s+REG_SZ\s+(.+)$/mu);
  const raw = match?.[1]?.trim();
  if (!raw) return null;
  let endpoint = raw;
  if (raw.includes("=")) {
    const pairs = Object.fromEntries(raw.split(";").map((part) => part.split("=", 2).map((item) => item.trim())).filter(([k, v]) => k && v));
    endpoint = pairs.https || pairs.http || "";
  }
  if (!endpoint) return null;
  const normalized = /^https?:\/\//iu.test(endpoint) ? endpoint : `http://${endpoint}`;
  return {HTTP_PROXY: normalized, HTTPS_PROXY: normalized};
}

function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

async function fileDigest(path) {
  return sha256(await readFile(path));
}

async function listFiles(root, options = {}) {
  const files = [];
  const maxFiles = options.maxFiles || 10000;
  async function walk(directory) {
    const entries = await readdir(directory, {withFileTypes: true});
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (files.length >= maxFiles) return;
      if (entry.isSymbolicLink()) continue;
      const full = join(directory, entry.name);
      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name) || options.includeManaged) await walk(full);
      } else if (entry.isFile()) {
        files.push(full);
      }
    }
  }
  if (await exists(root)) await walk(root);
  return files;
}

async function directoryDigest(root) {
  const files = await listFiles(root, {includeManaged: true});
  const hash = createHash("sha256");
  for (const file of files) {
    hash.update(relative(root, file).replaceAll(sep, "/"));
    hash.update(await readFile(file));
  }
  return hash.digest("hex");
}

function pointerGet(value, pointer) {
  if (!pointer || pointer === "#" || pointer === "#/") return value;
  return pointer.replace(/^#\//, "").split("/").reduce((current, part) => current?.[part.replaceAll("~1", "/").replaceAll("~0", "~")], value);
}

function simpleGlob(pattern) {
  const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, "\\$&").replaceAll("**/", "(?:.*/)?").replaceAll("**", ".*").replaceAll("*", "[^/]*");
  return new RegExp(`^${escaped}$`, "i");
}

function extension(path) {
  const name = basename(path);
  const dot = name.lastIndexOf(".");
  return dot >= 0 ? name.slice(dot).toLowerCase() : "";
}

async function readTextFiles(projectRoot) {
  const all = await listFiles(projectRoot, {maxFiles: 6000});
  const text = [];
  for (const path of all) {
    const info = await stat(path);
    if (info.size > 512_000) continue;
    if (!TEXT_EXTENSIONS.has(extension(path)) && !["Dockerfile", "Gemfile", "Makefile"].includes(basename(path))) continue;
    try {
      text.push({path, rel: relative(projectRoot, path).replaceAll(sep, "/"), content: await readFile(path, "utf8")});
    } catch {
      // Binary or transient files are outside the static evidence pass.
    }
  }
  return text;
}

function findEvidence(check, files, projectRoot) {
  if (check.kind === "path" || check.kind === "path-any") {
    const found = check.paths.filter((path) => files.some((file) => file.rel === path || file.rel.startsWith(`${path}/`)));
    return found.map((path) => ({file: path, line: 1, match: "path exists"}));
  }
  if (check.kind !== "content") return [];
  const pattern = new RegExp(check.pattern, "i");
  const globs = (check.globs || ["**/*"]).map(simpleGlob);
  const hits = [];
  for (const file of files) {
    if (!globs.some((glob) => glob.test(file.rel))) continue;
    const lines = file.content.split(/\r?\n/u);
    for (let index = 0; index < lines.length; index += 1) {
      if (pattern.test(lines[index])) {
        hits.push({file: file.rel, line: index + 1, match: lines[index].trim().slice(0, 160)});
        if (hits.length >= 5) return hits;
      }
    }
  }
  return hits;
}

function detectCapabilities(files) {
  const names = new Set(files.map((file) => file.rel.toLowerCase()));
  const corpus = files.map((file) => `${file.rel}\n${file.content.slice(0, 100_000)}`).join("\n").toLowerCase();
  const capabilities = new Set(["always"]);
  const add = (name, condition) => { if (condition) capabilities.add(name); };
  add("web", names.has("package.json") || /react|vue|svelte|next\.config|vite\.config/u.test(corpus));
  add("flutter", names.has("pubspec.yaml"));
  add("android", [...names].some((name) => name.endsWith("build.gradle") || name.endsWith("build.gradle.kts")));
  add("python", names.has("pyproject.toml") || names.has("requirements.txt"));
  add("cloudflare-workers", [...names].some((name) => /(^|\/)wrangler\.(toml|json|jsonc)$/u.test(name)));
  add("supabase", [...names].some((name) => name.startsWith("supabase/")) || /@supabase|supabase-js/u.test(corpus));
  add("database", capabilities.has("supabase") || /prisma|typeorm|sequelize|sqlalchemy|migrations?\//u.test(corpus));
  add("api", /(^|\/)api\/|openapi|swagger|router\.|app\.(get|post|put|delete)|export default.*fetch/u.test(corpus));
  add("public-endpoint", capabilities.has("api"));
  add("authentication", /auth|login|sign.?up|register|password|session/u.test(corpus));
  add("password", /password|password_hash|sign.?inwithpassword/u.test(corpus));
  add("session", /session|refresh.?token|jwt/u.test(corpus));
  add("email", /email/u.test(corpus) && capabilities.has("authentication"));
  add("otp", /otp|verification.?code|one.?time/u.test(corpus));
  add("captcha", /captcha|图形验证码|图片验证码|字符验证码/u.test(corpus));
  add("totp", /totp|authenticator|two.?factor|2fa|mfa|手机验证器/u.test(corpus));
  add("authorization", /permission|authorize|role|owner_id|user_id|row level security/u.test(corpus) || capabilities.has("api"));
  add("file-upload", /upload|multipart|formdata|r2bucket|storage\.from/u.test(corpus));
  add("billing", /payment|billing|invoice|ledger|balance|recharge/u.test(corpus));
  add("costly-operation", capabilities.has("billing") || /generation|provider|inference/u.test(corpus));
  add("async-job", /queue|workflow|job_id|task_id|status.*pending/u.test(corpus));
  add("deployment", capabilities.has("cloudflare-workers") || [...names].some((name) => name.startsWith(".github/workflows/") || ["dockerfile", "firebase.json", "netlify.toml"].includes(name)));
  return [...capabilities].sort();
}

function detectStacks(files, capabilities) {
  const names = new Set(files.map((file) => file.rel.toLowerCase()));
  const stacks = [];
  if (names.has("package.json")) stacks.push("node");
  if (capabilities.includes("web")) stacks.push("web");
  if (capabilities.includes("python")) stacks.push("python");
  if (capabilities.includes("flutter")) stacks.push("flutter");
  if (capabilities.includes("android")) stacks.push("android");
  if (capabilities.includes("cloudflare-workers")) stacks.push("cloudflare-workers");
  if (capabilities.includes("supabase")) stacks.push("supabase");
  return stacks;
}

function detectModules(files) {
  const modules = new Set();
  for (const file of files) {
    const first = file.rel.split("/")[0];
    if (![".", "", "node_modules"].includes(first) && file.rel.includes("/")) modules.add(first);
  }
  return [...modules].sort().slice(0, 30);
}

function gitInfo(projectRoot) {
  const inside = git(projectRoot, ["rev-parse", "--is-inside-work-tree"]);
  if (inside.status !== 0) return {isRepository: false, branch: null, head: null, dirty: null, remotes: [], recentCommits: []};
  const branch = git(projectRoot, ["branch", "--show-current"]).stdout || "detached";
  const head = git(projectRoot, ["rev-parse", "HEAD"]).stdout || null;
  const dirty = git(projectRoot, ["status", "--porcelain"]).stdout.split(/\r?\n/u).filter(Boolean);
  const remotes = git(projectRoot, ["remote"]).stdout.split(/\r?\n/u).filter(Boolean);
  const recentCommits = git(projectRoot, ["log", "-5", "--pretty=format:%h %s"]).stdout.split(/\r?\n/u).filter(Boolean);
  return {isRepository: true, branch, head, dirty, remotes, recentCommits};
}

async function standardsState() {
  const version = (await readFile(join(ROOT, "VERSION"), "utf8")).trim();
  const rulesPath = join(ROOT, "standards/rules.json");
  const rules = await readJson(rulesPath);
  const head = git(ROOT, ["rev-parse", "HEAD"]);
  return {version, commit: head.status === 0 ? head.stdout : "working-tree", rulesDigest: await fileDigest(rulesPath), rules};
}

function validateOverrides(config, rules) {
  const ruleMap = new Map(rules.rules.map((rule) => [rule.id, rule]));
  const errors = [];
  for (const [ruleId, value] of Object.entries(config.overrides || {})) {
    const rule = ruleMap.get(ruleId);
    if (!rule) errors.push(`未知规则覆盖：${ruleId}`);
    else if (rule.level === "MUST") errors.push(`禁止覆盖 MUST：${ruleId}`);
    else if (!value || typeof value !== "object" || !String(value.reason || "").trim()) errors.push(`覆盖 ${ruleId} 必须包含 reason`);
  }
  return errors;
}

function classifyRule(rule, capabilities, files, projectRoot) {
  const any = rule.applicability?.anyCapabilities || rule.triggers || [];
  const applicable = any.includes("always") || any.some((capability) => capabilities.includes(capability));
  const applicability = applicable ? "applicable" : rule.applicability?.absenceMeansNotApplicable ? "not_applicable" : "unknown";
  const evidence = applicability === "applicable"
    ? (rule.evidenceChecks || []).flatMap((check) => findEvidence(check, files, projectRoot))
    : [];
  let compliance = "manual-review";
  if (applicability === "not_applicable") compliance = "not-applicable";
  else if (applicability === "unknown") compliance = "manual-review";
  else if (evidence.length === 0) compliance = "finding";
  return {id: rule.id, name: rule.name, level: rule.level, severity: rule.severity, applicability, compliance, evidence};
}

function issueCategory(item) {
  if (item.severity === "critical") return "严重安全风险";
  if (item.severity === "high") return "高风险问题";
  if (item.severity === "optimization") return "优化建议";
  return "一般规范问题";
}

function makeAuditReport(profile, baseline, state) {
  const groups = new Map(["严重安全风险", "高风险问题", "一般规范问题", "优化建议", "历史兼容性问题"].map((key) => [key, []]));
  for (const item of baseline.rules.filter((rule) => rule.compliance === "finding")) groups.get(issueCategory(item)).push(item);
  if (profile.git.recentCommits.length > 0 || profile.git.remotes.length > 0) {
    groups.get("历史兼容性问题").push({id: "LEGACY-COMPAT", name: "项目存在历史与发布约束，整改前需验证旧数据、旧客户端和部署流程", evidence: []});
  }
  const lines = [
    "# Engineering Standards 存量项目接入审计",
    "",
    `- 审计时间：${baseline.auditedAt}`,
    `- 标准版本：${state.version}`,
    `- 标准提交：${state.commit}`,
    `- 项目阶段：${profile.stage}`,
    `- 部署状态：${profile.deploymentStatus}`,
    `- Git：${profile.git.isRepository ? `${profile.git.branch} / ${profile.git.head || "无提交"}` : "非 Git 仓库"}`,
    "",
    "## 技术栈与能力",
    "",
    `技术栈：${profile.stacks.join("、") || "未识别"}`,
    "",
    `能力：${profile.capabilities.join("、")}`,
    "",
    "## 规则适用矩阵",
    "",
    "| 规则 | 等级 | 适用性 | 合规状态 | 证据 |",
    "|---|---|---|---|---|",
    ...baseline.rules.map((item) => `| ${item.id} | ${item.level} | ${item.applicability} | ${item.compliance} | ${item.evidence.slice(0, 2).map((hit) => `${hit.file}:${hit.line}`).join("；") || "未发现可自动确认的证据"} |`),
    ""
  ];
  for (const [title, items] of groups) {
    lines.push(`## ${title}`, "");
    if (items.length === 0) lines.push("本次静态接入未识别此类 finding；这不等于真实运行环境已证明合规。", "");
    for (const item of items) {
      lines.push(`- **${item.id} ${item.name}**：${item.evidence?.length ? item.evidence.map((hit) => `${hit.file}:${hit.line}`).join("；") : "在已扫描的代码、配置、迁移和测试中未发现足以自动确认的证据"}。需按规则验收标准人工复核或在批准批次中整改。`);
    }
    lines.push("");
  }
  lines.push("## 边界与后续", "", "本报告是本地静态证据基线。部署配置存在不等于线上已部署；数据库迁移存在不等于远端 schema/RLS 已应用；关键词命中不等于控制已正确执行。首次接入未修改业务代码、数据库、历史数据、认证体系、生产配置或远程仓库。", "");
  return `${lines.join("\n")}\n`;
}

async function mergeManagedAgents(projectRoot, dryRun) {
  const target = join(projectRoot, "AGENTS.md");
  const block = (await readFile(join(ROOT, "templates/project-AGENTS.md"), "utf8")).trim();
  let original = (await exists(target)) ? await readFile(target, "utf8") : "";
  let updated;
  const start = original.indexOf(MANAGED_BEGIN);
  const end = original.indexOf(MANAGED_END);
  if (start >= 0 && end > start) updated = `${original.slice(0, start)}${block}${original.slice(end + MANAGED_END.length)}`;
  else updated = `${original}${original && !original.endsWith("\n") ? "\n" : ""}${original ? "\n" : ""}${block}\n`;
  await writeText(target, updated, dryRun);
  return {path: target, changed: updated !== original};
}

async function scanProject(projectRoot) {
  const files = await readTextFiles(projectRoot);
  const capabilities = detectCapabilities(files);
  const stacks = detectStacks(files, capabilities);
  const gitState = gitInfo(projectRoot);
  const hasDeployment = capabilities.includes("deployment");
  const stage = gitState.recentCommits.length > 10 || gitState.remotes.length > 0 ? "存量/可能已发布" : gitState.isRepository ? "开发中" : "未版本化存量目录";
  const deploymentStatus = hasDeployment ? "发现部署配置；线上状态尚待验证" : "未发现部署配置；尚无法判断";
  return {
    schemaVersion: 1,
    projectRoot,
    stacks,
    capabilities,
    modules: detectModules(files),
    stage,
    deploymentStatus,
    discovered: {
      agents: files.filter((file) => /(^|\/)agents(\.override)?\.md$/iu.test(file.rel)).map((file) => file.rel),
      skills: files.filter((file) => /(^|\/)\.agents\/skills\/[^/]+\/skill\.md$/iu.test(file.rel)).map((file) => file.rel),
      docs: files.filter((file) => /(^|\/)(readme|contributing|adr|docs)/iu.test(file.rel)).map((file) => file.rel).slice(0, 50),
      tests: files.filter((file) => /(^|\/)(test|tests|spec|__tests__)(\/|$)|\.(test|spec)\./iu.test(file.rel)).map((file) => file.rel).slice(0, 100),
      configs: files.filter((file) => /(^|\/)(package\.json|pyproject\.toml|pubspec\.yaml|wrangler\.|dockerfile|.*config\.)/iu.test(file.rel)).map((file) => file.rel).slice(0, 100)
    },
    git: gitState,
    _files: files
  };
}

async function existingOrDefaultConfig(projectRoot) {
  const path = join(projectRoot, ".engineering-standards/project-config.yaml");
  if (await exists(path)) return {path, config: await readJson(path), existing: true};
  return {
    path,
    existing: false,
    config: {schemaVersion: 1, project: {name: basename(projectRoot), remediation: "progressive"}, overrides: {}, exceptions: []}
  };
}

async function buildOnboarding(projectRoot) {
  const state = await standardsState();
  const profile = await scanProject(projectRoot);
  const {config, path: configPath, existing: configExisting} = await existingOrDefaultConfig(projectRoot);
  const overrideErrors = validateOverrides(config, state.rules);
  if (overrideErrors.length) throw new Error(overrideErrors.join("\n"));
  const rules = state.rules.rules.map((rule) => classifyRule(rule, profile.capabilities, profile._files, projectRoot));
  const baselinePath = join(projectRoot, ".engineering-standards/compliance-baseline.json");
  const coreBaseline = {schemaVersion: 1, standardsVersion: state.version, standardsCommit: state.commit, rules};
  let auditedAt = now();
  if (await exists(baselinePath)) {
    const previous = await readJson(baselinePath);
    const previousCore = {...previous};
    delete previousCore.auditedAt;
    if (JSON.stringify(previousCore) === JSON.stringify(coreBaseline)) auditedAt = previous.auditedAt;
  }
  const baseline = {...coreBaseline, auditedAt};
  const lockPath = join(projectRoot, ".engineering-standards/standards-lock.yaml");
  let lockedAt = now();
  if (await exists(lockPath)) {
    const old = await readJson(lockPath);
    if (old.standardsVersion === state.version && old.standardsCommit === state.commit && old.rulesDigest === state.rulesDigest) lockedAt = old.lockedAt;
  }
  const lock = {schemaVersion: 1, standardsVersion: state.version, standardsCommit: state.commit, source: {kind: "installed-manifest", repository: "engineering-standards"}, rulesDigest: state.rulesDigest, lockedAt};
  const cleanProfile = {...profile};
  delete cleanProfile._files;
  const migrationPlan = `# 渐进迁移计划\n\n- 基线时间：${auditedAt}\n- 建议分支：standards/onboarding-${auditedAt.slice(0, 10).replaceAll("-", "")}\n- 原则：新增和修改功能执行锁定标准；历史代码按严重安全风险、高风险、一般问题、优化和兼容性分批整改。\n- 禁止：未经批准的大规模重构、破坏性数据库迁移、认证替换、历史数据或生产配置修改。\n\n## 批次\n\n1. 对审计中的严重/高风险 finding 做人工复核，确认真实边界与测试方案。\n2. 在独立分支修复用户批准的最小批次，验证旧数据和旧客户端。\n3. 处理 DEFAULT/一般规范问题；项目覆盖必须记录理由。\n4. 评估优化建议；不以性能优化弱化安全或用户体验。\n5. 将成熟跨项目经验交给 standards-evolution 生成 draft 提案。\n`;
  const report = makeAuditReport(cleanProfile, baseline, state);
  return {state, profile: cleanProfile, baseline, lock, config, configPath, configExisting, report, migrationPlan};
}

async function onboard(args, auditOnly = false) {
  const projectRoot = resolve(String(args.project || process.cwd()));
  const result = await buildOnboarding(projectRoot);
  if (auditOnly) {
    process.stdout.write(json({project: projectRoot, standardsVersion: result.state.version, profile: result.profile, summary: summarizeBaseline(result.baseline)}));
    return;
  }
  const dryRun = Boolean(args["dry-run"]);
  const base = join(projectRoot, ".engineering-standards");
  const files = [
    [join(base, "project-profile.json"), json(result.profile)],
    [result.configPath, json(result.config)],
    [join(base, "standards-lock.yaml"), json(result.lock)],
    [join(base, "compliance-baseline.json"), json(result.baseline)],
    [join(base, "reports/onboarding-audit.md"), result.report],
    [join(base, "migration-plan.md"), result.migrationPlan]
  ];
  for (const [path, content] of files) {
    if (path === result.configPath && result.configExisting) continue;
    await writeText(path, content, dryRun);
  }
  const agents = await mergeManagedAgents(projectRoot, dryRun);
  process.stdout.write(json({mode: dryRun ? "dry-run" : "applied", project: projectRoot, standardsVersion: result.state.version, standardsCommit: result.state.commit, managedFiles: files.map(([path]) => relative(projectRoot, path).replaceAll(sep, "/")), agents: {path: relative(projectRoot, agents.path), changed: agents.changed}, summary: summarizeBaseline(result.baseline)}));
}

function summarizeBaseline(baseline) {
  return baseline.rules.reduce((out, rule) => {
    out.applicability[rule.applicability] = (out.applicability[rule.applicability] || 0) + 1;
    out.compliance[rule.compliance] = (out.compliance[rule.compliance] || 0) + 1;
    return out;
  }, {applicability: {}, compliance: {}});
}

async function validateRepository() {
  const errors = [];
  const state = await standardsState();
  const required = ["id", "name", "version", "status", "scope", "triggers", "level", "text", "rationale", "policyRefs", "exceptions", "implementationMappings", "acceptance", "tests", "sources", "verifiedAt", "changes"];
  const ids = new Set();
  const standardsText = (await Promise.all((await listFiles(join(ROOT, "standards"), {includeManaged: true})).filter((path) => path.endsWith(".md")).map((path) => readFile(path, "utf8")))).join("\n");
  for (const rule of state.rules.rules) {
    for (const field of required) if (!(field in rule)) errors.push(`${rule.id || "未知规则"} 缺少 ${field}`);
    if (ids.has(rule.id)) errors.push(`重复规则 ID：${rule.id}`);
    ids.add(rule.id);
    if (!/^[A-Z]+(?:-[A-Z]+)*-\d{3}$/u.test(rule.id)) errors.push(`规则 ID 格式错误：${rule.id}`);
    if (!["MUST", "DEFAULT", "SHOULD"].includes(rule.level)) errors.push(`${rule.id} 等级错误`);
    if (!standardsText.includes(rule.id)) errors.push(`${rule.id} 未出现在规范正文`);
    for (const ref of rule.policyRefs) {
      const [file, pointer = ""] = ref.split("#", 2);
      const path = join(ROOT, file);
      if (!(await exists(path))) errors.push(`${rule.id} 参数文件不存在：${file}`);
      else if (pointerGet(await readJson(path), pointer ? `#${pointer}` : "#") === undefined) errors.push(`${rule.id} 参数引用不存在：${ref}`);
    }
    for (const testPath of rule.tests) if (!(await exists(join(ROOT, testPath)))) errors.push(`${rule.id} 测试引用不存在：${testPath}`);
  }
  const policyFiles = (await listFiles(join(ROOT, "policies"), {includeManaged: true})).filter((path) => path.endsWith(".yaml"));
  for (const policyPath of policyFiles) {
    const policy = await readJson(policyPath);
    if (policy.schemaVersion !== 1) errors.push(`${relative(ROOT, policyPath)} schemaVersion 必须为 1`);
  }
  const skillFiles = (await listFiles(join(ROOT, ".agents/skills"), {includeManaged: true})).filter((path) => basename(path).toLowerCase() === "skill.md");
  for (const path of skillFiles) {
    const content = await readFile(path, "utf8");
    const folder = basename(dirname(path));
    if (!content.startsWith("---\n") || !new RegExp(`^name: ${folder}$`, "mu").test(content) || !/^description: .+/mu.test(content)) errors.push(`${relative(ROOT, path)} front matter 无效`);
    if (/\[TODO|TODO:/u.test(content)) errors.push(`${relative(ROOT, path)} 含未完成占位`);
    for (const match of content.matchAll(/\]\((references\/[^)]+)\)/gu)) if (!(await exists(join(dirname(path), match[1])))) errors.push(`${relative(ROOT, path)} 引用不存在：${match[1]}`);
  }
  const pkg = await readJson(join(ROOT, "package.json"));
  if (pkg.version !== state.version) errors.push("package.json 与 VERSION 不一致");
  if (!(await readFile(join(ROOT, "CHANGELOG.md"), "utf8")).includes(`## ${state.version}`)) errors.push("CHANGELOG 缺少当前版本");
  return {ok: errors.length === 0, errors, counts: {rules: state.rules.rules.length, policies: policyFiles.length, skills: skillFiles.length}};
}

async function doctor() {
  const validation = await validateRepository();
  const info = {
    repository: ROOT,
    version: (await readFile(join(ROOT, "VERSION"), "utf8")).trim(),
    node: process.version,
    nodeSupported: Number(process.versions.node.split(".")[0]) >= 20,
    git: run("git", ["--version"]).stdout || null,
    gitRepository: git(ROOT, ["rev-parse", "--is-inside-work-tree"]).status === 0,
    userSkillDefault: join(homedir(), ".agents/skills"),
    globalAgents: join(homedir(), ".codex/AGENTS.md"),
    validation
  };
  process.stdout.write(json(info));
  if (!info.nodeSupported || !validation.ok) process.exitCode = 1;
}

async function copySkill(source, target, existingManifest, dryRun, backupRoot) {
  const sourceDigest = await directoryDigest(source);
  const prior = existingManifest?.skills?.find((item) => resolve(item.target) === resolve(target));
  if (await exists(target)) {
    const currentDigest = await directoryDigest(target);
    if (currentDigest === sourceDigest) return {name: basename(source), target, digest: sourceDigest, unchanged: true};
    if (!prior) throw new Error(`拒绝覆盖非本体系管理的 Skill：${target}`);
    if (currentDigest !== prior.digest) throw new Error(`Skill 已被用户修改，拒绝覆盖：${target}`);
    if (!dryRun) {
      await mkdir(backupRoot, {recursive: true});
      await cp(target, join(backupRoot, basename(target)), {recursive: true, force: true});
      await rm(target, {recursive: true, force: true});
    }
  }
  if (!dryRun) await cp(source, target, {recursive: true, force: false});
  return {name: basename(source), target, digest: sourceDigest, unchanged: false};
}

async function copySharedRules(userHome, existingManifest, dryRun, backupRoot) {
  const sourceRoot = join(ROOT, "rules");
  if (!(await exists(sourceRoot))) return {rulesDir: join(userHome, ".agents/rules"), rules: []};
  const rulesDir = join(userHome, ".agents/rules");
  const entries = (await readdir(sourceRoot, {withFileTypes: true})).filter((entry) => entry.isFile() && entry.name.endsWith(".md")).sort((a, b) => a.name.localeCompare(b.name));
  const synced = [];
  if (!dryRun && entries.length > 0) await mkdir(rulesDir, {recursive: true});
  for (const entry of entries) {
    const source = join(sourceRoot, entry.name);
    const target = join(rulesDir, entry.name);
    const sourceDigest = await fileDigest(source);
    const prior = existingManifest?.rules?.find((item) => resolve(item.target) === resolve(target));
    if (await exists(target)) {
      const currentDigest = await fileDigest(target);
      if (currentDigest === sourceDigest) {
        synced.push({name: entry.name, target, digest: sourceDigest, unchanged: true});
        continue;
      }
      if (!prior) throw new Error(`拒绝覆盖非本体系管理的规则文件：${target}`);
      if (currentDigest !== prior.digest) throw new Error(`规则文件已被用户修改，拒绝覆盖：${target}`);
      if (!dryRun) {
        await mkdir(join(backupRoot, "rules"), {recursive: true});
        await cp(target, join(backupRoot, "rules", entry.name), {force: true});
      }
    }
    if (!dryRun) await cp(source, target, {force: true});
    synced.push({name: entry.name, target, digest: sourceDigest, unchanged: false});
  }
  return {rulesDir, rules: synced};
}

async function syncManagedFile(targetPath, blockContent, options = {}) {
  const {dryRun = false, appendIfUnmanaged = false, createIfMissing = false, backupRoot = null} = options;
  const targetExists = await exists(targetPath);
  if (!targetExists) {
    if (!createIfMissing) return {target: targetPath, status: "skipped-missing", changed: false};
    const updated = `${blockContent}\n`;
    await writeText(targetPath, updated, dryRun);
    return {target: targetPath, status: "created", changed: true, digest: sha256(updated)};
  }
  const original = await readFile(targetPath, "utf8");
  const start = original.indexOf(MANAGED_BEGIN);
  const end = original.indexOf(MANAGED_END);
  let updated;
  if (start >= 0 && end > start) {
    updated = `${original.slice(0, start)}${blockContent}${original.slice(end + MANAGED_END.length)}`;
  } else if (original.trim() === "") {
    updated = `${blockContent}\n`;
  } else if (appendIfUnmanaged) {
    updated = `${original}${original.endsWith("\n") ? "" : "\n"}\n${blockContent}\n`;
  } else {
    return {target: targetPath, status: "skipped-unmanaged", changed: false, reason: "文件不含受管理标记，已保留原文"};
  }
  if (updated === original) return {target: targetPath, status: "unchanged", changed: false, digest: sha256(original)};
  if (!dryRun && backupRoot) {
    const safeName = `${basename(dirname(targetPath))}-${basename(targetPath)}`.replace(/[^a-zA-Z0-9._-]/gu, "_");
    await writeText(join(backupRoot, "managed-files", safeName), original, false);
  }
  await writeText(targetPath, updated, dryRun);
  return {target: targetPath, status: "updated", changed: true, digest: sha256(updated)};
}

async function appendSyncLog(logPath, entry, dryRun = false) {
  if (dryRun) return;
  const maxLines = 200;
  let lines = [];
  if (await exists(logPath)) {
    lines = (await readFile(logPath, "utf8")).split(/\r?\n/u).filter(Boolean);
  }
  lines.push(JSON.stringify(entry));
  if (lines.length > maxLines) lines = lines.slice(lines.length - maxLines);
  await writeText(logPath, `${lines.join("\n")}\n`, false);
}

async function pullRepository(branch) {
  const inside = git(ROOT, ["rev-parse", "--is-inside-work-tree"]);
  if (inside.status !== 0) return {status: "skipped-not-git"};
  const currentBranch = git(ROOT, ["branch", "--show-current"]).stdout;
  const targetBranch = branch || currentBranch || "main";
  const dirty = git(ROOT, ["status", "--porcelain"]).stdout.split(/\r?\n/u).filter(Boolean);
  if (dirty.length > 0) return {status: "skipped-dirty", branch: currentBranch, dirtyCount: dirty.length};
  const beforeCommit = git(ROOT, ["rev-parse", "HEAD"]).stdout;
  const proxyEnv = detectProxyEnv();
  const fetched = git(ROOT, ["fetch", "origin", targetBranch], proxyEnv);
  if (fetched.status !== 0) return {status: "failed", stage: "fetch", branch: targetBranch, error: fetched.stderr || fetched.stdout};
  if (currentBranch && currentBranch !== targetBranch) {
    return {status: "skipped-branch-mismatch", currentBranch, targetBranch, beforeCommit};
  }
  const pulled = git(ROOT, ["pull", "--ff-only", "origin", targetBranch], proxyEnv);
  if (pulled.status !== 0) return {status: "failed", stage: "pull", branch: targetBranch, beforeCommit, error: pulled.stderr || pulled.stdout};
  const afterCommit = git(ROOT, ["rev-parse", "HEAD"]).stdout;
  return {status: beforeCommit === afterCommit ? "up-to-date" : "updated", branch: targetBranch, beforeCommit, afterCommit, proxyUsed: Boolean(proxyEnv)};
}

async function discoverManagedProjects(workspaceRoots) {
  const discovered = [];
  const seen = new Set();
  for (const rootDir of workspaceRoots) {
    if (!(await exists(rootDir))) continue;
    const entries = (await readdir(rootDir, {withFileTypes: true})).filter((entry) => entry.isDirectory()).sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      const full = resolve(rootDir, entry.name);
      if (full === resolve(ROOT) || seen.has(full)) continue;
      if (await exists(join(full, ".engineering-standards/standards-lock.yaml"))) {
        seen.add(full);
        discovered.push(full);
      }
    }
  }
  return discovered;
}

async function autoSync(args) {
  const userHome = resolve(String(args["user-home"] || homedir()));
  const stateDir = join(userHome, ".engineering-standards");
  const manifestPath = join(stateDir, "install-manifest.json");
  const configPath = resolve(String(args.config || join(stateDir, "sync-config.json")));
  const logPath = join(stateDir, "sync.log");
  const dryRun = Boolean(args["dry-run"]);
  const appendIfUnmanaged = Boolean(args["append-managed"]);
  const allowOffline = Boolean(args["allow-offline"]);
  const config = (await exists(configPath)) ? await readJson(configPath) : {
    schemaVersion: 1,
    branch: "main",
    toolFiles: ["~/.codex/AGENTS.md", "~/.gemini/config/GEMINI.md", "~/.claude/CLAUDE.md"],
    workspaceFiles: [],
    workspaceRoots: [],
    upgradeProjects: false
  };

  let pull = {status: "skipped"};
  if (args.pull) {
    pull = await pullRepository(String(args.branch || config.branch || "main"));
    if (pull.status === "failed" && !allowOffline) {
      await appendSyncLog(logPath, {at: now(), mode: dryRun ? "dry-run" : "auto-sync", ok: false, pull}, dryRun);
      throw new Error(`自动拉取失败（${pull.stage}）：${pull.error}`);
    }
  }

  const validation = await validateRepository();
  if (!validation.ok) {
    await appendSyncLog(logPath, {at: now(), mode: dryRun ? "dry-run" : "auto-sync", ok: false, pull, validationErrors: validation.errors}, dryRun);
    throw new Error(`标准仓库校验未通过，已中止同步：${validation.errors.join("；")}`);
  }

  const existingManifest = (await exists(manifestPath)) ? await readJson(manifestPath) : null;
  const skillsDir = resolve(String(args["skills-dir"] || existingManifest?.skillsDir || join(userHome, ".agents/skills")));
  const backupRoot = join(stateDir, "backups", now().replaceAll(":", "-").replaceAll(".", "-"));

  const skillSources = (await readdir(join(ROOT, ".agents/skills"), {withFileTypes: true})).filter((entry) => entry.isDirectory()).sort((a, b) => a.name.localeCompare(b.name));
  const skills = [];
  if (!dryRun) await mkdir(skillsDir, {recursive: true});
  for (const entry of skillSources) {
    skills.push(await copySkill(join(ROOT, ".agents/skills", entry.name), join(skillsDir, entry.name), existingManifest, dryRun, backupRoot));
  }

  const {rulesDir, rules} = await copySharedRules(userHome, existingManifest, dryRun, backupRoot);

  const globalBlock = (await readFile(join(ROOT, "templates/global-AGENTS.md"), "utf8")).trim();
  const projectBlock = (await readFile(join(ROOT, "templates/project-AGENTS.md"), "utf8")).trim();
  const toolTargets = [...new Set([...(config.toolFiles || []), ...(config.workspaceFiles || [])].map((item) => expandHome(item, userHome)).filter(Boolean))];
  const managedFiles = [];
  for (const target of toolTargets) {
    managedFiles.push(await syncManagedFile(target, globalBlock, {dryRun, appendIfUnmanaged, createIfMissing: false, backupRoot}));
  }

  const workspaceRoots = (config.workspaceRoots || []).map((item) => expandHome(item, userHome)).filter(Boolean);
  const projectPaths = await discoverManagedProjects(workspaceRoots);
  const upgradeProjects = Boolean(args["upgrade-projects"] || config.upgradeProjects);
  const projects = [];
  for (const projectRoot of projectPaths) {
    const agentsResult = await syncManagedFile(join(projectRoot, "AGENTS.md"), projectBlock, {dryRun, appendIfUnmanaged: false, createIfMissing: false, backupRoot});
    let upgraded = false;
    if (upgradeProjects) {
      const lockPath = join(projectRoot, ".engineering-standards/standards-lock.yaml");
      const old = await readJson(lockPath);
      const state = await standardsState();
      const changed = old.standardsVersion !== state.version || old.standardsCommit !== state.commit || old.rulesDigest !== state.rulesDigest;
      if (changed && !dryRun) {
        await backupProject(projectRoot);
        const result = await buildOnboarding(projectRoot);
        const base = join(projectRoot, ".engineering-standards");
        const outFiles = [
          [join(base, "project-profile.json"), json(result.profile)],
          [join(base, "standards-lock.yaml"), json(result.lock)],
          [join(base, "compliance-baseline.json"), json(result.baseline)],
          [join(base, "reports/onboarding-audit.md"), result.report],
          [join(base, "migration-plan.md"), result.migrationPlan]
        ];
        for (const [path, content] of outFiles) await writeText(path, content, false);
        upgraded = true;
      } else if (changed && dryRun) {
        upgraded = true;
      }
    }
    projects.push({project: projectRoot, agents: agentsResult.status, upgraded});
  }

  const state = await standardsState();
  const codexTarget = resolve(join(userHome, ".codex/AGENTS.md"));
  const codexSynced = managedFiles.find((item) => resolve(item.target) === codexTarget && item.digest);
  const globalAgents = codexSynced
    ? {target: codexTarget, digest: codexSynced.digest, backup: existingManifest?.globalAgents?.backup || null, targetExisted: true}
    : existingManifest?.globalAgents || null;

  const manifest = {
    schemaVersion: 1,
    repositoryPath: ROOT,
    version: state.version,
    commit: state.commit,
    installedAt: existingManifest?.installedAt || now(),
    updatedAt: now(),
    skillsDir,
    skills: skills.map(({name, target, digest}) => ({name, target, digest})),
    rulesDir,
    rules: rules.map(({name, target, digest}) => ({name, target, digest})),
    globalAgents,
    managedFiles: managedFiles.filter((item) => item.digest).map(({target, digest}) => ({target, digest}))
  };
  await writeText(manifestPath, json(manifest), dryRun);

  const summary = {
    at: now(),
    mode: dryRun ? "dry-run" : "auto-sync",
    ok: true,
    version: state.version,
    commit: state.commit,
    pull,
    skillsChanged: skills.filter((item) => !item.unchanged).length,
    rulesChanged: rules.filter((item) => !item.unchanged).length,
    managedFiles,
    projects
  };
  await appendSyncLog(logPath, summary, dryRun);
  process.stdout.write(json(summary));
}

async function install(args, syncMode = false) {
  const userHome = resolve(String(args["user-home"] || homedir()));
  const skillsDir = resolve(String(args["skills-dir"] || join(userHome, ".agents/skills")));
  const stateDir = join(userHome, ".engineering-standards");
  const manifestPath = join(stateDir, "install-manifest.json");
  const dryRun = Boolean(args["dry-run"]);
  const existingManifest = (await exists(manifestPath)) ? await readJson(manifestPath) : null;
  if (syncMode && !existingManifest) throw new Error(`尚未安装：${manifestPath}`);
  const backupRoot = join(stateDir, "backups", now().replaceAll(":", "-").replaceAll(".", "-"));
  let globalPlan = null;
  if (args["global-agents"]) {
    const target = resolve(String(args["global-agents-path"] || join(userHome, ".codex/AGENTS.md")));
    const block = (await readFile(join(ROOT, "templates/global-AGENTS.md"), "utf8")).trim();
    const targetExisted = await exists(target);
    const current = targetExisted ? await readFile(target, "utf8") : "";
    const start = current.indexOf(MANAGED_BEGIN);
    const end = current.indexOf(MANAGED_END);
    if (current && (start < 0 || end < start)) throw new Error(`全局 AGENTS 已存在且不受本体系管理，拒绝覆盖：${target}`);
    const updated = start >= 0 ? `${current.slice(0, start)}${block}${current.slice(end + MANAGED_END.length)}` : `${block}\n`;
    const originalBackup = existingManifest?.globalAgents?.backup || (targetExisted ? join(backupRoot, "global-AGENTS.md") : null);
    globalPlan = {target, current, updated, targetExisted, originalBackup};
  }

  const sources = (await readdir(join(ROOT, ".agents/skills"), {withFileTypes: true})).filter((entry) => entry.isDirectory()).sort((a, b) => a.name.localeCompare(b.name));
  const skills = [];
  if (!dryRun) await mkdir(skillsDir, {recursive: true});
  for (const entry of sources) skills.push(await copySkill(join(ROOT, ".agents/skills", entry.name), join(skillsDir, entry.name), existingManifest, dryRun, backupRoot));
  const {rulesDir, rules} = await copySharedRules(userHome, existingManifest, dryRun, backupRoot);

  let globalAgents = existingManifest?.globalAgents || null;
  if (globalPlan) {
    if (!dryRun && globalPlan.originalBackup && !(await exists(globalPlan.originalBackup))) {
      await mkdir(dirname(globalPlan.originalBackup), {recursive: true});
      await writeFile(globalPlan.originalBackup, globalPlan.current, "utf8");
    }
    await writeText(globalPlan.target, globalPlan.updated, dryRun);
    globalAgents = {target: globalPlan.target, digest: sha256(globalPlan.updated), backup: globalPlan.originalBackup, targetExisted: globalPlan.targetExisted};
  }

  const state = await standardsState();
  const manifest = {schemaVersion: 1, repositoryPath: ROOT, version: state.version, commit: state.commit, installedAt: existingManifest?.installedAt || now(), updatedAt: now(), skillsDir, skills: skills.map(({name, target, digest}) => ({name, target, digest})), rulesDir, rules: rules.map(({name, target, digest}) => ({name, target, digest})), globalAgents};
  await writeText(manifestPath, json(manifest), dryRun);
  process.stdout.write(json({mode: dryRun ? "dry-run" : syncMode ? "synced" : "installed", manifestPath, skills: skills.map((item) => item.target), rules: rules.map((item) => item.target), globalAgents: globalAgents?.target || "未修改"}));
}

async function uninstall(args) {
  const userHome = resolve(String(args["user-home"] || homedir()));
  const manifestPath = join(userHome, ".engineering-standards/install-manifest.json");
  if (!(await exists(manifestPath))) throw new Error(`未找到安装清单：${manifestPath}`);
  const manifest = await readJson(manifestPath);
  const dryRun = Boolean(args["dry-run"]);
  const removed = [];
  const removedRules = [];
  const restored = [];
  const preserved = [];
  for (const skill of manifest.skills || []) {
    if (!(await exists(skill.target))) continue;
    const digest = await directoryDigest(skill.target);
    if (digest !== skill.digest) preserved.push({path: skill.target, reason: "用户修改过，未删除"});
    else {
      if (!dryRun) await rm(skill.target, {recursive: true, force: true});
      removed.push(skill.target);
    }
  }
  for (const rule of manifest.rules || []) {
    if (!(await exists(rule.target))) continue;
    const digest = await fileDigest(rule.target);
    if (digest !== rule.digest) preserved.push({path: rule.target, reason: "规则文件已被用户修改，未删除"});
    else {
      if (!dryRun) await rm(rule.target, {force: true});
      removedRules.push(rule.target);
    }
  }
  if (manifest.globalAgents?.target && await exists(manifest.globalAgents.target)) {
    const current = await readFile(manifest.globalAgents.target, "utf8");
    if (sha256(current) !== manifest.globalAgents.digest) preserved.push({path: manifest.globalAgents.target, reason: "全局 AGENTS 已被用户修改，未恢复"});
    else if (manifest.globalAgents.backup && await exists(manifest.globalAgents.backup)) {
      if (!dryRun) await cp(manifest.globalAgents.backup, manifest.globalAgents.target, {force: true});
      restored.push(manifest.globalAgents.target);
    } else {
      if (!dryRun) await rm(manifest.globalAgents.target, {force: true});
      removed.push(manifest.globalAgents.target);
    }
  }
  if (!dryRun && preserved.length === 0) await rm(manifestPath, {force: true});
  process.stdout.write(json({mode: dryRun ? "dry-run" : "uninstalled", removed, removedRules, restored, preserved, manifestRetained: preserved.length > 0}));
}

async function backupProject(projectRoot) {
  const base = join(projectRoot, ".engineering-standards");
  const backup = join(base, "backups", now().replaceAll(":", "-").replaceAll(".", "-"));
  const rels = ["project-profile.json", "project-config.yaml", "standards-lock.yaml", "compliance-baseline.json", "reports/onboarding-audit.md", "migration-plan.md"];
  const copied = [];
  for (const relPath of rels) {
    const source = join(base, relPath);
    if (await exists(source)) {
      await mkdir(dirname(join(backup, relPath)), {recursive: true});
      await cp(source, join(backup, relPath), {force: true});
      copied.push(relPath);
    }
  }
  await writeFile(join(backup, "snapshot.json"), json({schemaVersion: 1, createdAt: now(), files: copied}), "utf8");
  return backup;
}

async function upgrade(args) {
  const projectRoot = resolve(String(args.project || process.cwd()));
  const lockPath = join(projectRoot, ".engineering-standards/standards-lock.yaml");
  if (!(await exists(lockPath))) throw new Error("项目尚未接入，先运行 onboard");
  const old = await readJson(lockPath);
  const state = await standardsState();
  const plan = {project: projectRoot, from: {version: old.standardsVersion, commit: old.standardsCommit}, to: {version: state.version, commit: state.commit}, changed: old.standardsVersion !== state.version || old.standardsCommit !== state.commit || old.rulesDigest !== state.rulesDigest};
  if (args["dry-run"] || !plan.changed) {
    process.stdout.write(json({mode: "dry-run", ...plan}));
    return;
  }
  const backup = await backupProject(projectRoot);
  await onboard({...args, project: projectRoot}, false);
  process.stdout.write(json({mode: "upgraded", ...plan, backup}));
}

async function rollback(args) {
  const projectRoot = resolve(String(args.project || process.cwd()));
  const backupsRoot = join(projectRoot, ".engineering-standards/backups");
  const backups = (await exists(backupsRoot)) ? (await readdir(backupsRoot, {withFileTypes: true})).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort() : [];
  if (args.list) {
    process.stdout.write(json({project: projectRoot, backups}));
    return;
  }
  if (!args.latest) throw new Error("使用 --list 或 --latest");
  const selected = backups.at(-1);
  if (!selected) throw new Error("没有可用项目快照");
  const source = join(backupsRoot, selected);
  const snapshot = await readJson(join(source, "snapshot.json"));
  for (const relPath of snapshot.files) {
    const target = join(projectRoot, ".engineering-standards", relPath);
    await mkdir(dirname(target), {recursive: true});
    await cp(join(source, relPath), target, {force: true});
  }
  process.stdout.write(json({mode: "rolled-back", project: projectRoot, snapshot: selected, files: snapshot.files}));
}

function usage() {
  return `Engineering Standards CLI\n\nCommands:\n  doctor\n  check\n  install [--dry-run] [--global-agents]\n  sync [--dry-run]\n  auto-sync [--pull] [--allow-offline] [--append-managed] [--upgrade-projects] [--config <path>] [--dry-run]\n  uninstall [--dry-run]\n  init --project <path> [--dry-run]\n  onboard --project <path> [--dry-run]\n  audit --project <path>\n  upgrade --project <path> [--dry-run]\n  rollback --project <path> --list|--latest\n`;
}

async function main() {
  const [command = "help", ...rest] = process.argv.slice(2);
  const args = parseArgs(rest);
  if (command === "help" || command === "--help" || command === "-h") process.stdout.write(usage());
  else if (command === "doctor") await doctor();
  else if (command === "check") {
    const result = await validateRepository();
    process.stdout.write(json(result));
    if (!result.ok) process.exitCode = 1;
  } else if (command === "install") await install(args, false);
  else if (command === "sync") await install(args, true);
  else if (command === "auto-sync") await autoSync(args);
  else if (command === "uninstall") await uninstall(args);
  else if (command === "init" || command === "onboard") await onboard(args, false);
  else if (command === "audit") await onboard(args, true);
  else if (command === "upgrade") await upgrade(args);
  else if (command === "rollback") await rollback(args);
  else throw new Error(`未知命令：${command}\n${usage()}`);
}

main().catch((error) => {
  process.stderr.write(`ERROR: ${error.message}\n`);
  process.exitCode = 1;
});
