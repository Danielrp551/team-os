# Working on team-os

This repository is the generic core of team-os. [`README.md`](README.md) says what it is. [`STATUS.md`](STATUS.md) says where things stand.

## Rules of this repository

1. **It is public.** No real data goes in:
   - no names of real companies, employers, clients or people (the author's name appears only in `LICENSE` and `README.md`);
   - no internal repository names, accounts, IDs or business numbers.

   Examples are invented. This is a decision, not an oversight.
2. **English for everything:** docs, standard, skills, code, decision records and commit messages ([ADR 0009](docs/decisions/0009-write-agent-facing-content-in-english.md)).
3. **Every decision gets an ADR** in [`docs/decisions/`](docs/decisions/), with the alternatives that were discarded and why.
   - Use the [template](docs/decisions/TEMPLATE.md).
   - An accepted ADR is never edited. A new ADR supersedes it.
   - The one exception is removing data that must not be public, marked at the end of the record ([ADR 0025](docs/decisions/0025-redact-accepted-records-that-hold-data-that-must-not-be-public.md)).
4. **`STATUS.md` is the only place for status.** Update it in the same change that moves something forward. This file and the README carry no dated status.
5. **One source of truth.**
   - When a concept is explained in `plugins/team-os/standard/`, skills link to it and never repeat it.
   - A skill *is* its methodology; there is no separate methodology document ([ADR 0011](docs/decisions/0011-ship-everything-the-agent-needs-inside-the-plugin.md)).
6. **Facts carry their source and date.**
   - Claims about Claude Code are checked against `code.claude.com/docs` and cited with the date they were consulted.
   - Research goes to [`docs/research/`](docs/research/), dated.
   - When something cannot be verified, say so.
7. **Everything an agent needs on a user's machine lives inside `plugins/team-os/`.** Claude Code copies only the plugin directory, so a file outside it never reaches anyone ([ADR 0011](docs/decisions/0011-ship-everything-the-agent-needs-inside-the-plugin.md)).
8. **Methodologies are reviewed with the maintainer one at a time** before they are accepted. Each one blends what existing practice teaches with what real teams already do ([ADR 0002](docs/decisions/0002-build-each-methodology-from-practice-and-approve-it-one-by-one.md)).
9. **Secrets never enter the repository.** gitleaks runs in pre-commit and in CI.

## Before you commit

- `pre-commit run --all-files` passes. It runs the validator on the whole repository.
- When you change the validator, its tests pass: `node --test "tests/validator/*.test.mjs"`.
- Stage files by explicit path. Never `git add -A` or `git add .`.
- The subject line is in English, in the imperative, and says what changed.

## Writing a skill

- Put it at `plugins/team-os/skills/<name>/SKILL.md`. `name` matches the folder: lowercase letters, digits and hyphens.
- `description` says what the skill does and when to use it. `when_to_use` adds the trigger phrases people actually type, in Spanish and in English ([ADR 0009](docs/decisions/0009-write-agent-facing-content-in-english.md)).
- Give a new skill two requests in Spanish under `plugins/team-os/evals/activation/<name>/`, and add its name to the graders in `activation/none/`. When a skill's `description` or `when_to_use` changes, run the activation suite and keep it passing ([`evals/README.md`](plugins/team-os/evals/README.md), [ADR 0035](docs/decisions/0035-measure-skill-activation-with-a-plugin-eval-suite-that-ships-in-the-plugin.md)).
- Use only the frontmatter fields of the open Agent Skills standard, unless an ADR allows another field ([ADR 0005](docs/decisions/0005-make-agents-md-the-single-instruction-file.md)).
- Keep the body under 500 lines. Long detail goes to `references/`.
- Bump the plugin version in `plugins/team-os/.claude-plugin/plugin.json` with every change to the plugin. Otherwise no one receives it ([ADR 0012](docs/decisions/0012-distribute-through-a-company-marketplace.md)).
