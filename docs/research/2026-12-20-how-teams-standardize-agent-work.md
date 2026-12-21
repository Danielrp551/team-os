# How teams standardize engineering work with coding agents, and what Claude Code offers to distribute it

**Date:** 2026-12-20.

**Method:**
- Four research subagents read the sources with web search and fetch. Fetching summarizes each page with a small model, so a figure may come from that summary.
- To reduce that risk, the Claude Code claims that weigh most on the design were checked against the documentation's own markdown, marked ✔.
- Stars, license and activity of five repositories were checked against the public GitHub API.

**Legend:** [F] fact with source · [I] interpretation. Claude Code documentation pages carry no publication date, so they are cited as "consulted 2026-12-20".

---

## 1. What Claude Code offers to distribute work to a team

Page prefix: `https://code.claude.com/docs/en/`.

### Plugins

- [F] `plugin.json` is optional, and only `name` is required. A plugin's components live in `skills/`, `agents/`, `hooks/hooks.json`, `.mcp.json`, `.lsp.json`, `output-styles/`, `commands/` (legacy format), `bin/` and others. *(plugins/manifest-reference, plugins/components)*
- ✔ A plugin **cannot** ship an always-loaded `CLAUDE.md`: "Claude Code doesn't load a `CLAUDE.md` at the plugin root". Instructions go into skills. *(plugins/components)*
- ✔ A `SessionStart` hook can add context that Claude sees at the start of every session: plain stdout or `additionalContext`, capped at 10,000 characters. *(hooks)*
- [F] `version` is free text:
  - when it is set, people stay on that version until it changes;
  - when it is omitted, the version follows the commit SHA.

  *(plugins/manifest-reference, plugins/loading)*
- ✔ Plugins can declare dependencies, and the documentation suggests role-based bundles for teams. A dependency on another marketplace needs `allowCrossMarketplaceDependenciesOn` in the root marketplace. *(plugins/dependencies)*
- ✔ A marketplace plugin is copied to a cache, and files outside the plugin directory are not copied. *(plugins/loading)*
- ✔ Inside a plugin skill, `${CLAUDE_PLUGIN_ROOT}` points to the installed plugin. *(skills)*
- [F] A plugin name cannot start with `claude-` or `anthropic-`. *(plugins/manifest-reference)*

### Marketplaces

- ✔ Plugin source types:
  - a relative path;
  - `github` (`repo`, `ref`, `sha`);
  - `url`;
  - `git-subdir` (`url`, `path`, `ref`, `sha`), which the documentation describes as "a subdirectory of some other repository", fetched with a sparse checkout;
  - `npm`, `archive` and `command`.

  *(plugins/marketplace-reference)*
- ✔ **Private repositories.**
  - Claude Code uses the git credential the user already stores, and never prompts.
  - `GITHUB_TOKEN` alone does not authenticate. It works only through a helper, such as the `gh` CLI's (`gh auth setup-git`).
  - If the helper would need to prompt, the background update fails and the old copy stays.

  *(plugins/host-marketplace)*
- ✔ **Auto-update:**
  - on by default for Anthropic's official marketplaces and for marketplaces added from claude.ai;
  - off for most others;
  - turned on with `autoUpdate` on the `extraKnownMarketplaces` entry in a settings file, or with the toggle in `/plugin`;
  - it runs up to ten minutes after the first message of a session.

  *(plugins/loading)*

### Distribution without a Team or Enterprise plan

- ✔ **A project's `.claude/settings.json`:**
  - `extraKnownMarketplaces` registers the marketplace only after the person accepts the folder's trust dialog;
  - `enabledPlugins` does not install anything: each person runs `claude plugin install <plugin>@<marketplace>`.

  *(plugins/org)*
- ✔ Project scope has to be installed "in each of your clones"; `--scope user` covers every project on the machine. *(plugins/loading, plugins/install)*
- [F] Changelog 2.1.349 (2026-12-16): a plugin listed in `enabledPlugins` but not installed no longer loads. *(changelog)*
- ✔ Server-managed settings require Claude for Teams or Enterprise. *(server-managed-settings)*
- [F] **File-based managed settings** (`managed-settings.json` and `managed-settings.d/`), or MDM:
  - Windows: `C:\Program Files\ClaudeCode\`
  - macOS: `/Library/Application Support/ClaudeCode/`
  - Linux: `/etc/claude-code/`

  No plan requirement was found, but this was a partial read. A file has to be placed on every machine. *(managed-settings)*
- [F] **Managed-only keys:** `strictKnownMarketplaces`, `blockedMarketplaces`, `allowManagedHooksOnly`, `strictPluginOnlyCustomization`, and a managed `enabledPlugins` that forces or blocks a plugin. *(plugins/org, hooks)*

### Instructions

- [F] **`CLAUDE.md` hierarchy:** managed policy → `~/.claude/CLAUDE.md` → `./CLAUDE.md` or `./.claude/CLAUDE.md` → `CLAUDE.local.md`. The files are concatenated.
  - `@path` imports go up to four hops.
  - Keep each file under 200 lines.
  - `.claude/rules/` files with `paths:` load only for matching files.

  *(memory)*
- ✔ **`AGENTS.md`** is read natively from v2.1.277, but only when there is no `CLAUDE.md`, `.claude/CLAUDE.md` or `CLAUDE.local.md` in the working directory or above it. To share one file with other agents, use a `CLAUDE.md` that imports `@AGENTS.md`, or the "Project instructions" setting. *(memory)*

### Skills

- [F] **Frontmatter fields:** `name`, `description`, `when_to_use`, `argument-hint`, `arguments`, `disable-model-invocation`, `user-invocable`, `allowed-tools`, `disallowed-tools`, `model`, `effort`, `context: fork`, `agent`, `background`, `hooks`, `paths`, `shell`, `metadata`, `license` and `compatibility`. *(skills)*
- [F] **Where skills live, and precedence:**
  - Skills live at enterprise (managed), personal, project, plugin (`/plugin:skill`) and claude.ai level.
  - Precedence runs enterprise > personal > project.
  - Commands were merged into skills.

  *(skills)*
- ✔ **The skill listing:**
  - `description` plus `when_to_use` are truncated at 1,536 characters per skill;
  - the whole listing has a character budget of 1% of the context window;
  - when it overflows, descriptions are dropped, starting with the least-used skills.

  *(skills)*
- [F] **The open Agent Skills standard.** Outside Claude Code, only `name`, `description`, `license`, `compatibility`, `metadata` and `allowed-tools` are accepted. *(skills; agentskills.io/specification)*

### Hooks and subagents

- [F] **Hooks:**
  - about 35 events;
  - handler types `command`, `http`, `mcp_tool`, `prompt` and `agent` (experimental);
  - hooks from every source add up, so a hook present both in `.claude/` and in a plugin runs twice;
  - blocking works with exit code 2, or with `permissionDecision: "deny"`.

  *(hooks, plugins/create)*
- [F] **Plugin subagents:**
  - they live in `agents/*.md` and are named `<plugin>:<name>`;
  - they can set `model` and `effort`;
  - `permissionMode`, `hooks` and `mcpServers` are ignored in plugins.

  *(plugins/components, sub-agents)*

### Team visibility

- [F] Usage dashboards and managed Code Review require Team or Enterprise.
- [F] `claude-code-action` for GitHub Actions accepts `ANTHROPIC_API_KEY` or `CLAUDE_CODE_OAUTH_TOKEN` (Pro and Max included), and can install plugins.

*(analytics, code-review, github-actions)*

---

## 2. Anthropic

- **"How Anthropic teams use Claude Code"** (2025-07-24), https://claude.com/blog/how-anthropic-teams-use-claude-code
  - [F] `CLAUDE.md` files help new people get up to speed.
  - [F] The security team writes pseudocode first, guides Claude with TDD, and turns its documentation into markdown runbooks.
- **Best practices**, current documentation, https://code.claude.com/docs/en/best-practices
  - [F] It separates non-deterministic instructions (`CLAUDE.md`, skills) from deterministic ones (hooks, deny rules, managed settings, CI). If a line in `CLAUDE.md` needs repeated emphasis, it belongs in a hook.
  - [F] Keep `CLAUDE.md` under 200 lines, with only what Claude cannot infer.
  - [F] "Put team procedures in skills". Skills with side effects get `disable-model-invocation`.
  - [F] Give Claude a pass/fail check, reinforced with a `Stop` hook, and use a read-only reviewer subagent.
  - [F] A `SPEC.md` comes out of an interview. Worktrees allow parallel work.
  - [F] Five questions to ask before leaving a run unattended.
- **"Equipping agents for the real world with Agent Skills"** (2025-10-16)
  - [F] A skill is like an onboarding guide.
  - [F] It uses progressive disclosure.
  - [F] Evaluate the agent first, then build skills to close the gaps.
  - [F] The standard was donated to the Agentic AI Foundation on 2026-10-22. It claims more than 70 adopting platforms, a self-reported figure.
- **"How AI is transforming work at Anthropic"** (2025-12-02)
  - [F] 132 engineers were surveyed. Reported Claude use rose from 28% to 59% of their work.
  - [F] Most delegate fully only 0 to 20% of their work, and what they delegate is what is easy to verify.
  - [F] They are concerned about skill atrophy and less mentoring of juniors. The page states its own biases.
- **The official plugin marketplace** (`anthropics/claude-plugins-official`, Apache-2.0)
  - [F] `feature-dev` enforces seven phases with human checkpoints.
  - [F] `code-review` runs four agents, filters at confidence 80 and uses the repository's `CLAUDE.md` as its criteria.
  - [F] `security-guidance` warns by pattern on edits and reviews the diff.
- **"Scaling agentic coding across your organization"** (PDF, undated; file modified 2025-09-10)
  - [F] A pilot of 20 to 50 developers.
  - [F] `CLAUDE.md` in git, reviewed like any documentation.
  - [F] TDD.
  - [F] Security policy in `CLAUDE.md`, `/security-review`, and a library of approved patterns.
- **"How Anthropic secures its AI-native SDLC"** (2026-07-21)
  - [F] Claude writes about 80% of the merged code (self-reported).
  - [F] Security guidance lives in `CLAUDE.md` and in organization-wide skills.
  - [F] Several narrow reviewers. Code is tiered by risk, with human approval for high risk.
  - [F] New reviewers start in shadow mode.
  - [F] An incident agent triages and proposes fixes, with no permission to deploy.
  - [F] "Put the limit on actions and access, not on instructions."
- **"The AI-native SDLC playbook"** (2026-08-21)
  - [F] Skills are advisory; hooks are the deterministic layer.
  - [F] Rules without exceptions go into managed configuration.
  - [F] One source of truth, with git history as the audit trail.

---

## 3. Other AI-first companies

### Policy memos

- **Shopify**
  - [F] The CEO's memo of 2025-04-07 (CNBC): AI use is a baseline expectation and part of performance reviews.
  - [F] Its engineering head summarizes the policy as "standardize infrastructure, not tools" (Bessemer, 2026-04-02). There is a central LLM proxy and senior human review, and the quality metric is the revert rate.
- **Coinbase.** [F] It mandated AI tools for every engineer, with firings (Fortune, 2025-08-25, from the CEO's own account).
- **Duolingo.** [F] It reportedly dropped AI use as a review factor after employee complaints (Entrepreneur, 2026-04-14, a single outlet).

### How they use agents in engineering

- **Stripe, Minions** (2026-02-09 and 2026-02-19)
  - [F] Directory-scoped rule files, synced for Claude Code.
  - [F] A central MCP server that gives each agent a small subset of tools.
  - [F] Flows that mix deterministic and agent steps.
  - [F] At most two CI rounds, then a human takes over. A human reviews every PR.
- **Spotify, Honk** (2025-11-06 and 2025-12-09). [F] Deterministic verifiers run on Claude Code's `Stop` hook. An LLM judge compares the diff with the original request and vetoes about a quarter of the sessions.
- **Ramp, Inspect** (undated)
  - [F] Skills "codify how Ramp ships software".
  - [F] The author cannot approve their own PR.
  - [F] The key metric is the number of sessions that end in a merged PR.
- **Cloudflare** (2026-04-20 and 2026-08-04). This is the case closest to team-os.
  - [F] A short `AGENTS.md` per repository, generated for about 3,900 repositories and reviewed by each owner.
  - [F] AI code review with up to seven specialist agents.
  - [F] Its engineering standard is a set of RFC-style documents with MUST and SHOULD: an owner per domain, changes by merge request, stable ids, and rules that flag first and block once promoted.
  - [F] About 230,000 violations flagged and about 16,000 merges blocked in four months.
  - https://blog.cloudflare.com/engineering-standards-enforcement/
- **OpenAI, "Harness engineering"** (2026-02-11)
  - [F] An `AGENTS.md` of about 100 lines that serves as a map to `docs/`.
  - [F] Linters that validate documentation and architecture, with error messages that say how to fix the problem.
  - [F] A "gardener" agent that opens PRs against stale documentation.
  - [F] `AGENTS.md` was donated to the Agentic AI Foundation on 2025-12-09.
- **GitHub**
  - [F] Copilot reads `AGENTS.md` and `CLAUDE.md`.
  - [F] Lessons from 2,500 repositories (2025-11-19): commands first, examples, explicit boundaries, across six areas.
- **Vercel** (2026-01-27)
  - [F] In its evaluations, a documentation index in `AGENTS.md` scored 100%. Skills scored 53% by default and 79% with explicit instructions, and were not invoked in 56% of the cases.
  - [F] Vercel calls the result a working hypothesis.

### Frameworks and studies

- **Thoughtworks Technology Radar**
  - [F] "Curated shared instructions for software teams" is in Adopt (2026-04-15).
  - [F] `AGENTS.md` is in Trial, and spec-driven development in Assess.
  - [F] Complacency with AI-generated code is in Hold.
- **DORA 2025.** [F] Seven capabilities amplify the effect of AI: a clear AI stance, healthy data, AI-accessible internal data, strong version control, small batches, user focus, and quality internal platforms.

### Patterns that recur

[I] These are an interpretation of the facts above:
1. Standards are enforced by machines, not by memos.
2. Instruction files stay short, and the standard lives elsewhere.
3. A human remains the merge gate.
4. Standards have owners and a lifecycle.
5. Documentation is watched for staleness.
6. Outcomes are measured, not volume.

---

## 4. Prior art: open tools

| Project | License | Normative standards | Methodologies | Enforcer | Core and customization | Distribution | Agents |
|---|---|---|---|---|---|---|---|
| Agent OS | MIT | Yes, discovered from code | Little | No | Profiles with inheritance, by copy | Bash script | Several |
| obra/superpowers | MIT | No | Yes (14) | Hooks, no rules | Not documented | Marketplace | Many |
| Compound Engineering | MIT | "Packs", experimental | Yes (39) | The LLM cites the rule in review | `uses:` with a git ref | Marketplace | 14 |
| Spec Kit | MIT | A constitution with a version | Specs | Templates | Stackable presets, bundles | CLI | 41 |
| BMAD | MIT plus a trademark notice | No | Yes (agile) | No | `_bmad/custom/` | npx, marketplace | Several |
| OpenSpec | MIT | Behavior specs | Yes | No | Profiles, schemas | npm | 30+ |
| Anthropic's official plugins | Apache-2.0 | No (it reads `CLAUDE.md`) | Yes | `security-guidance` | No | Marketplace | Claude Code |
| ai-literacy-superpowers | Unclear | Yes (`HARNESS.md`) | Yes | Yes (CI and hooks) | Per project | Marketplace | Claude, Copilot |

Verified with the GitHub API on 2026-12-20:
- obra/superpowers: 341,313 stars, MIT, last push 2026-12-18.
- github/spec-kit: 156,389 stars, MIT.
- EveryInc/compound-engineering-plugin: 26,529 stars, MIT.
- buildermethods/agent-os: 5,706 stars, MIT, last push 2026-10-07.
- Habitat-Thinking/ai-literacy-superpowers: 126 stars, license reported as NOASSERTION.

[I] **Gaps.** None of the projects reviewed combines these four things:
1. normative rules with an enforcer and a debt that may only shrink;
2. a private company instance that consumes a public core pinned to a version;
3. governance of changes to the standard;
4. documentation for Spanish-speaking teams.

The projects with methodologies (superpowers, Compound Engineering, HumanLayer's research-plan-implement) ship no engineering standard. The ones with standards (Agent OS, Kiro) discover them from code or leave them empty. This is an apparent absence: not every repository's code was read.

---

## 5. Not verified

- Whether Claude Code offers to install the plugin when a folder is trusted. The documentation describes only marketplace registration and a manual install.
- Whether a plugin can ship default settings or rules.
- The Claude Code changelog between June and November 2026. The page is very large.
- Whether `autoUpdate` declared in a project's `.claude/settings.json` is honored.
- The official client list of agentskills.io, and the skill folders read by Codex, Copilot and Cursor.
- All "% of code written by AI" figures (Anthropic, Google, Coinbase, Ramp). They are self-reported and defined differently.
- The license of ai-literacy-superpowers, and how Compound Engineering resolves its packs internally.
