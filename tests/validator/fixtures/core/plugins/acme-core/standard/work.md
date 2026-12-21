# Work

Level: core · Prefix: TO · Owner: the Acme maintainer
Scope: how a session works.

The key words MUST, MUST NOT, SHOULD, SHOULD NOT and MAY in this document are to be interpreted as described in BCP 14 (RFC 2119, RFC 8174) when, and only when, they appear in all capitals.

### TO-WRK-1 · Work in a worktree

- **Rule:** Each session MUST work in its own worktree.
- **Why:** Two sessions in one folder overwrote each other's changes (invented example, 2026-12-01).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** all sessions
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (ADR 0001).

### TO-WRK-2 · Close with evidence

- **Rule:** A session SHOULD close with the evidence of what it verified.
- **Why:**
  - A change was reported as tested and was not (invented example, 2026-12-02).
  - "Done" alone tells a reviewer very little.
- **Strength:** SHOULD · **State:** warn (since 2026-12-21)
- **Enforced by:** to build: a hook that asks for evidence
- **Applies to:** all sessions
- **Debt:** none
- **Exceptions:** none
- **History:** Added 2026-12-21 (ADR 0002).
