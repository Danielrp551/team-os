# Design: {{initiative}}

## Approaches considered

### A. {{minimal}}
{{What it is}} · Cost: {{effort, risk}} · Ties us to: {{what}} · Fits our case: {{how}}

### B. {{clean}}
{{What it is}} · Cost: {{effort, risk}} · Ties us to: {{what}} · Fits our case: {{how}}

### C. {{pragmatic}}
{{What it is}} · Cost: {{effort, risk}} · Ties us to: {{what}} · Fits our case: {{how}}

**Recommendation:** {{the option, and why}} · **Decided:** {{the decision ID in STATUS.md §4}}

## Architecture

{{The components, how data flows between them, and where each responsibility lives. Add a diagram if it helps.}}

## Patterns used, and why

| Pattern | Where | Why it fits |
|---|---|---|
| {{pattern}} | {{module or component}} | {{reason}} |

## Data and contracts

{{For each contract: its single owner, its version, and its semantics (idempotency, errors, ordering, freshness). For each piece of data: who writes it, and who reads it.}}

## Migrations

{{Additive only: expand first, contract later, once nothing old still reads the old shape.}}

## Rollout and rollback

{{How each phase reaches production, how it is watched, and how it is undone.}}

## Risks

| Risk | Impact | Mitigation |
|---|---|---|
| {{risk}} | {{what happens}} | {{what prevents or limits it}} |
