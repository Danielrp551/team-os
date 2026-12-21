# The review report

Write it in the language the project declares for pull requests. It is read by a person deciding whether to merge, so put the verdict first and keep each line short.

```markdown
## Review — <ready | ready with fixes | not ready>
Level: <trivial | normal | sensitive> · Lenses: <correctness, conformance, data and migrations, security…>
Reviewed: <base>..<head> · Intent: <issue or spec link>

### Findings
| # | Severity | Finding | Violates | Evidence | What was done |
|---|---|---|---|---|---|
| 1 | blocks | <file:line, "the quoted line">, <scenario that fails> | <AE3 or rule id> | <failing test or traced scenario> | <filled after: fixed with test X / recorded for F2 because… / declined because…> |

### Acceptance criteria
| Criterion | Verdict | Covered by |
|---|---|---|
| AE1 | met / missing / misunderstood / not verifiable from the diff | <test name, or none> |

Extra behavior nobody asked for: <list, or "none">

### Doubts (unresolved, for a person)
- <the claim, and what would settle it>

### Pre-existing (not caused by this change)
- <file:line, what, severity>

### Nits (at most five)
- Nit: <file:line, what>

<For the sensitive level: "Requires a human review by someone who knows <area> before merging.">
```

- When a section is empty, write "none". Do not delete it, because an empty section looks like a forgotten one.
- When no lens found anything, the report still lists the lenses that ran, and says "No findings".
