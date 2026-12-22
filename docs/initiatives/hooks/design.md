# Design: the hooks

Draft for the maintainer's decisions. Nothing here is built.

## Approaches considered

The real choice is how a guard reads a command. The research (§4) showed that the guards most used today moved away from patterns over raw text because of false positives.

### A. Minimal: patterns over the text, with quoted strings blanked
- What empresa-os's credential hook does: blank the `-m` message, split on spaces and separators, match patterns.
- **Cost:** about 200 lines.
- **Ties us to:** the false positives of §1 of `STATUS.md`. It misses `bash -c "…"` and heredocs, and a word inside a string still matches. It cannot meet AE16 or AE17.
- **Fits our case:** no.

### B. Vendor a full Bash parser, and write a PowerShell tokenizer
- `unbash` 6.0.6 (ISC, no dependencies, about 322 KB): a complete Bash syntax tree. We write the walker, the PowerShell tokenizer and the rules.
- **Cost:** a smaller walker, and third-party code that runs before every shell command of every person.
- **Ties us to:** one maintainer's project, published ten months ago. TO-SEC-10 makes adding it a reviewed decision. Nobody has run it here: auto mode refused the probe.
- **Fits our case:** it reads more of Bash than the guards need.

### C. Pragmatic: our own reader for the subset the guards need
- One lexer for each shell. Each covers quotes, escapes, separators, comments, heredocs and here-strings, `$(…)` and backticks, `--%`, and the wrappers that carry a command: `bash -c`, `powershell -Command`, `cmd /c`, `env`, `sudo`, `timeout`.
- Anything outside that subset makes the command "unreadable". The guard then applies AE24 instead of guessing.
- **Cost:** about 500 to 700 lines of our own, with no dependencies.
- **Ties us to:** keeping the subset honest, with the research's git table, the replay corpus and seeded cases as tests.
- **Fits our case:** yes. It is small enough to read in one sitting, and "unreadable" makes its gaps visible instead of silent.

**Recommendation:** C. It changes nothing a person sees and adds no dependency, so it is an engineering choice, reported to the maintainer (D-5).

## Architecture

```
plugins/team-os/
├── lib/                       the reader, pure, shared with the validator (ADR 0028)
│   ├── shell.mjs              a command text and its shell → simple commands with their arguments, plus "unreadable" and why
│   ├── git-args.mjs           git's arguments → the subcommand, its options with abbreviations and combined flags, the repository it acts on
│   ├── patterns.mjs           Claude Code's Bash(…) shape, matched against a simple command's arguments
│   └── guards.mjs             a call and its context → refuse, ask or pass, with the rule and the reason
└── hooks/
    ├── hooks.json             { "modules": ["./register.ts"] }
    └── register.ts            the mod: reads the context through $, calls guards.mjs, answers tool.check
```

**How a call flows:**
1. The mod registers one `tool.check` hook on Bash, PowerShell, Edit, Write and NotebookEdit, with its own `.catch` that refuses.
2. It reads the session's current folder (`$.session.cwd()`).
3. `shell.mjs` splits the command into simple commands. Each `cd`, `Set-Location`, `git -C` and `--git-dir` moves the folder that the commands after it act on.
4. For each folder, the mod finds the repository root (the nearest `.git` above it, a folder or a file), reads its `AGENTS.md` and `.team-os/adoption.json`, and the current branch from `HEAD` in the git folder. It caches them by path and modification time, so adopting a repository mid-session takes effect on the next call. A missing or unreadable `adoption.json` gives the core's defaults, and the reason says so.
5. `guards.mjs` answers each simple command. The most restrictive answer wins: refuse, then ask, then pass.
6. **The answer:**
   - refuse returns `{ decision: 'deny', reason }`;
   - ask returns `{ decision: 'ask', reason }`, unless the engine's own verdict was already a deny;
   - pass returns the engine's verdict unchanged.

**Why one `tool.check` hook, not `tool.call`.** Only `tool.check` can ask. One event keeps a single path and a single `.catch`, and a refusal there reaches the model with the plugin's name ([`research.md`](research.md) §2). This is an engineering choice, reported to the maintainer.

## Data and contracts

| Contract | Today | The change | Owner |
|---|---|---|---|
| `.team-os/adoption.json`, `company` | `prefix`, `deny` | Adds `sharedBranches` (names and `*` patterns) and `production` (each a pattern with one "must match" and one "must not match" example). An additive change: absent means none | `adopt-repo` writes it from the instance; the validator checks it (REP) |
| Runbook, «Commands that touch production» | A free list of examples | Each item is a pattern in Claude Code's `Bash(…)` shape, with its two examples | The instance; the validator checks the examples (INS, AE12) |
| Declarations, «Shared branches» | `{{list}}` | Unchanged: names and `*` patterns | The instance |
| The team-os block | «Standard» names the project standard's path | Unchanged: the standard guard reads that path | `adopt-repo` |

No instance exists yet, so nothing has to migrate.

TO-DCL-6 already asks a company to declare "the production command patterns that require authorization". The two examples per pattern are a template format and a validator check, not a change to the rule. Shared branches and production patterns are copied into each repository, as the prefix and the deny rules already are (F5 of the validator), because the guard and CI must work without the private instance. Reading the instance plugin from the person's machine was discarded: its install folder depends on the person's configuration and version, and CI does not have it.

**What each answer says.** Every reason names the rule id, what happened and what to do instead. For example: "TO-GIT-2: stage files by explicit path. `git add -A` stages everything, including files nobody reviewed. Use `git add <path>`."

## Patterns used, and why

- **Ports and adapters.** The pure reader decides; the mod only reads the context and answers. So `node --test` covers every decision without Claude Code, and `claude plugin test` covers only the adapter.
- **Fail closed where the standard applies.** Every registration has its own `.catch`. In an adopted repository it refuses. Outside one, where only the credential and standard guards act, it lets the call pass ([ADR 0031](../../decisions/0031-outside-adopted-repositories-guard-credentials-and-the-standard-and-let-a-failure-pass.md)). When the failure happens before the guard knows whether the repository is adopted, it refuses. In the research, a neighbor's `.catch` once answered for a hook without one. We do not rely on that.
- **Most restrictive wins,** as in Claude Code's own rules and in Codex.
- **Look-alikes as tests.** The research's "allow" rows are tests as much as its "refuse" rows.

## Distribution

- The mod ships inside the team-os plugin, so it reaches everyone who updates the plugin (ADR 0011, ADR 0012).
- **CI:**
  - installs a pinned Claude Code of at least 2.1.339;
  - runs `claude plugin validate` and fails on `gating hook without .catch`;
  - runs `claude plugin test` and `node --test` over the reader.

## Rollout and rollback

- **Phases,** each delivered and approved on its own:
  - F1: the reader and the staging guard, loaded in a real session on both shells. This proves the failure handler, the gate and the replay.
  - F2: skipping hooks and rewriting branches.
  - F3: production, with the contract changes and the validator's checks.
  - F4: the guards that act in every folder, credentials and the standard.
  - F5: the close: the amendments, the maintainer's interactive check, and `adopt-repo`'s guide.
  - F6: the warnings, if the appetite allows.
- **Rollback:** revert the plugin version. A person can also turn the plugin off for one folder in `.claude/settings.local.json` (ADR 0012).
- No company instance exists yet, so no team is affected until the first one adopts.

## Risks

| Risk | What we do |
|---|---|
| A mod that does not load guards nothing, and old builds say nothing | Claude Code 2.1.339 or later, CI that loads the module, and the status line of D-6, set with `$.ui.status` at the session's start and when the folder changes. Its absence is the sign. The engine draws it as `⚠ <plugin>: <text>` (seen in 2.1.355), so the text leaves the name out: `guards on` in F1, and F4's line the same way |
| The reader misses a spelling | "Unreadable" instead of guessing (AE24); the replay corpus; each miss found later becomes a test |
| A hook's ask cannot be silenced by "always allow" | Intended: one authorization covers one action (TO-WRK-6) |
| Auto mode's classifier refused a subagent's parser probe that contained guarded words | Tests run under `node --test` in CI. If a local run is refused, the maintainer runs it; it is never worked around |
| A mod can import files beside it: `lib/*.mjs` from `hooks/register.ts` | Proven first, in F1. If it fails, the reader is bundled into the hooks folder at build time |
