// The guards that act in every folder (F4): credentials and the standard. Written before the guards.
// Covers AE17 to AE20, AE23, AE30 (in part), AE32 to AE36 of docs/initiatives/hooks/spec.md.

import { test } from "node:test";
import assert from "node:assert/strict";
import { judgeShell, judgeEdit, concerns } from "../../plugins/team-os/lib/guards.mjs";
import { fakeIo } from "./helpers.mjs";

const STD = "# Git\n\nLevel: company · Prefix: ACME · Owner: Ana\n\n### ACME-GIT-1 · x\n";
const BLOCK = [
  "<!-- team-os:begin -->",
  "- **Standard:** core team-os 0.0.38 · company acme-team-os · project `docs/standard/`, prefix ACME, lead Ana (TO-DCL-1)",
  "<!-- team-os:end -->",
].join("\n");
const AGENTS = `# App\n\nOur notes.\n\n${BLOCK}\n\nMore notes.\n`;
const io = fakeIo({
  // a folder that is not a repository
  "C:/home/ana/scratch/.env": "API_KEY=x\n",
  "C:/home/ana/scratch/.env.example": "API_KEY=\n",
  "C:/home/ana/scratch/notes.md": "# Notes\n",
  // the company's instance: not adopted, but its standard has the header
  "C:/work/acme-team-os/.git/HEAD": "ref: refs/heads/main\n",
  "C:/work/acme-team-os/plugin/standard/git.md": STD,
  "C:/work/acme-team-os/README.md": "# Acme team-os\n\nThe header looks like `Level: company · Prefix: ACME · Owner: Ana`.\n",
  // an adopted repository
  "C:/work/app/.git/HEAD": "ref: refs/heads/feature\n",
  "C:/work/app/AGENTS.md": AGENTS,
  "C:/work/app/.team-os/adoption.json": JSON.stringify({ company: { prefix: "ACME", deny: ["Read(./.env)", "Read(./vault/**)"] } }),
  "C:/work/app/docs/standard/api.md": "# API\n\nThe project's rules.\n",
  "C:/work/app/vault/token.txt": "x\n",
  "C:/work/app/src/a.ts": "",
  "C:/work/app/README.md": "# App\n",
});
const SCRATCH = "C:/home/ana/scratch";
const INSTANCE = "C:/work/acme-team-os";
const APP = "C:/work/app";

// "hide": the command runs, and the mod hides the values of what it prints (D-10)
const shell = async (text, start, sh = "bash") => {
  const r = await judgeShell(text, sh, start, io);
  return r.answer === "pass" ? (r.mask ? "hide" : "pass") : `${r.answer} ${r.rule}`;
};
const edit = async (tool, input, start = APP) => {
  const r = await judgeEdit(tool, input, start, io);
  return r.answer === "pass" ? "pass" : `${r.answer} ${r.rule}`;
};

// ---------------------------------------------------------------------------------------------
// Credentials (TO-SEC-1)

test("AE32, D-10: showing a credential file runs with its values hidden, in any folder", async () => {
  for (const start of [SCRATCH, APP]) {
    for (const t of ["cat .env", "head -5 .env", "tail .env", "less .env", "more .env", "grep API_KEY .env", "rg -n KEY .env", "sed -n 1p .env", "awk 1 .env", "sort .env", "base64 .env", "cat < .env", 'echo "$(cat .env)"', "timeout 5 cat .env", "bash -c 'cat .env'"]) {
      assert.equal(await shell(t, start), "hide", `${t} in ${start}`);
    }
  }
  for (const t of ["Get-Content .env", "gc .env", "Get-Content -Path .env", "Select-String -Path .env -Pattern KEY", "type .env"]) {
    assert.equal(await shell(t, SCRATCH, "powershell"), "hide", t);
  }
});

test("AE33: staging a credential file is refused, in any folder", async () => {
  for (const t of ["git add .env", "git add -f .env", "git add src/a.ts .env", "git stage .env.production"]) {
    assert.equal(await shell(t, APP), "refuse TO-SEC-1", t);
  }
  assert.equal(await shell("git add -f .env", SCRATCH), "refuse TO-SEC-1");
});

test("AE34: look-alikes, data, and handing the file to a program pass", async () => {
  for (const t of ["cat .env.example", "grep -n API_KEY .env.example", 'grep -rn ".env" src/', 'git commit -m "stop reading .env"', "source .env", ". ./.env", "docker run --env-file .env app", "cp .env.example .env", "ls -la .env", "echo .env >> .gitignore", "cat notes.md"]) {
    assert.equal(await shell(t, SCRATCH), "pass", t);
  }
});

test("AE32: the company's deny patterns guard their own files in its adopted repositories", async () => {
  const r = await judgeShell("cat vault/token.txt", "bash", APP, io, {}, [], { words: ["vault"] });
  assert.equal(r.answer, "pass");
  assert.equal(r.mask, "whole", "a file of unknown shape is hidden whole");
  assert.equal(await shell("cat src/a.ts", APP), "pass");
});

// ---------------------------------------------------------------------------------------------
// The standard (ADR 0027)

const STD_FILE = "C:/work/acme-team-os/plugin/standard/git.md";

test("AE17: an edit to a file that carries the standard's header asks, in any folder", async () => {
  assert.equal(await edit("Edit", { file_path: STD_FILE, old_string: "x", new_string: "y" }, INSTANCE), "guide ADR-0027");
  assert.equal(await edit("Write", { file_path: STD_FILE, content: "# Git\n" }, INSTANCE), "guide ADR-0027");
  assert.equal(await edit("MultiEdit", { file_path: STD_FILE, edits: [{ old_string: "x", new_string: "y" }] }, INSTANCE), "guide ADR-0027");
  assert.equal(await edit("Write", { file_path: "C:/home/ana/scratch/new.md", content: "# New\n\nLevel: core · Prefix: TO · Owner: x\n" }, SCRATCH), "guide ADR-0027", "a new file that carries the header");
  assert.equal(await edit("Edit", { file_path: "C:/home/ana/scratch/notes.md", old_string: "# Notes", new_string: "# Notes\n\nLevel: core · Prefix: TO · Owner: x" }, SCRATCH), "guide ADR-0027", "an edit that adds the header");
  const r = await judgeEdit("Edit", { file_path: STD_FILE, old_string: "x", new_string: "y" }, INSTANCE, io);
  assert.match(r.reason, /amend-standard/);
  assert.match(r.reason, /approval in the chat/);
});

test("AE17: an edit to a file without the header passes, a README that quotes the header included", async () => {
  assert.equal(await edit("Edit", { file_path: "C:/work/acme-team-os/README.md", old_string: "x", new_string: "y" }, INSTANCE), "pass");
  assert.equal(await edit("Write", { file_path: "C:/home/ana/scratch/notes.md", content: "# Notes\n" }, SCRATCH), "pass");
  assert.equal(await edit("Edit", { file_path: "C:/work/app/src/a.ts", old_string: "a", new_string: "b" }), "pass");
});

test("AE36, AE18: in an adopted repository, the project standard, adoption.json and the team-os block ask", async () => {
  assert.equal(await edit("Edit", { file_path: "C:/work/app/docs/standard/api.md", old_string: "rules", new_string: "rules!" }), "guide ADR-0027");
  assert.equal(await edit("Write", { file_path: "C:/work/app/docs/standard/new.md", content: "# New\n" }), "guide ADR-0027");
  assert.equal(await edit("Edit", { file_path: "C:/work/app/.team-os/adoption.json", old_string: "ACME", new_string: "ACMX" }), "guide ADR-0027");
  assert.equal(await edit("Edit", { file_path: "C:/work/app/AGENTS.md", old_string: "prefix ACME", new_string: "prefix ACMX" }), "guide ADR-0027");
  assert.equal(await edit("Edit", { file_path: "C:/work/app/AGENTS.md", old_string: "<!-- team-os:end -->", new_string: "" }), "guide ADR-0027");
  assert.equal(await edit("Write", { file_path: "C:/work/app/AGENTS.md", content: AGENTS.replace("prefix ACME", "prefix ACMX") }), "guide ADR-0027");
});

test("AE18: the rest of AGENTS.md is the project's, and passes", async () => {
  assert.equal(await edit("Edit", { file_path: "C:/work/app/AGENTS.md", old_string: "Our notes.", new_string: "Our notes, longer." }), "pass");
  assert.equal(await edit("Write", { file_path: "C:/work/app/AGENTS.md", content: AGENTS.replace("More notes.", "Even more notes.") }), "pass");
});

test("AE19: a shell command that changes a standard file asks; AE20: one that only reads it passes", async () => {
  for (const t of ["sed -i 's/x/y/' plugin/standard/git.md", "echo x >> plugin/standard/git.md", "mv plugin/standard/git.md old.md", "rm plugin/standard/git.md", "node -e \"require('fs').writeFileSync('plugin/standard/git.md', '')\"", "perl -pi -e 's/x/y/' plugin/standard/git.md", "tee plugin/standard/git.md", "git checkout -- plugin/standard/git.md"]) {
    assert.equal(await shell(t, INSTANCE), "guide ADR-0027", t);
  }
  for (const t of ["cat plugin/standard/git.md", "grep -n ACME plugin/standard/git.md", "sed -n 1,5p plugin/standard/git.md", "git diff plugin/standard/git.md", "git log -p plugin/standard/git.md", "wc -l plugin/standard/git.md", "git add plugin/standard/git.md", "cp plugin/standard/git.md /tmp/x.md", "ls plugin/standard/git.md", "cat README.md", "echo x >> README.md"]) {
    assert.equal(await shell(t, INSTANCE), "pass", t);
  }
  assert.equal(await shell("Set-Content plugin/standard/git.md 'x'", INSTANCE, "powershell"), "guide ADR-0027");
  assert.equal(await shell("echo x >> AGENTS.md", APP), "guide ADR-0027");
  assert.equal(await shell("cat AGENTS.md", APP), "pass");
});

test("the quick reject lets credential and standard words through, and nothing else", () => {
  for (const t of ["cat .env", "cat x.md", "sed -i s/a/b/ AGENTS.md", "cat secrets/x", "jq . adoption.json"]) assert.equal(concerns(t), true, t);
  for (const t of ["npm test", "ls -la", "node build.mjs"]) assert.equal(concerns(t), false, t);
});

// ---------------------------------------------------------------------------------------------
// The review of F4's plan (2026-12-23)

const denyIo = fakeIo({
  "C:/work/core-deny/.git/HEAD": "ref: refs/heads/main\n",
  "C:/work/core-deny/AGENTS.md": `${BLOCK}\n`,
  "C:/work/core-deny/.team-os/adoption.json": JSON.stringify({ company: { deny: ["Read(./.env)", "Read(./.env.*)", "Read(./**/*.env)", "Read(./secrets/**)", "Read(./**/*.tfvars)"] } }),
  "C:/work/core-deny/.env.example": "",
  "C:/work/core-deny/secrets/README.md": "",
  "C:/work/core-deny/prod.tfvars": "",
});
const inDeny = async (t, words) => {
  const r = await judgeShell(t, "bash", "C:/work/core-deny", denyIo, {}, [], { words });
  return r.answer === "pass" ? "pass" : `${r.answer} ${r.rule}`;
};

test("review of F4: look-alikes win over the company's deny patterns, and the deny words reach the quick reject", async () => {
  assert.equal(await inDeny("cat .env.example"), "pass");
  assert.equal(await inDeny("cat secrets/README.md"), "pass");
  const tf = await judgeShell("cat prod.tfvars", "bash", "C:/work/core-deny", denyIo, {}, [], { words: ["tfvars"] });
  assert.equal(tf.mask, "whole");
});

test("review of F4: a program's own operand is not a file, and look-alikes have many shapes", async () => {
  for (const t of ["jq -r .key resp.json", "jq .env devcontainer.json", "yq .services.api.env compose.yaml", "rg -g '*.key' KEY src", "rg KEY -g '*.key' src", "grep -rn x --include '*.pem' .", "grep --include='*.pem' -rn x .", "cat example.env", "cat sample.env", "cat credentials.example.json", "cat src/secrets/index.ts", "cat docs/secrets/rotation.md", "head .venv/lib/site-packages/certifi/cacert.pem", "cat node_modules/x/key.pem", "cat .env.dist"]) {
    assert.equal(await shell(t, SCRATCH), "pass", t);
  }
});

test("review of F4: uses that print nothing pass; the refusal says how to load the file instead", async () => {
  for (const t of ["grep -q KEY .env", "grep -c KEY .env", "grep -l KEY .env", "sed -i s/a/b/ .env", "cut -d= -f1 .env", "export $(cat .env | xargs)", "TOKEN=$(grep ^TOKEN .env | cut -d= -f2)"]) {
    assert.equal(await shell(t, SCRATCH), "pass", t);
  }
  const r = await judgeShell("cat .env", "bash", SCRATCH, io);
  assert.equal(r.mask, "values");
});

test("review of F4: more ways to print a credential are hidden; a key file is hidden whole", async () => {
  for (const t of ["cat ~/.aws/credentials", "cat .netrc", "cat .git-credentials", "cat .env*", "git show HEAD:.env", "git diff .env", "diff .env .env.example", 'cat "$HOME/.ssh/id_rsa"', 'echo "$(cat .env)"', "cat < .env", "x=$(< .env); echo $x"]) {
    assert.equal(await shell(t, SCRATCH), "hide", t);
  }
  assert.equal(await shell("Get-Content .env,.env.local", SCRATCH, "powershell"), "hide");
  assert.equal((await judgeShell('cat "$HOME/.ssh/id_rsa"', "bash", SCRATCH, io)).mask, "whole");
  assert.equal((await judgeShell("cat .env id_rsa", "bash", SCRATCH, io)).mask, "whole", "the strongest wins");
});

test("review of F4: a redirection with no command, or after a group, still writes its file", async () => {
  for (const t of ["> plugin/standard/git.md", "{ echo a; echo b; } > plugin/standard/git.md", "( echo a ) > plugin/standard/git.md", "for f in a; do echo $f; done > plugin/standard/git.md"]) {
    assert.equal(await shell(t, INSTANCE), "guide ADR-0027", t);
  }
});

test("review of F4: more programs only read the standard", async () => {
  for (const t of ["test -f plugin/standard/git.md", "find plugin -name git.md", "git grep ACME plugin/standard/git.md", "sha256sum plugin/standard/git.md", "sort plugin/standard/git.md", "nl plugin/standard/git.md", "echo plugin/standard/git.md", "markdownlint plugin/standard/git.md"]) {
    assert.equal(await shell(t, INSTANCE), "pass", t);
  }
  for (const t of ["Test-Path plugin/standard/git.md", "Get-Item plugin/standard/git.md", "gc plugin/standard/git.md", "sls ACME plugin/standard/git.md"]) {
    assert.equal(await shell(t, INSTANCE, "powershell"), "pass", t);
  }
  assert.equal(await shell("markdownlint --fix plugin/standard/git.md", INSTANCE), "guide ADR-0027");
});

test("review of F4: a template with placeholders and a test fixture are not the standard", async () => {
  const tio = fakeIo({
    "C:/work/core/templates/instance/declarations.md": "# {{Company}} declarations\n\nLevel: company · Prefix: {{PREFIX}} · Owner: {{owner}}\n",
    "C:/work/core/tests/validator/fixtures/instance/plugin/standard/backend.md": "# Backend\n\nLevel: company · Prefix: ACME · Owner: Ana\n",
  });
  for (const f of ["C:/work/core/templates/instance/declarations.md", "C:/work/core/tests/validator/fixtures/instance/plugin/standard/backend.md"]) {
    const r = await judgeEdit("Edit", { file_path: f, old_string: "#", new_string: "##" }, "C:/work/core", tio);
    assert.equal(r.answer, "pass", f);
  }
});

test("review of F4: NotebookEdit's path, a BOM, CRLF, and an edit with replace_all", async () => {
  const bio = fakeIo({
    "C:/w/std.md": "\uFEFF# Git\r\n\r\nLevel: core · Prefix: TO · Owner: x\r\n",
    "C:/w/app/.git/HEAD": "ref: refs/heads/f\n",
    "C:/w/app/AGENTS.md": `${BLOCK}\n\nprefix ACME outside\n`,
    "C:/w/nb.ipynb": "{}",
  });
  assert.equal((await judgeEdit("Edit", { file_path: "C:/w/std.md", old_string: "Git", new_string: "Git2" }, "C:/w", bio)).answer, "guide");
  assert.equal((await judgeEdit("NotebookEdit", { notebook_path: "C:/w/nb.ipynb", new_source: "print(1)" }, "C:/w", bio)).answer, "pass");
  assert.equal((await judgeEdit("Edit", { file_path: "C:/w/app/AGENTS.md", old_string: "prefix ACME", new_string: "prefix ACMX", replace_all: true }, "C:/w/app", bio)).answer, "guide", "replace_all reaches into the block");
});

test("review of F4: a file error while looking at a candidate never refuses", async () => {
  const eio = { ...fakeIo({ "C:/work/app/.git/HEAD": "ref: refs/heads/f\n", "C:/work/app/AGENTS.md": `${BLOCK}\n` }) };
  const base = eio.kind;
  eio.kind = async (p) => { if (/weird\.md/.test(p)) throw new Error("EINVAL: invalid argument"); return base(p); };
  assert.equal((await judgeShell("cat weird.md", "bash", APP, eio)).answer, "pass");
});

test("D-10: the Read and Grep tools on a credential file are hidden too, in any folder", async () => {
  const { judgeRead } = await import("../../plugins/team-os/lib/guards.mjs");
  assert.equal((await judgeRead("Read", { file_path: "C:/home/ana/scratch/.env" }, SCRATCH, io)).mask, "values");
  assert.equal((await judgeRead("Read", { file_path: "C:/home/ana/.ssh/id_ed25519" }, SCRATCH, io)).mask, "whole");
  assert.equal((await judgeRead("Read", { file_path: "C:/home/ana/scratch/.env.example" }, SCRATCH, io)).mask, null);
  assert.equal((await judgeRead("Grep", { pattern: "KEY", path: "C:/home/ana/scratch/.env" }, SCRATCH, io)).mask, "values");
  assert.equal((await judgeRead("Grep", { pattern: "KEY", glob: "*.env" }, SCRATCH, io)).mask, "values");
  assert.equal((await judgeRead("Grep", { pattern: "KEY", path: "C:/home/ana/scratch" }, SCRATCH, io)).mask, "lines", "a search over a folder is filtered line by line");
});
