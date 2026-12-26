# Changelog

Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions follow the `version` field of the plugin.

## [Unreleased]

### Changed

**0.0.45 (2026-12-26)**

- `create-instance`'s onboarding ends with one request the person pastes to Claude, which turns on updates, raises `skillListingBudgetFraction` to `0.02` and finds duplicate tools. team-os alone nearly fills the default skill listing at a 200k window ([ADR 0036](docs/decisions/0036-raise-the-skill-listing-budget-in-each-persons-settings-and-let-claude-finish-the-setup.md)).
- `instance-layout.md` shows how to list a skill kept in a repository that is not a plugin, without copying it, and how to count what a tool adds to the listing.
- `keeping-current.md` says that pre-commit is the gate when an organization's Actions do not run.

**0.0.44 (2026-12-25)**

- An activation suite checks that requests written in Spanish reach the right skill ([ADR 0035](docs/decisions/0035-measure-skill-activation-with-a-plugin-eval-suite-that-ships-in-the-plugin.md)). It holds 25 requests in `evals/activation/`, run with `claude plugin eval`, and ships with the plugin, so a company can run it against the core it installed.
- `handle-incident` also triggers when a credential or customer data may have been exposed, even if nothing is down.
- `run-analysis` also triggers when someone asks whether a change in a number is normal, or which of two figures that disagree is right.

**0.0.43 (2026-12-24)**

- People on Codex and OpenCode receive the skills without an export script ([ADR 0034](docs/decisions/0034-reach-codex-and-opencode-through-their-own-loaders-with-a-note-on-the-plugin-root.md)). Codex installs `team-os` and the company plugin from the company marketplace, by name, because it does not follow a bundle's dependencies. OpenCode reads the skills from a clone of the core. `adopt-repo`'s `references/other-agents.md` holds the commands, and the onboarding of `create-instance` points to it.
- Each skill that names `${CLAUDE_PLUGIN_ROOT}` says under its title where that folder is, for agents that receive the variable as it is.
- The validator checks that line in every skill that names the variable, as PLG-09. Company instances get the check too.

**0.0.42 (2026-12-24)**

- Seven rules of the standard name the guard that now enforces them, by editorial amendment: TO-GIT-2, TO-GIT-4, TO-GIT-5, TO-WRK-6 and TO-SEC-1, and the declarations TO-DCL-6 and TO-DCL-7. The queue of MUST rules whose guard is still to build drops from 27 to 23.
- `build-system` measures the appetite in hours of work, counted by sitting in a new §6 of the initiative's `STATUS.md`, and tells the person when a quarter is left. A "session" could not be checked afterwards.

**0.0.41 (2026-12-24)**

- A search through a credential file, such as `grep -n` or `Select-String`, keeps the file, the line number and the name of each line, and hides only the value. Before, everything after the file name was hidden.
- `adopt-repo` explains the guards a person meets after adoption: what each one does, the status line, what to do when one is wrong, and a short note for the team in the adoption pull request (`references/guards.md`).
- `amend-standard` describes what enforces its flow today: the standard guard, which guides the agent once to wait for the person's approval in the chat (ADR 0033), and the validator's amendment checks, AMD-01 to AMD-06.

### Fixed

**0.0.40 (2026-12-24)**

- From the review of the hooks' fourth phase:
  - every line of a credential file loses what follows its first `=` or `:`, whatever the value's shape, so `git diff`, a search's context lines and a key block cut before its end no longer show a value;
  - more ways to show a credential are hidden: globs such as `cat .e*`, `xargs -a`, `find -name … -exec cat`, `openssl -in`, redirections, here-strings, and PowerShell's `-Path:`;
  - a refused command keeps its reason readable, and a Write or Edit that would write a hidden value back into a file is refused;
  - the Grep tool over a folder hides the lines that come from a credential file;
  - edits to the standard through globs, folder commands, `-o` and `--output=` options, inline and heredoc code, and .NET calls are guided; renderers, linters and their runners pass;
  - the standard's header is read in one pass, in the hooks and in the validator, so a very long line cannot stall them.
- Each CI job, in this repository and in the reusable workflow, stops after 15 minutes, so a test that hangs fails instead of holding the job for hours.

### Added

**0.0.39 (2026-12-24)**

- In every folder, a command or a tool that shows a credential file runs, and the mod hides what it returns: each `NAME=value` becomes `NAME=•••• (N characters)`, and a key file is hidden whole. The Read and Grep tools on a credential file are hidden the same way, and so are the lines a search prints from one. Staging a credential file is refused (TO-SEC-1). The company's deny patterns add their own files in its adopted repositories.
- In every folder, the first edit to a file of the standard in a conversation is refused with what to do: explain each change to the person and wait for their approval in the chat. After that, edits to the standard pass, with no dialog (ADR 0033). It covers Edit, Write, NotebookEdit and shell commands that write the file.
- The status line reads `team-os: credentials and standard` outside adopted repositories.

### Fixed

**0.0.38 (2026-12-23)**

- From the review of the hooks' third phase:
  - a command that changes folder no longer makes every command count as possible production: it is read in full, watching only the programs the patterns name;
  - production patterns are matched in one pass, so a pattern with many `*` cannot stall a long command;
  - an assignment built at run time, or exported after it was set, may select production;
  - `npx vercel@latest`, runner options before `exec`, shell options before a script, `source`, and `pwsh -File` are seen through;
  - only the program's name ignores case, as in Claude Code; a trailing ` *` matches the command alone only when it is the only wildcard;
  - many run-time words, a run-time program name and `xargs` ask only when the written words agree with a pattern;
  - INS-06 reads numbered items, items over two lines, and fences.

### Added

**0.0.37 (2026-12-23)**

- A command that matches one of the company's production patterns asks first, naming TO-WRK-6 and the pattern; under D-8, the first time it is refused so the agent explains what it changes and how to roll it back. It reads through wrappers, carried shells, package runners (`npx`, `pnpm dlx`) and a shell running a script.
- Production patterns use Claude Code's `Bash(…)` shape, with an example each must match and one it must not. The runbook template shows the format; the validator checks the runbook (INS-06) and each repository's `company.production` (REP-09, REP-10).

### Fixed

**0.0.36 (2026-12-23)**

- From the review of the hooks' second phase:
  - a shell whose options take a value, as in `bash -euo pipefail -c '…'`, no longer hides its script from the guards;
  - `git add '**'`, `':/*'` and an exclude alone are refused like `git add -A`;
  - `Start-Process` running git asks; a variable beside a shared branch no longer hides its refusal; an ask names every guard that asked;
  - no false refusal after `git rebase -X …` or `git checkout .`, and no false ask on `bash --version`, `bash -n`, `exec bash -l` or `git push --no-tags`;
  - a variable set inside `cmd /c` or `pwsh -c` stays inside it;
  - inputs that made the guards throw, and so refused, are judged.

### Added

**0.0.35 (2026-12-23)**

- The hooks read commands carried by other commands: `bash -c`, a heredoc to a shell, PowerShell's `-Command` and `-EncodedCommand`, `cmd /c`, `eval`, `Invoke-Expression`, and fourteen wrappers such as `env`, `sudo` and `timeout`.
- Skipping git hooks asks (TO-GIT-5): `--no-verify`, `git commit -n`, `core.hooksPath` on the command, `HUSKY=0`, `LEFTHOOK=0`, `SKIP=`.
- Rewriting a branch is refused (TO-GIT-4): a force or a deletion of a shared branch, a force without a lease, `--mirror`, `--prune`, and a forcing push whose branch cannot be known.
- A call a guard would ask about is refused the first time with the reason and what to do; when the agent repeats it, the person is asked.
- `company.sharedBranches` in `.team-os/adoption.json`, which `adopt-repo` copies from the instance; the validator errs on a wrong type (REP-09) and warns when it is missing (REP-10).

### Fixed

**0.0.34 (2026-12-22)**

- The status line reads `team-os: guards on` once. Claude Code draws a plugin's line with the plugin's name in front, so the name had shown twice.
- The types folder and the `tsconfig.json` that Claude Code writes into a plugin loaded with `--plugin-dir` are ignored by git.

**0.0.33 (2026-12-22)**

- From the review of the hooks' first phase:
  - the status line can no longer refuse a command that concerns no guard, when a file cannot be read;
  - arrays, arithmetic `(( ))` and `[[ … ]]` tests are read as Bash reads them, and `find` or `xargs` ask only when they run git;
  - `git stage`, `git add *`, and `git add ./.` from a subfolder are refused like `git add -A`;
  - a command that runs git through a wrapper (`env`, `sudo`, `timeout`), a shell reading a pipe, or an exported `GIT_DIR` asks, until the next phase reads them;
  - a reader failure on a command nested too deeply makes it unreadable instead of failing the guard.
- The mod's tests pass on Linux, and CI runs them on Linux and Windows.

### Changed

**0.0.32 (2026-12-21)**

- The mod decides a command with no guarded word without reading a file, reads each file at most once per call, and works out the status line again only when the folder changes. In a real session its own time fell from about 11 ms to 9 ms a call on a sample where most commands ran git, and to 1 ms for a command without git.

### Added

**0.0.31 (2026-12-21)**

- The team-os mod (`hooks/register.ts`), loaded by Claude Code 2.1.287 or later, and tested on 2.1.354. Before each Bash or PowerShell call it asks the reader, and refuses, asks or lets the call pass. When a guard fails in an adopted repository, the call is refused, with how to turn team-os off for one folder; outside one, the call goes on (ADR 0031). A status line under the prompt reads `team-os: guards on` in an adopted repository.
- CI checks that the mod loads, that its guard has its failure handler, that it calls nothing outside the session, and that its tests ran and passed.

**0.0.30 (2026-12-21)**

- The reader the hooks use, pure and shared with the validator (`lib/shell.mjs`, `lib/git-args.mjs`, `lib/where.mjs`, `lib/guards.mjs`). It reads Bash and PowerShell commands into simple commands and their arguments: quotes, separators, comments, redirections, heredocs and here-strings, `$( … )`, backticks and process substitutions, PowerShell's blocks, function definitions, and variables assigned earlier in the same command. It knows which repository each command acts on, and whether that repository adopted team-os.
- The staging guard (TO-GIT-2): in an adopted repository, `git add -A`, `git add .` and its spellings, `git add -u` with no path, and `git commit -a` are refused. A command that cannot be read and holds `git` asks (D-2 of the hooks initiative). The mod that runs it in a session comes in the same phase.

### Fixed

**0.0.29 (2026-12-21)**

- The validator's REP-07 now gives the same verdict on every machine (TO-TST-10). It asks git with only the repository's own `.gitignore` files: a clone's `.git/info/exclude`, a person's git template and case-insensitive matching no longer count, besides the global excludes already left out. Git is pointed at an empty git directory, made without a template and removed at the end of the run. Three seeded tests cover it, each seen to fail without its part of the fix.

### Added

**0.0.28 (2026-12-21)**

- TO-TST-10, a new rule in `warn`: a test or guard gives the same verdict on every machine, and does not let the personal configuration of whoever runs it decide. It is the lesson of the validator initiative, added through `amend-standard`; the maintainer confirmed its text: «okey confurmo,procede». The core now holds 88 rules.

### Changed

**0.0.27 (2026-12-21)**

- Eleven rules now name their guard instead of "to build": TO-DCL-1 to TO-DCL-10 and TO-SEC-2 are enforced by the validator, through editorial amendments made with `amend-standard`, each with its History entry. TO-DCL-8 is guarded in part. The queue of MUST rules waiting for a guard drops from 38 to 27.

### Added

**0.0.26 (2026-12-21)**

- The validator's fifth phase, an adopted repository, detected by the team-os block in `AGENTS.md`:
  - the block's lines, by the rule each one declares; `CLAUDE.md`'s import; `language` and the deny rules in `.claude/settings.json`; `REVIEW.md`; the personal files that `.gitignore` must ignore, asked to git without the person's own excludes; drift of managed files; `adoption.json`;
  - exception markers, against the project's own rules or, for core and company rules, on their own (ADR 0029);
  - debt files that grow, expire, or disagree with their count;
  - the project standard the block declares, with the standard and amendment checks.
- How a company repository runs it: a root `package.json` and `.pre-commit-hooks.yaml` for pre-commit, and a reusable workflow, both pinned to the commit in `core.lock`. This repository's CI calls the workflow too.
- `adoption.json` gains `company.prefix` and `company.deny`, and no longer hashes `CLAUDE.md`.

**0.0.25 (2026-12-21)**

- The validator's fourth phase, a company instance, detected by `core.lock` or by a marketplace that pins the core:
  - every declaration the core requires has its section, with the template's fields filled and no `{{placeholder}}` left;
  - `core.lock` agrees with the marketplace's pinned core, with a full 40-character `sha`;
  - no plugin depends on the core with a version range;
  - the declared incident runbook exists and is filled.
- A declarations file is no longer read as an area of rules, so a new instance does not fail the standard's checks.
- Findings can take the state of the rule they name, so each declaration warns or blocks on its own.
- The instance template says the runbook path is from the instance root.

**0.0.24 (2026-12-21)**

- The validator's third phase, amendments (ADR 0027). Against a base, each standard folder is compared rule by rule:
  - a changed rule needs a new dated History entry, and History only grows, except through an approved `Redacted` entry;
  - a rule or a tombstone never disappears, and a retired id never comes back;
  - `Amended`, `Promoted`, `Re-frozen` and `Redacted` entries, and new tombstones, name who approved;
  - a new rule has an `Added` entry;
  - a promotion, a demotion, a MUST that becomes a SHOULD and a debt that grows need their own entry.
- A tombstone's `Retired` line now names who approved, in `rule-format.md` and in `amend-standard`'s classes.

**0.0.23 (2026-12-21)**

- The validator's second phase, the plugin:
  - every change under a plugin needs a higher semantic version (PLG-01), compared with what was pushed in pre-commit, and with the base of the event in CI;
  - each skill's frontmatter: its name, its allowed fields, the 1,024 and 1,536 character limits, and a body under 500 lines;
  - `--base <ref>`, always from the merge base.
- A frontmatter reader in `lib/`, for the YAML subset skills use. It rejects, with the line, what it does not read.

**0.0.22 (2026-12-21)**

- The validator, first phase: `scripts/validate.mjs`, with no npm dependencies (ADR 0028).
  - It checks the standard's format at any level: headers, fields, ids, capitals, enforcers, `block` rules, tombstones, variants and prefixes. It also checks links and anchors.
  - It writes and checks `index.json`, and lists the queue of guards to build.
  - Each check has a stable id. A finding on a rule takes that rule's state, and a finding on a team-os format is always an error.
  - Exit codes 0, 1 and 2, JSON output, and GitHub annotations.
- The reader in `lib/`, pure functions that the hooks will share.
- `standard/index.json`, generated.
- `rule-format.md` now writes `guard: <name>` and `hook: <name>`, as every rule already did, and says which checks exist.

**0.0.21 (2026-12-21)**

- The eighth methodology, `amend-standard`: one flow for every change to a rule, at any level.
  - The change is classified first, in eleven classes, and the class decides the evidence, the approver and the record.
  - The approval is recorded verbatim.
  - Each level delivers its own way, and proposals go upward.
- References for the classes, the records, and delivery.
- ADR 0027. With it, the eight methodologies of v1 are written.

**0.0.20 (2026-12-21)**

- The seventh methodology, `adopt-repo`, which brings a repository under team-os:
  - rescue before writing, with a rescue map;
  - two levels, basic and full;
  - a fleet mode for a whole set of repositories, one pull request each;
  - a credential scan of the history at adoption;
  - `.team-os/adoption.json` for repeatable runs.
- References for the files it writes, the rescue map, fleet mode, and other agents.
- A `CLAUDE.md` template, `templates/repo/claude-md.md`, named so this repository does not load it.
- ADR 0026, and the research on how Claude Code, Codex and OpenCode read instructions and skills.

### Changed

**0.0.19 (2026-12-21)**

- The repository is public. The plugin README gives the two install commands, checked against the public repository.

### Added

**0.0.18 (2026-12-21)**

- The sixth methodology, `create-instance`, which builds a company's private instance:
  - an inventory before any question;
  - declarations approved one at a time;
  - the toolbox in bundles by role, plus one bundle with everything;
  - a marketplace that pins the public core by `sha`, with a dependency without a version range;
  - an isolated install test and a pilot before the rollout;
  - `core.lock`, and a CI check for core updates.
- References for the layout and manifests, the inventory, onboarding one person, and keeping the instance current.
- ADR 0024, which also settles that the core is public from the start, and the research behind it.

**0.0.17 (2026-12-21)**

- Area DCL of the core standard: ten declarations each company and project makes, grouped by subject:
  - the standard;
  - languages;
  - git;
  - where work lives;
  - the verification policy;
  - production;
  - what feeds the guards;
  - the toolbox;
  - LLM providers;
  - review.
- The company declarations template (`templates/instance/declarations.md`) and the repository's team-os block for `AGENTS.md` (`templates/repo/agents-block.md`).
- ADR 0023. With DCL, the core base standard is complete: nine areas, 87 rules.

**0.0.16 (2026-12-21)**

- Area LLM of the core standard, with eight rules, all in `warn`:
  - a behavior change is done when the published version is read back;
  - identity comes from the code, never from the model;
  - third-party content only as tool results;
  - evaluate before publishing, on the real path;
  - the final check through the real entry point, looking at the effect;
  - cost limits with an early warning and a degraded mode;
  - prompts fix no market or brand;
  - the model is pinned, and its retirement is watched.

**0.0.15 (2026-12-21)**

- Area OPS of the core standard, with nine rules, all in `warn`:
  - build once and promote the same artifact;
  - release without traffic, and roll back by moving traffic;
  - verify what serves after a deploy;
  - mass actions count and confirm;
  - read the infrastructure plan;
  - interface changes in order;
  - every alert has a reader;
  - nothing temporary left behind;
  - logs with reasons and stable event names.

**0.0.14 (2026-12-21)**

- Area SEC of the core standard, with ten rules, all in `warn`:
  - no credentials in repositories, agent configuration or conversations;
  - deny rules for credential files;
  - rotate exposed credentials first;
  - no personal data in logs, events or documents;
  - authorization on the server;
  - internal endpoints always authenticated;
  - no interpolation of outside data into queries or commands;
  - outside content is data;
  - one minimal credential per automation;
  - pinned dependencies.
- SEC cites public sources only. A company's own security findings stay in its private instance.

### Changed

- TST-3 cites a different example as evidence.

**0.0.13 (2026-12-21)**

- Area TST of the core standard, with nine rules, all in `warn`:
  - a fix enters with its reproducing test;
  - tests and guards are seen to fail first, with a mutation;
  - guards scan, and fail when the scan is empty;
  - database behavior is tested against a real database;
  - characterize before refactoring;
  - every acceptance criterion has a test or evidence;
  - deterministic tests, with flaky ones quarantined;
  - exit statuses are never masked;
  - unit tests for new pure logic.
- The rule format now points to TST-2 and TST-3 for what a guard must do.

**0.0.12 (2026-12-21)**

- Area ARC of the core standard, with fourteen rules, all in `warn`:
  - additive migrations;
  - invariants in the database;
  - no transaction across a network call;
  - outbox for providers;
  - idempotent retries;
  - one writer per table;
  - versioned contracts;
  - identity in one place, with untransformed keys;
  - instants in UTC with a zone-aware type;
  - money as a decimal with its currency;
  - heavy data work in bounded batches;
  - declared layers;
  - retryable errors only when a retry helps;
  - future local events keep their zone.
- Research on the sources behind them, including how teams store time.

**0.0.11 (2026-12-21)**

- Area COD of the core standard, with nine rules, all in `warn`:
  - code in English;
  - names describe the concept;
  - no market data in the code;
  - one door for configuration;
  - no silent errors;
  - one utility per concept;
  - escape hatches with a reason;
  - size limits with a ratchet;
  - lint and types as a whole-codebase gate.

**0.0.10 (2026-12-21)**

- Area GIT of the core standard, with nine rules, all in `warn`:
  - check the identity;
  - stage by path;
  - fresh remote and fast-forward promotion;
  - no force-push on shared branches;
  - never skip hooks;
  - one purpose per change;
  - short-lived branches;
  - what and why in commit messages;
  - read CI after a push.

**0.0.9 (2026-12-21)**

- The first area of the core standard, WRK (how a session works), with nine rules, all in `warn`:
  - its own worktree;
  - read the standard and the status first;
  - coordinate sessions;
  - verify the real state, with figures backed by their query;
  - evidence before "done";
  - production only with authorization;
  - behavior decisions one at a time;
  - safe delegation;
  - one place for status.

**0.0.8 (2026-12-21)**

- The rule format of the standard (`standard/rule-format.md`):
  - one block per rule, and ids that are never reused;
  - MUST or SHOULD, and warn or block, with explicit promotion;
  - typed enforcers, a two-sided debt ratchet, exceptions marked in the code, variants between levels, amendments by class, and a generated index.
- The standard's overview (`standard/README.md`): three levels, six principles, nine areas.
- A template for company and project standard areas.
- ADR 0021, and the prior-art research on standard formats.

**0.0.7 (2026-12-21)**

- The fifth methodology, `handle-incident`.
  - A person leads and authorizes each production action. The agent investigates read-only, keeps the timeline, proposes containment with exact commands and undo, and drafts the updates and the postmortem.
  - Three severities and ten steps, including repairing the damage.
  - Its references cover containment levers, communication and repair.
- Templates: the live incident record, the postmortem adapted from empresa-os with its origin noted, and the incident runbook of an instance.
- ADR 0020, and the prior-art research for incident response.

**0.0.6 (2026-12-21)**

- An access ladder in the working method: search, read raw, fetch, browser, ask the person. It comes with rules for researching through Claude in Chrome, and every research finding now records how it was read.
- ADR 0019.

**0.0.5 (2026-12-21)**

- The fourth methodology, `run-analysis`. It covers three kinds of question (why, results, and baseline with forecast) and three sizes (a quick answer, an analysis, a study). It frames the decision, writes a day-one answer and a driver tree, checks the data, tests rival explanations, synthesizes a pyramid with confidence, and communicates answer first. Its references cover framing and the tree, data checks, the pyramid and communication, and model and pilot results.
- Templates for the analysis document and the study folder.
- An analysis lens for `review-code` in mode D, and for the `reviewer` subagent.
- ADR 0018, and the prior-art research for analysis.

**0.0.4 (2026-12-21)**

- The third methodology, `review-code`, with four modes: your own pull request, someone else's, answering received comments, and a spec or a plan. It uses the built-in `/code-review` for correctness, adds conformance and risk lenses, validates every finding, and has three risk levels. Its references cover finding rules, the report, receiving comments, and reviewing specs and plans.
- Two read-only subagents, `reviewer` and `validator`.
- A `REVIEW.md` template for adopting repositories.
- ADR 0017, and the prior-art research for code review.
- `resolve-issue` and `build-system` now hand their reviews to `review-code`.

**0.0.3 (2026-12-21)**

- The second methodology, `build-system`. It is spec-driven and test-driven together, with three sizes, an initiative folder, a living spec, vertical phases, and four human checkpoints. Its references cover decisions, spec writing, phases, and the small-feature record.
- Templates for the initiative folder in `templates/documents/initiative/`.
- ADR 0016, and the prior-art research for spec-driven development.
- `resolve-issue` now names `build-system` where it hands work over.

**0.0.2 (2026-12-21)**

- The first methodology, `resolve-issue`. It has eleven steps: analyze, review, research with judgment, propose, fix test-first, verify with evidence, independent review, then deliver and learn. Its references cover the causal chain, the evidence ladder, the pull request record and the data request.
- The shared working method in `standard/working-method.md`.
- ADR 0015, and the prior-art research for issue resolution.

**0.0.1 (2026-12-20)**

- The repository skeleton:
  - `README.md`, `AGENTS.md`, `CLAUDE.md`, `STATUS.md` and the MIT license;
  - the public marketplace and the empty `team-os` plugin;
  - pre-commit with gitleaks, and CI.
- Decision records 0001 to 0014, covering:
  - the working method, the methodologies and the development approach;
  - where always-on rules live, other coding agents, and protecting a standard;
  - the scope, the boundaries with neighboring tools, the language and the name;
  - the structure, distribution, ownership and approval.
- Research from 2026-12-20: how teams standardize engineering work with agents, what Claude Code offers to distribute it, and which language agent-facing content should use.
