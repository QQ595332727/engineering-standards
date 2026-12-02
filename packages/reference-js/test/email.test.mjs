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
