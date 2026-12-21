# The pull request record

Put this block at the top of the pull request description. It is written for the person who reviews: they should be able to audit the whole process in a minute. Write it in the language the project declares for pull requests.

```markdown
## Issue
<one-sentence problem> — <link to the ticket>
Asked by <who>, <date>: "<the request, verbatim>"
Acceptance criterion: <what will be true, and how it is checked>

## Reproduction
<the named check> — failed before the fix with: <the exact symptom>

## Root cause
<trigger → links → symptom, with file:line and the evidence for each link>

## Research
<one finding per line: what, source, date consulted, read via (raw | fetched summary | browser | secondary) → adopt | adapt (what changes) | discard (why)>
or: No research: <reason, for example "local cause, single fix">

## Fix
<what changed, in two or three lines>
Does not change: <what stays as it was>
Readers checked: <who else reads this data or code>

## Evidence — level <1 | 2 | 3>
<command and output, query and result, or steps and screenshot>
Red-green: <confirmed | not possible, because …>

## Risks and pending
<risks, review findings left open, follow-up tickets>
```

Keep each section short. When a section does not apply, say why in one line instead of deleting it. An empty section is indistinguishable from a forgotten one.
