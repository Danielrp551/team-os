// Hiding the values of a credential file (D-10): what the model sees instead of the file. Written before the code.
// Covers AE32 and AE34 of docs/initiatives/hooks/spec.md, as D-10 changed them.

import { test } from "node:test";
import assert from "node:assert/strict";
import { hideStyle, hideValues, hideWhole, hideCredentialLines } from "../../plugins/team-os/lib/secrets.mjs";

test("D-10: each NAME=value keeps its name and loses its value; an empty one says so", () => {
  const out = hideValues('API_KEY=sk-12345\nexport DB_URL="postgres://u:p@h/db"\nEMPTY=\n# a comment\nPORT=8080\n');
  assert.doesNotMatch(out, /sk-12345|postgres:|8080/);
  assert.match(out, /API_KEY=•••• \(8 characters\)/);
  assert.match(out, /export DB_URL=•••• \(19 characters\)/);
  assert.match(out, /EMPTY=\n/);
  assert.match(out, /# a comment/);
});

test("D-10: JSON and YAML values, an INI file, and a key block inside any text are hidden", () => {
  // an invented key of four letters, not a credential: gitleaks:allow
  const json = hideValues('{\n  "type": "service_account",\n  "private_key": "-----BEGIN PRIVATE KEY-----\\nMIIE\\n-----END PRIVATE KEY-----\\n"\n}'); // gitleaks:allow
  assert.doesNotMatch(json, /service_account|MIIE/);
  assert.match(json, /"private_key": ••••/);
  const yaml = hideValues("db:\n  password: hunter2\n  user: app\n");
  assert.doesNotMatch(yaml, /hunter2/);
  assert.match(yaml, /password: ••••/);
  const ini = hideValues("[default]\naws_secret_access_key = abc/123\n");
  assert.doesNotMatch(ini, /abc\/123/);
  const pem = hideValues("before\n-----BEGIN OPENSSH PRIVATE KEY-----\nb3BlbnNzaA\n-----END OPENSSH PRIVATE KEY-----\nafter\n");
  assert.doesNotMatch(pem, /b3BlbnNzaA/);
  assert.match(pem, /before[\s\S]*after/);
});

test("D-10: a key block cut before its end, as `head` shows it, is hidden to the end, padding included", () => {
  // invented lines, not a key: gitleaks:allow
  const cut = hideValues("-----BEGIN OPENSSH PRIVATE KEY-----\nb3BlbnNzaAAAAAAA\nQUJDREVGR0hJSktM==\n"); // gitleaks:allow
  assert.doesNotMatch(cut, /b3BlbnNzaA|QUJDREVGR0hJSktM/);
  assert.match(cut, /^\[team-os - a key is hidden\]$/);
});

test("D-10: a key file is hidden whole, with how many lines it had", () => {
  const out = hideWhole("-----BEGIN RSA PRIVATE KEY-----\nMIIE\nabc\n-----END RSA PRIVATE KEY-----\n");
  assert.doesNotMatch(out, /MIIE|abc/);
  assert.match(out, /4 lines/);
});

test("D-10: which files lose their values and which are hidden whole", () => {
  for (const p of [".env", ".env.local", "prod.env", "credentials.json", "gcp/service-account.json", ".npmrc", "/home/ana/.aws/credentials", "config/secrets/app.yaml"]) assert.equal(hideStyle(p), "values", p);
  for (const p of ["server.pem", "tls.key", "id_rsa", "store.p12", ".netrc", ".git-credentials", "config/secrets/blob.bin"]) assert.equal(hideStyle(p), "whole", p);
});

test("D-10: lines of a search that come from a credential file lose their values; the others stay", () => {
  const out = hideCredentialLines("src/a.ts:3:const KEY = process.env.API_KEY\n.env:1:API_KEY=sk-999\napp/.env.local:2:TOKEN=t0k3n\nREADME.md:1:API_KEY=see docs\n");
  assert.doesNotMatch(out, /sk-999|t0k3n/);
  assert.match(out, /src\/a\.ts:3:const KEY = process\.env\.API_KEY/);
  assert.match(out, /README\.md:1:API_KEY=see docs/);
  assert.match(out, /\.env:1:API_KEY=••••/);
  assert.equal(hideCredentialLines("nothing to see\n"), "nothing to see\n");
  assert.match(hideCredentialLines("C:\\w\\.env:1:API_KEY=sk-1\n"), /API_KEY=••••/);
});

test("D-10, seen in a real session: a search through a credential file keeps the file, the line number and the name", () => {
  // Select-String and grep -n print path:N: before each line; the name after it stays readable, the value goes
  // invented values, not credentials: gitleaks:allow
  const out = hideValues("config\\app-keys.yml:3:webhook_token: also-invented-4402\nsrc/x.env-4-API_KEY=sk-777\n"); // gitleaks:allow
  assert.doesNotMatch(out, /also-invented-4402|sk-777/);
  assert.match(out, /^config\\app-keys\.yml:3:webhook_token: •••• \(18 characters\)$/m);
  assert.match(out, /^src\/x\.env-4-API_KEY=•••• \(6 characters\)$/m);
  // a line that only looks like a prefix, with nothing left to hide after it, is hidden as before
  assert.equal(hideValues("db.example:5432:abc"), "db.example:•••• (8 characters)");
  // a .pgpass line keeps host, port and database; the user and the password are hidden
  assert.doesNotMatch(hideValues("db.example.com:5432:shop:admin:hunter2pass"), /admin|hunter2pass/);
  // a word with no dot and no separator is not a path, so nothing after it is kept
  assert.doesNotMatch(hideValues("localhost:5432:admin:hunter2pass"), /admin|hunter2pass/);
});
