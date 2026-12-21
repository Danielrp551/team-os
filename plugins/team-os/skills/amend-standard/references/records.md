# Writing the change

## The approval

Every change records, in its pull request, and in the history line where its class says so:
- the request, verbatim, with who asked and when;
- the approval, verbatim, with who gave it and when, as declared.

An account may be shared by several people, so a commit does not say who approved. The declared name and the verbatim words are the record.

## Promotion checklist

Before a rule moves to `block`:

1. **Its guard exists,** named in **Enforced by**, and runs in CI.
2. **The guard was seen to fail:** break the protected code on purpose, watch the guard fail, and restore (TO-TST-2).
3. **The guard fails when its scan is empty** (TO-TST-3).
4. **Today's violations are counted** with the guard itself, and frozen in `.team-os/debt/<ID>.txt`. Identify each by file and a stable signature, never by line number.
5. **The two-sided ratchet works.**
   - The guard fails on a new violation.
   - The guard fails on a listed entry that no longer violates.
6. **The owner approves,** with the date.

## Exception marker

In the code, next to the exception:

```
team-os-exception: <ID> reason="<why>" decision=<reference> until=<YYYY-MM-DD / never>
```

Use the comment syntax of the file's language. Under the rule, list the same exception:
- its file;
- its reason;
- its decision;
- its end date.

The marker and the list must match in both directions.

## Pull request description

```markdown
## Amendment
- **Rule:** <ID> · <title>
- **Class:** <class>
- **Level:** core / company / project
- **Request:** "<verbatim>", <who>, <date>
- **Evidence:** <measured, dated>
- **Violations today:** <count>, from `<query or command>`
- **Impact:** <repositories, rules, skills, declarations touched>
- **Approval:** "<verbatim>", <who, as declared>, <date>
```
