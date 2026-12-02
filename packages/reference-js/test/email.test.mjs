import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { canonicalizeEmail } from "../src/email.mjs";

const policy = JSON.parse(await readFile(new URL("../../../policies/authentication.yaml", import.meta.url), "utf8")).email;

test("canonicalizes the approved Gmail alias strategy", () => {
  assert.equal(canonicalizeEmail(" A.B+news@googlemail.com ", policy), "ab@gmail.com");
});

test("preserves plus and dots for non-Gmail domains", () => {
  assert.equal(canonicalizeEmail("A.B+news@Example.COM", policy), "a.b+news@example.com");
});

test("rejects malformed input", () => {
  assert.throws(() => canonicalizeEmail("not-an-email", policy), /invalid shape/);
});

test("Gmail dot, first-plus and legacy-domain variants share an idempotent account key", () => {
  for (const domain of ["gmail.com", "googlemail.com"]) {
    for (const local of ["abcd", "a.bcd", "ab.cd", "abc.d", "a.b.cd", "a.bc.d", "ab.c.d", "a.b.c.d"]) {
      for (const suffix of ["", "+news", "+news+other", "+."]) {
        const canonical = canonicalizeEmail(` ${local.toUpperCase()}${suffix}@${domain.toUpperCase()} `, policy);
        assert.equal(canonical, "abcd@gmail.com");
        assert.equal(canonicalizeEmail(canonical, policy), canonical);
      }
    }
  }
});

test("Gmail formatting does not leak into custom, Workspace, subdomain or suffix-lookalike addresses", () => {
  for (const domain of ["example.com", "company.example", "mail.gmail.com", "gmail.com.example", "googlemail.com.example", "notgmail.com"]) {
    assert.equal(canonicalizeEmail(`A.B+news@${domain}`, policy), `a.b+news@${domain}`);
  }
});

test("an explicit disabled Gmail alias policy preserves the original local and domain spelling after base matching normalization", () => {
  const disabled = { ...policy, gmailAliases: { ...policy.gmailAliases, enabled: false } };
  assert.equal(canonicalizeEmail(" A.B+news@GoogleMail.COM ", disabled), "a.b+news@googlemail.com");
});

test("Gmail formatting rejects an empty canonical local part", () => {
  for (const value of ["+news@gmail.com", ".+news@googlemail.com"]) {
    assert.throws(() => canonicalizeEmail(value, policy), /empty local/);
  }
});
