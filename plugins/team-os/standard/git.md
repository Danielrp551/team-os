# Git

Level: core · Prefix: TO · Owner: the team-os maintainer
Scope: how sessions and people use git: identity, staging, syncing and promoting branches, history, hooks, the size and life of changes, commit messages, and CI after a push.

The key words MUST, MUST NOT, SHOULD, SHOULD NOT and MAY in this document are to be interpreted as described in BCP 14 (RFC 2119, RFC 8174) when, and only when, they appear in all capitals.

Each company declares, in its own standard:
- its branch model;
- which branches deploy on push;
- its commit message format and language;
- whether commits carry a co-author line. Claude Code's `attribution` setting controls that line (code.claude.com/docs/en/settings.md, consulted 2026-12-21).

### TO-GIT-1 · Check the git identity before the first commit

- **Rule:** Before the first commit in a repository, a session MUST check that the configured `user.email` is the identity the repository declares.
- **Why:** In the first adopting company, laptops carry the company's identity globally, while some repositories require a different one. Its project standard requires the check (2026-10-27), and the second adopting team runs it at the start of every session.
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** to build: a git `pre-commit` check that compares `user.email` with the repository's declared identity, so it runs for people and every agent alike
- **Applies to:** every repository
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-GIT-2 · Stage by explicit path

- **Rule:** Changes MUST be staged by explicit path. `git add -A`, `git add .` and `git commit -a` MUST NOT be used.
- **Why:** In the first adopting company, a `git add -A` took another session's work into a commit (project standard, 2026-10-27).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** hook: the staging guard of the team-os plugin, before each Bash and PowerShell call in an adopted repository
- **Applies to:** every commit
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer). Edited 2026-12-24 (editorial: its hook exists).

### TO-GIT-3 · Start from a fresh remote, and promote only by fast-forward

- **Rule:** A session MUST start from a freshly fetched remote, fast-forwarding its base with `git pull --ff-only` when the remote is ahead. Integrating or promoting a branch MUST be a fast-forward, made after checking the current hashes on the remote.
- **Why:** The first adopting company's instructions for one of its products require refreshing the remote and checking the current hashes before integrating, deploying or promoting a branch, "so as not to overwrite other sessions' changes" (consulted 2026-12-21). The second adopting team fast-forwards at the start of every session.
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every session start, every integration and promotion
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-GIT-4 · Never rewrite a shared branch

- **Rule:** A shared branch MUST NOT be force-pushed. On a branch only the session itself uses, a rewrite MUST use `--force-with-lease`.
- **Why:** git's documentation: when someone else built on the published history, "blindly pushing with `--force` will lose their work" (git-push, consulted 2026-12-21). On GitHub Free, private repositories have no branch protection, so nothing on the server stops it (GitHub plans, consulted 2026-12-20).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** hook: the shared-branch guard of the team-os plugin, before each Bash and PowerShell call in an adopted repository, with the branches of `.team-os/adoption.json`
- **Applies to:** every push
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer). Edited 2026-12-24 (editorial: its hook exists).

### TO-GIT-5 · Never skip the hooks

- **Rule:** A commit or push MUST NOT skip git hooks with `--no-verify`, unless the person asks for it for that one commit.
- **Why:** git's documentation: `--no-verify` bypasses the `pre-commit` and `commit-msg` hooks (git-commit, consulted 2026-12-21). The secret scanner runs in `pre-commit`. Because a local hook can always be skipped, CI runs the same checks again.
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** hook: the hook-skipping guard of the team-os plugin, before each Bash and PowerShell call in an adopted repository. The CI template re-runs the pre-commit checks
- **Applies to:** every commit and push
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer). Edited 2026-12-24 (editorial: its hook exists).

### TO-GIT-6 · One purpose per change, kept small

- **Rule:** A change SHOULD have a single purpose, and SHOULD be small enough to review in one sitting.
- **Why:** Google's engineering practices: "the right size for a CL is one self-contained change". About 100 lines is usually reasonable and 1,000 is usually too large. Small changes are reviewed more quickly and are less likely to introduce bugs ("Small CLs", google/eng-practices, consulted 2026-12-21).
- **Strength:** SHOULD · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every commit and pull request
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-GIT-7 · Short-lived branches

- **Rule:** A working branch SHOULD be merged into the main line at least once a day, and SHOULD be deleted once merged.
- **Why:** DORA's analysis of its 2016 and 2017 data: teams do better on delivery speed, stability and availability when they follow three practices:
  - three or fewer active branches;
  - merging to trunk at least once a day;
  - no code freezes.

  (dora.dev, "Trunk-based development", consulted 2026-12-21.)
- **Strength:** SHOULD · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every working branch
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-GIT-8 · The subject says what changed, the body says why

- **Rule:** A commit's subject SHOULD say what changed, and its body SHOULD say why, in the format the company declares.
- **Why:** The history is the record of why each change was made. The second adopting team uses it as such, and its session methodology asks for the reason in every commit body (consulted 2026-12-21).
- **Strength:** SHOULD · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every commit
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-GIT-9 · After a push, wait for CI and read it

- **Rule:** After a push, the session MUST wait for the CI run and read its result. Work whose CI is red or unread MUST NOT be reported as done.
- **Why:** This is the git case of [TO-WRK-5](work.md#to-wrk-5--nothing-is-done-without-evidence). The second adopting team's methodology: do not say "done" until CI is seen green (consulted 2026-12-21).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every push that triggers CI
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).
