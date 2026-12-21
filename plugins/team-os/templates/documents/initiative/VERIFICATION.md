# F{{n}} · {{phase slug}} · Verification

Written before implementing, so the bar cannot move once results are in. The evidence column is filled afterwards.

## Rules for the reads

{{Read-only, which environments, which accounts, and anything that must not be touched.}}

## Preconditions

- {{what must be true before verifying, such as migrations at head or a feature flag state}}

## By acceptance criterion

| Criterion | How it is checked | Environment | Expected | Evidence | Level |
|---|---|---|---|---|---|
| AE{{n}} | {{test, script, query or manual steps}} | {{local, CI, qa, prod}} | {{result}} | {{filled after: output, result or screenshot}} | {{1 / 2 / 3}} |

## Real state after deploying

- What is serving: {{the revision or version, checked in the platform and not taken from the deploy output}}
- Data: {{migrations at head, and one real record that shows the new behavior}}
- Measurement against the success criterion: {{figure, and how it was measured}}

## Result

{{passed / failed, with what failed and what happens next}}
