# 0026. Adopt repositories by rescuing first, at two levels, and in fleets

- **Status:** accepted
- **Date:** 2026-12-21
- **Decider:** Daniel Rivas Pareja

## Context

A repository follows team-os once it carries:
- the team-os block in its `AGENTS.md` ([ADR 0023](0023-declare-choices-in-the-instance-and-in-each-repositorys-team-os-block.md));
- a `CLAUDE.md` that imports it ([ADR 0005](0005-make-agents-md-the-single-instruction-file.md));
- agent settings, `REVIEW.md`, pre-commit and CI.

**In the first adopting company** (inventory, 2026-12-21):
- most agent instructions live in workspace folders above the repositories, outside git, and two of those files diverge;
- about half of the repositories have no instruction file;
- some people keep skills in `.agents/skills/`.

**What the research found** ([research](../research/2026-12-21-repository-adoption-prior-art.md)):
- **Claude Code:**
  - it reads `AGENTS.md` only when no `CLAUDE.md` exists, and `@AGENTS.md` in `CLAUDE.md` is the only way a repository makes it read both;
  - deny rules apply before the folder is trusted, while marketplace registration waits for trust;
  - plugin hooks run wherever the plugin is enabled.
- **Codex** reads `AGENTS.md` up to 32 KiB combined, and reads skills from `.agents/skills`. Its skill parser reads only `name` and `description`.
- **OpenCode** reads `AGENTS.md` before `CLAUDE.md`, does not expand imports, and reads skills from `.claude/skills` and `.agents/skills`.
- **Spec Kit** manages a block between markers, wants a clean tree, and stops an update over hand-edited files.

The maintainer asked that adoption be bold: whole sets of repositories should be brought to the company's basics, not one at a time.

## Decision

1. **The methodology is the skill `adopt-repo`.**
2. **Rescue before writing.** Every instruction the repository already holds, and at full level every instruction in the workspace folders above it, gets a destination in a rescue map that the lead approves:
   - a core rule;
   - a company amendment;
   - the project standard;
   - the team-os block;
   - a person's own notes;
   - removal.

   Nothing is overwritten or dropped without approval.
3. **Two levels:**
   - **basic:** the block, `CLAUDE.md` importing `AGENTS.md`, settings with language, credential deny rules and the company marketplace, `.gitignore` entries, `REVIEW.md`, and pre-commit with gitleaks;
   - **full:** basic, plus CI with lint and type checks, measured debt, the project standard, and the workspace rescue.
4. **Fleet mode** brings a whole set of repositories to the basic level in one pass:
   - one plan approval for the set;
   - one branch and one pull request per repository;
   - one summary to review.
5. **Every adoption scans the history for credentials once.** A finding goes to the owner privately, is rotated first, and only then may enter a baseline.
6. **Adoption is repeatable.** It manages the block by its markers and its other files by hash, in `.team-os/adoption.json`, and stops over hand-edited managed files.
7. **Debt is measured at adoption and frozen at promotion,** as [ADR 0021](0021-write-each-rule-as-a-block-with-strength-state-and-a-ratchet.md) says.
8. **Other agents.**
   - The block reaches Codex and OpenCode through `AGENTS.md`.
   - Skills reach them through a core script, still to build, that each person runs once to export the skills into `~/.agents/skills`, resolving `${CLAUDE_PLUGIN_ROOT}`.
   - Skills are never copied into each repository.
9. **Hooks act only where the team-os block marker is present,** except the credential hook.

## Alternatives considered

### Adopt one repository at a time, only when someone works on it
Why not: the maintainer wants whole sets brought to the basics. Waiting leaves most repositories outside the standard.

### Overwrite the instruction files with a generated version
Why not: they hold knowledge that exists nowhere else, often outside git.

### A symlink from `CLAUDE.md` to `AGENTS.md`
Why not: it fails on Windows, or arrives as plain text.

### Copy the core's skills into each repository's `.agents/skills`
Why not: every copy drifts with each core release.

## Consequences

- **Good:**
  - Every repository can reach the basics in one pass.
  - Knowledge that lived outside git is rescued into versioned levels.
  - People on other agents receive the block and the skills.
- **Bad:**
  - The rescue map takes the lead's time per repository.
  - The export script and the adoption marker check in hooks are still to build.
- **Ties us to:** the block markers, `.team-os/adoption.json`, and the export location `~/.agents/skills/team-os-<name>`.

## How we will know it was wrong

Leads stop approving rescue maps because they are too long, adopted repositories drift back, or people on Codex do not get the skills.
