# The files adoption writes

Names use an invented company, Acme. Use the company's names from its declarations.

## `AGENTS.md`

- **The project's own instructions,** as the rescue map leaves them.
- **The team-os block,** from `${CLAUDE_PLUGIN_ROOT}/templates/repo/agents-block.md`, between `<!-- team-os:begin -->` and `<!-- team-os:end -->`, holding only what the project changes.

Keep the whole file short:
- Claude Code aims for under 200 lines per instruction file (`memory`);
- Codex stops reading instruction files after 32 KiB combined (its `project_doc_max_bytes` default, consulted 2026-12-21).

## `CLAUDE.md`

From `${CLAUDE_PLUGIN_ROOT}/templates/repo/claude-md.md`, written to the repository as `CLAUDE.md`:

```markdown
@AGENTS.md

## Claude Code specifics

- <only what applies to Claude Code alone, such as subagent model and effort, or hook notes>
```

- **The import goes on the first line.** When a `CLAUDE.md` exists, Claude Code reads `CLAUDE.md` files and not `AGENTS.md`, so the import is the only way a repository makes it read both (`memory`, consulted 2026-12-21).
- **The imported file is not read twice.**
- **Content of an existing `CLAUDE.md`** moves to `AGENTS.md` if it applies to every agent, or stays below the import if it is Claude-only.

## `.claude/settings.json`

```json
{
  "language": "<the language the company declares, for example spanish>",
  "permissions": {
    "deny": [
      "Read(./.env)",
      "Read(./.env.*)",
      "Read(./**/*.env)",
      "Read(./secrets/**)"
    ]
  },
  "extraKnownMarketplaces": {
    "acme-team-os": {
      "source": { "source": "github", "repo": "acme-org/acme-team-os" },
      "autoUpdate": true
    }
  }
}
```

- Add the credential patterns the company declares (TO-DCL-7) to `deny`. Deny rules apply at once, before the folder is trusted.
- `extraKnownMarketplaces` registers the company marketplace only after each person trusts the folder, and is ignored silently before that (`settings-reference`, consulted 2026-12-21). People still install their bundle themselves.
- If the file exists, merge these keys into it. Never drop the keys it already has: list them in the rescue map, and let the lead decide.
- Never write `.claude/settings.local.json`: it belongs to each person.

## `.gitignore`

Add, if missing:

```
CLAUDE.local.md
.claude/settings.local.json
```

Claude Code does not add `CLAUDE.local.md` to `.gitignore` on its own (`memory`). A tracked `settings.local.json` is treated as supplied by the repository (`permissions`).

## `REVIEW.md`

From `${CLAUDE_PLUGIN_ROOT}/templates/repo/REVIEW.md`. It is read from the default branch, so it applies from the pull request after the adoption (`code-review-customize`).

## `.pre-commit-config.yaml` (basic level)

```yaml
repos:
  - repo: https://github.com/gitleaks/gitleaks
    rev: <a pinned release tag>
    hooks:
      - id: gitleaks
  - repo: https://github.com/pre-commit/pre-commit-hooks
    rev: <a pinned release tag>
    hooks:
      - id: check-merge-conflict
      - id: check-added-large-files
  - repo: https://github.com/Danielrp551/team-os
    rev: <the sha in the instance's core.lock>
    hooks:
      - id: team-os-validator
```

The gitleaks hook scans only what is staged. The team-os validator checks the block, the settings, the exceptions and the debt; the first run downloads Node, about a minute and a half. The history is scanned once, at adoption (below). Each person runs `pre-commit install` after cloning.

## The CI workflow (full level)

One job per check, following the project's verification policy (TO-DCL-5):
- **gitleaks** over the pushed range;
- **the linter and the type checker** over the whole codebase, with their baseline (TO-COD-9);
- **the team-os validator,** through the core's reusable workflow, pinned to the commit in `core.lock`:

  ```yaml
  jobs:
    team-os:
      permissions:
        contents: read
      uses: Danielrp551/team-os/.github/workflows/team-os-validate.yml@<the sha in core.lock>
  ```

  It checks out the repository with its history, so the debt and the rules are compared with the base of each pull request or push.

## `.team-os/adoption.json`

The adoption's own record, which a later run reads:

```json
{
  "core": { "version": "<team-os plugin version>", "sha": "<pinned core commit>" },
  "instance": { "name": "acme-team-os", "version": "<company plugin version>" },
  "level": "basic",
  "adopted": "YYYY-MM-DD",
  "company": {
    "prefix": "<the company prefix>",
    "deny": ["<every deny rule this repository must hold: the core defaults above, and the company's patterns>"],
    "sharedBranches": ["<each name or * pattern of the instance's «Shared branches» declaration>"],
    "production": [{ "pattern": "<Bash(…) pattern>", "matches": "<its example>", "notMatches": "<its counter-example>" }]
  },
  "managed": {
    "REVIEW.md": "<sha256>",
    ".pre-commit-config.yaml": "<sha256>"
  }
}
```

- **`company`** carries the company facts the validator and the hooks need, so they run without the private instance:
  - the prefix, for collisions;
  - the deny rules (TO-SEC-2);
  - the production patterns of the instance's runbook, «Commands that touch production», each with its two examples. The hooks ask before a command that matches one (TO-WRK-6), and the validator checks the examples (REP-09);
  - the shared branches, which the hooks guard against a force push or a deletion (TO-GIT-4). `*` matches any text, as in `release/*`. A repository adopted before these fields existed gets them when adoption runs again; until then the validator warns (REP-10), and no branch or production command is guarded.
- **Each hash** is the sha256 of the file's content with line endings normalized to LF, taken after every file adoption writes.
- **`CLAUDE.md` is not hashed,** because the project may add its own lines below the import. The validator checks its first line instead.
- **The team-os block in `AGENTS.md`** is managed by its markers, not by a hash, because the rest of that file belongs to the project.
- **A later run of adoption** stops if a managed file's hash no longer matches, and asks. Until then, the validator warns about the drift.

## Credentials at adoption

1. **Scan the whole history once:** `gitleaks git --redact --report-path <a path outside the repository>`.
2. **If it finds anything:**
   - tell the owner at once, privately;
   - never write the finding in the pull request, an issue or any shared file.
3. **The owner rotates the credential first** (TO-SEC-3).
4. **Only after the rotation** may a baseline report (`--baseline-path`) mark the old finding as known, so pre-commit and CI stop flagging it.
5. **The pull request says only** "history scanned: clean" or "history scanned: reported to the owner".
