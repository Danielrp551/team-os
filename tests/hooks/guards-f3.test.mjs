// The production guard (F3), in process. Written before the guard.
// Covers AE14, AE15, AE23 to AE25 of docs/initiatives/hooks/spec.md.

import { test } from "node:test";
import assert from "node:assert/strict";
import { judgeShell, concerns } from "../../plugins/team-os/lib/guards.mjs";
import { fakeIo, BLOCK } from "./helpers.mjs";

const PRODUCTION = [
  { pattern: "Bash(acmectl deploy * --env prod*)", matches: "acmectl deploy api --env prod", notMatches: "acmectl deploy api --env staging" },
  { pattern: "Bash(acmectl db migrate:*)", matches: "acmectl db migrate", notMatches: "acmectl db status" },
  { pattern: "Bash(* --project acme-prod*)", matches: "gcloud run deploy api --project acme-prod", notMatches: "gcloud run deploy api --project acme-dev" },
  { pattern: "Bash(deploy.sh prod*)", matches: "deploy.sh prod", notMatches: "deploy.sh staging" },
];
const ADOPTION = JSON.stringify({ company: { prefix: "ACME", deny: [], sharedBranches: ["main"], production: PRODUCTION } });
const io = fakeIo({
  "C:/work/repo/.git/HEAD": "ref: refs/heads/feature\n",
  "C:/work/repo/AGENTS.md": `${BLOCK}\n`,
  "C:/work/repo/.team-os/adoption.json": ADOPTION,
  "C:/work/old/.git/HEAD": "ref: refs/heads/feature\n",
  "C:/work/old/AGENTS.md": `${BLOCK}\n`,
  "C:/work/old/.team-os/adoption.json": JSON.stringify({ company: { prefix: "ACME", deny: [] } }),
  "C:/work/plain/.git/HEAD": "ref: refs/heads/main\n",
  "C:/work/plain/AGENTS.md": "# Not adopted\n",
  "C:/work/plain/.team-os/adoption.json": ADOPTION,
});
const REPO = "C:/work/repo";
const PROGRAMS = ["acmectl", "*"];

const answer = async (text, { shell = "bash", start = REPO, programs = PROGRAMS } = {}) => {
  const r = await judgeShell(text, shell, start, io, {}, programs);
  return r.answer === "pass" ? "pass" : `${r.answer} ${r.rule}`;
};
const each = async (texts, expected, opts) => {
  for (const t of texts) assert.equal(await answer(t, opts), expected, t);
};

test("AE14: a command that matches a production pattern asks, naming TO-WRK-6 and the pattern", async () => {
  await each(
    [
      "acmectl deploy api --env prod", "acmectl db migrate", "acmectl db migrate --to 42", "gcloud run deploy api --project acme-prod",
      "cd src && acmectl deploy api --env production", "timeout 600 acmectl deploy api --env prod", 'bash -c "acmectl deploy api --env prod"',
      "npm test && acmectl deploy web --env prod",
    ],
    "ask TO-WRK-6",
  );
  const r = await judgeShell("acmectl deploy api --env prod", "bash", REPO, io, {}, PROGRAMS);
  assert.match(r.reason, /Bash\(acmectl deploy \* --env prod\*\)/);
  assert.match(r.reason, /roll it back/);
});

test("AE14: every pattern that matched is named", async () => {
  const r = await judgeShell("acmectl deploy api --env prod --project acme-prod", "bash", REPO, io, {}, PROGRAMS);
  assert.equal(r.answer, "ask");
  assert.match(r.reason, /acmectl deploy \* --env prod\*/);
  assert.match(r.reason, /--project acme-prod/);
});

test("AE23: PowerShell's spelling gives the same answer", async () => {
  await each(["acmectl deploy api --env prod", "& acmectl.exe deploy api --env prod", "iex 'acmectl db migrate'"], "ask TO-WRK-6", { shell: "powershell" });
});

test("AE15: a production pattern's words as data, and commands that do not match, pass", async () => {
  await each(
    [
      'echo "acmectl deploy api --env prod"', 'git commit -m "acmectl deploy api --env prod"', "grep -n 'acmectl db migrate' docs/runbook.md",
      "acmectl deploy api --env staging", "acmectl db status", "gcloud run deploy api --project acme-dev", "acmectl status",
    ],
    "pass",
  );
});

test("AE24: a word built at run time that could make it touch production is unreadable under TO-WRK-6", async () => {
  await each(["acmectl deploy api --env $ENV", "$TOOL deploy api --env prod"], "ask TO-WRK-6");
  await each(["acmectl status $X", "acmectl deploy $SVC --env staging"], "pass");
});

test("AE25: outside an adopted repository, or without declared patterns, nothing asks", async () => {
  await each(["acmectl deploy api --env prod"], "pass", { start: "C:/work/plain" });
  await each(["acmectl deploy api --env prod"], "pass", { start: "C:/work/old" });
});

test("the quick reject lets a production program through, and rejects other commands without reading", () => {
  assert.equal(concerns("acmectl deploy api", ["acmectl"]), true);
  assert.equal(concerns("ACMECTL.exe deploy api", ["acmectl"]), true);
  assert.equal(concerns("npm test", ["acmectl"]), false);
  assert.equal(concerns("npm test", ["*"]), true);
  assert.equal(concerns("echo acmectlx", ["acmectl"]), false);
});

test("without the program list, a production command with no git passes the quick reject unread", async () => {
  assert.equal(await answer("acmectl deploy api --env prod", { programs: [] }), "pass");
});

// ---------------------------------------------------------------------------------------------
// The review of F3's plan (2026-12-23)

test("review of F3: package runners, a shell running a script, and xargs are judged by what they run", async () => {
  await each(["npx acmectl deploy api --env prod", "npx -y acmectl deploy api --env prod", "pnpm dlx acmectl db migrate", "pnpm exec acmectl db migrate", "bunx acmectl db migrate", "yarn dlx acmectl db migrate"], "ask TO-WRK-6");
  await each(["ls | xargs acmectl deploy", "bash ./deploy.sh prod", "sh scripts/deploy.sh prod --now", "./deploy.sh prod"], "ask TO-WRK-6");
  await each(["bash ./deploy.sh staging"], "pass");
});

test("review of F3: unreadable production commands ask under TO-WRK-6, with production's own words", async () => {
  await each(
    ["echo 'acmectl db migrate' | bash", 'eval "$CMD acmectl db migrate"', "sudo --frobnicate acmectl db migrate", "Start-Process acmectl -ArgumentList 'db','migrate'", 'acmectl db migrate "unclosed'],
    "ask TO-WRK-6",
    { shell: "bash" },
  );
  const r = await judgeShell("acmectl deploy api --env $ENV", "bash", REPO, io, {}, PROGRAMS);
  assert.match(r.reason, /production/);
  assert.doesNotMatch(r.reason, /what git would do/);
});

test("review of F3: in a folder that cannot be known, the session repository's patterns apply", async () => {
  assert.equal(await answer("cd $DIR && acmectl db migrate"), "ask TO-WRK-6");
});

test("review of F3: production is judged on git too, and joins git's own answer", async () => {
  const fixture = JSON.stringify({ company: { prefix: "ACME", deny: [], sharedBranches: ["main"], production: [{ pattern: "Bash(git push heroku *)", matches: "git push heroku main", notMatches: "git push origin main" }] } });
  const io2 = fakeIo({ "C:/w/r/.git/HEAD": "ref: refs/heads/feature\n", "C:/w/r/AGENTS.md": `${BLOCK}\n`, "C:/w/r/.team-os/adoption.json": fixture });
  const r = await judgeShell("git push heroku main", "bash", "C:/w/r", io2, {}, ["git"]);
  assert.equal(r.answer, "ask");
  assert.match(r.reason, /TO-WRK-6/);
  const f = await judgeShell("git push -f heroku main", "bash", "C:/w/r", io2, {}, ["git"]);
  assert.equal(f.answer, "refuse", "the shared branch refusal wins over the production ask");
});

test("review of F3: a malformed adoption.json guards no production and refuses nothing", async () => {
  const io3 = fakeIo({ "C:/w/r/.git/HEAD": "ref: refs/heads/feature\n", "C:/w/r/AGENTS.md": `${BLOCK}\n`, "C:/w/r/.team-os/adoption.json": "<<<<<<< HEAD\n{}\n=======\n" });
  assert.equal((await judgeShell("acmectl db migrate", "bash", "C:/w/r", io3, {}, ["*"])).answer, "pass");
  const io4 = fakeIo({ "C:/w/r/.git/HEAD": "ref: refs/heads/feature\n", "C:/w/r/AGENTS.md": `${BLOCK}\n`, "C:/w/r/.team-os/adoption.json": JSON.stringify({ company: { production: [{ pattern: 42 }, null, "x", { pattern: "Bash(acmectl db migrate:*)" }] } }) });
  assert.equal((await judgeShell("acmectl db migrate", "bash", "C:/w/r", io4, {}, ["*"])).answer, "ask");
  assert.equal((await judgeShell("ls -la", "bash", "C:/w/r", io4, {}, ["*"])).answer, "pass");
  const io5 = fakeIo({ "C:/w/r/.git/HEAD": "ref: refs/heads/feature\n", "C:/w/r/AGENTS.md": `${BLOCK}\n`, "C:/w/r/.team-os/adoption.json": JSON.stringify({ company: { production: [{ pattern: "acmectl db migrate" }] } }) });
  assert.equal((await judgeShell("acmectl db migrate", "bash", "C:/w/r", io5, {}, ["*"])).answer, "pass", "an entry not in the pattern shape is left out");
});
