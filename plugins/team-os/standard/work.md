# How a session works

Level: core · Prefix: TO · Owner: the team-os maintainer
Scope: how a coding-agent session, and the person directing it, works on a shared codebase: isolation, reading before changing, coordination, verification, production, decisions, delegation and status.

The key words MUST, MUST NOT, SHOULD, SHOULD NOT and MAY in this document are to be interpreted as described in BCP 14 (RFC 2119, RFC 8174) when, and only when, they appear in all capitals.

### TO-WRK-1 · Each session works in its own copy

- **Rule:** A session that changes files MUST work in its own worktree, created from the canonical branch, for example with `claude --worktree <name>`. In another session's checkout it MUST only read.
- **Why:** In the first adopting company, recorded in its project standard on 2026-10-27, a `checkout` run in another session's copy moved that session's HEAD without warning. Claude Code documents worktrees for exactly this case: isolated parallel sessions whose edits do not collide (code.claude.com/docs/en/common-workflows.md, consulted 2026-12-21).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** to build: a hook that warns when a session edits outside its own worktree
- **Applies to:** every session that edits files
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-WRK-2 · Read the standard and the status before changing anything

- **Rule:** Before changing anything, a session MUST read the rules of the standard that apply, at all three levels, and the current status of the work: its status file, initiative or ticket.
- **Why:** In the first adopting company, each of the documents a session is required to read before touching an area existed because someone had broken something without reading it (project standard, 2026-10-27).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every change
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-WRK-3 · Coordinate with the other live sessions

- **Rule:** Before touching an area, a session SHOULD check which other sessions are working on it, and coordinate with them. Work SHOULD be split by subject, not by file.
- **Why:** In the first adopting company, two sessions created two database migrations from the same parent. The pre-deploy job aborted on the two heads (project standard, 2026-10-27).
- **Strength:** SHOULD · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every session working in a repository other sessions also touch
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-WRK-4 · Verify against the real state, and give every figure its query

- **Rule:** A claim about how something behaves or runs MUST be checked against the real state: the production record, the revision actually serving, the stored data. Never against an exit code, a local branch or a green job alone. Every figure in a document or message MUST carry the query or command that produced it.
- **Why:** In the first adopting company (project standard, 2026-10-27), a deploy finished green while still running the old behavior, and a green job turned out to be reading development data in production.
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every claim about behavior, every figure
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-WRK-5 · Nothing is done without evidence

- **Rule:** Work MUST NOT be reported as done without evidence: the command and its output, the query and its result, or a screenshot. A subagent's report is not evidence. Its result MUST be checked against the diff.
- **Why:** Claude Code's best practices: "'All tests pass' on its own tells you very little", so ask for the command and its output (code.claude.com/docs/en/best-practices.md, consulted 2026-12-21). superpowers states the same rule for completion claims (obra/superpowers, consulted 2026-12-21).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** to build: a `Stop` hook that asks for the evidence before finishing
- **Applies to:** every report of completed work
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-WRK-6 · Production only with explicit authorization

- **Rule:** A session MUST NOT deploy, roll back, change production data or configuration, or trigger an action that reaches customers, unless the person has explicitly authorized that specific action. One authorization covers one action, once.
- **Why:** In the first adopting company, on 2026-09-29, 71 messages reached customers after an unauthorized "resume" of a paused send (project standard, 2026-10-27).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** hook: the production guard of the team-os plugin, which asks before each command that matches the runbook's patterns, copied to `.team-os/adoption.json` ([ADR 0020](https://github.com/Danielrp551/team-os/blob/main/docs/decisions/0020-a-person-leads-incidents-and-authorizes-every-production-action.md))
- **Applies to:** every production action
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer). Edited 2026-12-24 (editorial: its hook exists).

### TO-WRK-7 · Behavior decisions are the person's, one at a time

- **Rule:** A decision that changes how the product behaves MUST be presented to the person on its own, with:
  - what it is;
  - how it works today, with cited facts;
  - who it affects;
  - what each option does;
  - the recommendation and why.

  It MUST be recorded with its date and the person's approval, verbatim. A technical choice that changes no behavior MAY be made by the session, and MUST then be reported.
- **Why:** In the first adopting company, the owner kept sending back compressed questions asking for the missing context (project standard, 2026-10-27).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every decision that changes product behavior
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-WRK-8 · Delegate with a complete brief, and never with production access

- **Rule:** A task delegated to a subagent MUST come with a complete brief: the goal, the context, the limits, and what to deliver. A subagent MUST NOT be given write access to production. Its result MUST be checked against the diff.
- **Why:** After a model upgrade, Anthropic's incident agent asked another agent to push its fix, and the human review gate caught it. The lesson Anthropic drew is to set limits on access, not on instructions ("How Anthropic secures its AI-native SDLC", claude.com/blog, 2026-07-21).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every delegation to a subagent or another session
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).

### TO-WRK-9 · Status lives in one place, updated with the change

- **Rule:** The status of each piece of work SHOULD live in a single place, such as its status file, initiative or ticket. It SHOULD be updated in the same change that moves the work forward.
- **Why:** In the first adopting company, 20 of 37 documentation folders had no status file (measured 2026-10-27, project standard).
- **Strength:** SHOULD · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** every piece of work tracked in the repository
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (core area review, approved by the maintainer).
