# Size 1: a small feature

A small feature fits in one phase, with at most one decision. It gets no folder: its whole record lives in the pull request.

Start from the issue record in `${CLAUDE_PLUGIN_ROOT}/skills/resolve-issue/references/pr-record.md`. Replace its "Reproduction" and "Root cause" sections with these two:

```markdown
## Spec
Problem: <one or two lines>
Success criterion: <what will be true, and how it is measured>
Acceptance criteria:
- AE1 Given <context>, when <action>, then <observable result> (covered by <test>)
- AE2 ...
Out of scope: <what this does not do>

## Design
Approaches: A <one line> · B <one line> → chose <A or B>, because <reason>
Decision approved by: <who, verbatim>
Rollback: <how to undo it>
```

Keep the rest as it is: Research (or the one line saying why there is none), Fix, Evidence with its level, Risks and pending.

The size has grown, so move to a size 2 initiative, if any of these happens:
- a second decision appears;
- it needs a second phase;
- it turns out to touch a contract or a risk surface.

Say so, and open the folder.
