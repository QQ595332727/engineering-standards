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
  assert.equal(auth.verificationAttempts.serverEnforced, true);
  assert.equal(auth.verificationAttempts.atomic, true);
  assert.equal(auth.verificationAttempts.defaultMaxConsecutiveFailures, 5);
  assert.equal(auth.verificationAttempts.captchaRefreshDoesNotReset, true);
  assert.equal(auth.verificationAttempts.totpTimeStepDoesNotReset, true);
  assert.equal(limits.verification.maxConsecutiveFailures, 5);
  assert.equal(limits.verification.progressiveBackoff, true);
});

test("low-entropy verification rule covers CAPTCHA, email codes and TOTP on the server", async () => {
  const data = JSON.parse(await readFile(join(root, "standards/rules.json"), "utf8"));
  const rule = data.rules.find((item) => item.id === "AUTH-VERIFY-001");
  assert.equal(rule.level, "MUST");
  assert.equal(rule.severity, "critical");
  assert.deepEqual(rule.applicability.anyCapabilities, ["captcha", "otp", "totp"]);
  assert.match(rule.text, /服务端/u);
  assert.match(rule.text, /换图/u);
  assert.match(rule.text, /TOTP 时间步/u);
  assert.ok(rule.acceptance.some((item) => item.includes("并发错误")));
});

test("Gmail formatting has its own DEFAULT rule without weakening account matching consistency", async () => {
  const data = JSON.parse(await readFile(join(root, "standards/rules.json"), "utf8"));
  const gmail = data.rules.find((rule) => rule.id === "INPUT-EMAIL-GMAIL-001");
  assert.equal(gmail.level, "DEFAULT");
  assert.equal(gmail.scope, "universal");
  assert.equal(gmail.status, "active");
  assert.ok(gmail.policyRefs.includes("policies/authentication.yaml#/email/gmailAliases"));
  assert.equal(data.rules.find((rule) => rule.id === "INPUT-EMAIL-001").level, "MUST");
});

test("performance-by-default rule is universal MUST and preserves UX and security boundaries", async () => {
  const data = JSON.parse(await readFile(join(root, "standards/rules.json"), "utf8"));
  const perf = data.rules.find((item) => item.id === "PERF-BUDGET-001");
  assert.ok(perf);
  assert.equal(perf.level, "MUST");
  assert.equal(perf.scope, "universal");
  assert.equal(perf.status, "active");
  assert.deepEqual(perf.applicability.anyCapabilities, ["always"]);
  assert.ok(perf.policyRefs.includes("policies/security.yaml#/performance"));
  assert.match(perf.text, /付费版/u);
  assert.match(perf.text, /用户体验/u);
  assert.match(perf.text, /安全边界/u);
});

test("unified Alipay opcpay payment rule encodes site secret isolation, fast settlement, resource guardrails and auto-sync", async () => {
  const data = JSON.parse(await readFile(join(root, "standards/rules.json"), "utf8"));
  const pay = data.rules.find((item) => item.id === "PAY-OPCPAY-001");
  assert.ok(pay);
  assert.equal(pay.level, "DEFAULT");
  assert.equal(pay.scope, "universal");
  assert.equal(pay.status, "active");
  assert.ok(pay.policyRefs.includes("policies/security.yaml#/payment"));
  assert.match(pay.text, /ALIPAY_API_10/u);
  assert.match(pay.text, /\/access/u);
  assert.match(pay.text, /\/consume/u);
  assert.match(pay.text, /Realtime/u);
  assert.match(pay.text, /engineering-standards/u);
  const sharedDoc = await readFile(join(root, "rules/alipay-opcpay-payment.md"), "utf8");
  assert.match(sharedDoc, /ALIPAY_API_1000/u);
  assert.match(sharedDoc, /active_at/u);
});

test("Turnstile pre-execution rule encodes relaxed timeouts, hidden-tab guard, public-page zero load and server boundaries", async () => {
  const data = JSON.parse(await readFile(join(root, "standards/rules.json"), "utf8"));
  const human = data.rules.find((item) => item.id === "AUTH-HUMAN-001");
  assert.ok(human);
  assert.equal(human.level, "DEFAULT");
  assert.equal(human.scope, "universal");
  assert.equal(human.status, "active");
  assert.ok(human.policyRefs.includes("policies/authentication.yaml#/humanVerification"));
  assert.match(human.text, /30s/u);
  assert.match(human.text, /20s/u);
  assert.match(human.text, /45s\/60s/u);
  assert.match(human.text, /refresh-expired/u);
  assert.match(human.text, /0 Turnstile/u);
  const auth = JSON.parse(await readFile(join(root, "policies/authentication.yaml"), "utf8"));
  assert.equal(auth.humanVerification.scriptLoadTimeoutMs, 30000);
  assert.equal(auth.humanVerification.configRequestTimeoutMs, 20000);
  assert.equal(auth.humanVerification.challengeTimeoutMs, 60000);
  assert.equal(auth.humanVerification.autoFallbackTimeoutMs, 45000);
  assert.equal(auth.humanVerification.retry, "auto");
  assert.equal(auth.humanVerification.retryIntervalMs, 4000);
  assert.equal(auth.humanVerification.pauseRefreshWhenHidden, true);
  assert.equal(auth.humanVerification.zeroLoadOnPublicPages, true);
  const sharedDoc = await readFile(join(root, "rules/turnstile-human-check.md"), "utf8");
  assert.match(sharedDoc, /visibilitychange/u);
  assert.match(sharedDoc, /PlatformView/u);
});

test("SEO-GEO-001 rule enforces root prerender, single H1, zero fabricated ratings, AI crawlers and PageSpeed >= 90", async () => {
  const data = JSON.parse(await readFile(join(root, "standards/rules.json"), "utf8"));
  const seo = data.rules.find((item) => item.id === "SEO-GEO-001");
  assert.ok(seo);
  assert.equal(seo.level, "DEFAULT");
  assert.equal(seo.scope, "universal");
  assert.equal(seo.status, "active");
  assert.deepEqual(seo.applicability.anyCapabilities, ["always"]);
  assert.ok(seo.policyRefs.includes("policies/security.yaml#/seoGeo"));
  assert.match(seo.text, /<div id="root">/u);
  assert.match(seo.text, /GPTBot/u);
  assert.match(seo.text, /PageSpeed >= 90/u);
  const sec = JSON.parse(await readFile(join(root, "policies/security.yaml"), "utf8"));
  assert.equal(sec.seoGeo.prerenderInRootNotNoscript, true);
  assert.equal(sec.seoGeo.singleClearH1PerPage, true);
  assert.equal(sec.seoGeo.noFabricatedRatings, true);
  assert.equal(sec.seoGeo.avoidUnratedSoftwareAppSchema, true);
  assert.equal(sec.seoGeo.allowMainstreamAiCrawlers, true);
  assert.equal(sec.seoGeo.lazyLoadNonHomeChunks, true);
  assert.equal(sec.seoGeo.targetPageSpeedScore, 90);
  const sharedDoc = await readFile(join(root, "rules/seo-geo-web-vitals.md"), "utf8");
  assert.match(sharedDoc, /noscript/u);
  assert.match(sharedDoc, /Service/u);
});

test("extracting Gmail formatting keeps the existing policy unchanged", async () => {
  const auth = JSON.parse(await readFile(join(root, "policies/authentication.yaml"), "utf8"));
  assert.equal(auth.email.trim, true);
  assert.equal(auth.email.domainCase, "lower");
  assert.equal(auth.email.localPartCase, "lower-for-account-match");
  assert.deepEqual(auth.email.gmailAliases, {
    enabled: true,
    domains: ["gmail.com", "googlemail.com"],
    canonicalDomain: "gmail.com",
    removeDots: true,
    removePlusSuffix: true,
  });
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
