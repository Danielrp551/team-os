# Backend

Level: company · Prefix: ACME · Owner: the Acme backend lead
Scope: backend services. Invented for the validator's tests.

The key words MUST, MUST NOT, SHOULD, SHOULD NOT and MAY in this document are to be interpreted as described in BCP 14 (RFC 2119, RFC 8174) when, and only when, they appear in all capitals.

### ACME-BE-1 · Work in a worktree named after the ticket

- **Rule:** Each session MUST work in its own worktree, named after its ticket.
- **Why:** Unnamed worktrees piled up on shared machines (invented example, 2026-12-04).
- **Strength:** MUST · **State:** warn (since 2026-12-21)
- **Enforced by:** review
- **Applies to:** all backend sessions
- **Debt:** none
- **Exceptions:** none
- **Varies:** TO-WRK-1, stricter: the worktree also carries the ticket.
- **History:** Added 2026-12-21 (Acme ADR 0001).
