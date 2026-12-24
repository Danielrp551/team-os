// The credential names and the standard's header (F4). Written before lib/secrets.mjs and lib/standard.mjs.
// Covers AE17 and AE32 to AE34 of docs/initiatives/hooks/spec.md.

import { test } from "node:test";
import assert from "node:assert/strict";
import { isCredential, denyGlobs } from "../../plugins/team-os/lib/secrets.mjs";
import { hasHeader } from "../../plugins/team-os/lib/standard.mjs";

test("AE32: credential files by name and folder", () => {
  for (const p of [".env", "app/.env", ".env.local", ".env.production", "prod.env", "C:\\work\\app\\.env", "certs/server.pem", "tls.key", "store.p12", "cert.pfx", "/home/ana/.ssh/id_rsa", "id_ed25519", "id_ecdsa", "id_dsa", "credentials.json", "gcp/service-account-prod.json", "secrets/db.yaml", "config/secrets/token"]) {
    assert.equal(isCredential(p), true, p);
  }
});

test("AE34: look-alikes and ordinary files are not credentials", () => {
  for (const p of [".env.example", ".env.sample", ".env.template", "secrets/README.md", "id_rsa.pub", "id_ed25519.pub", "envelope.ts", "src/env.ts", ".envrc", "package.json", "credentials.example.json", "README.md", "keys.txt", "my.keystore.md", "api.key.ts", "monkey.ts", "docs/secrets.md"]) {
    assert.equal(isCredential(p), false, p);
  }
});

test("AE32: the company's deny patterns from adoption.json add their own files", () => {
  const globs = denyGlobs(["Read(./.env)", "Read(./config/*.pem)", "Read(./**/*.secret)", "Read(./vault/**)", "Bash(rm -rf *)"]);
  assert.equal(isCredential("vault/x.yaml", globs, "C:/w/r/vault/x.yaml", "C:/w/r"), true);
  assert.equal(isCredential("deep/a/b.secret", globs, "C:/w/r/deep/a/b.secret", "C:/w/r"), true);
  assert.equal(isCredential("vaulted.txt", globs, "C:/w/r/vaulted.txt", "C:/w/r"), false);
});

test("AE17: the standard's header is one of the first five lines, outside a fence", () => {
  assert.equal(hasHeader("# Git\n\nLevel: core · Prefix: TO · Owner: the maintainer\n"), true);
  assert.equal(hasHeader("# Acme\n\nLevel: company · Prefix: ACME · Owner: Ana\nScope: x\n"), true);
  assert.equal(hasHeader("1\n2\n3\n4\n5\nLevel: core · Prefix: TO · Owner: x\n"), false, "line six");
  assert.equal(hasHeader("# Plan\n\n```\nLevel: core · Prefix: TO · Owner: x\n```\n"), false, "in a fence");
  assert.equal(hasHeader("# Notes\n\nLevel: beginner\n"), false, "Level: alone");
  assert.equal(hasHeader(""), false);
});
