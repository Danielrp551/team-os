# Incident: {{short name}}

> Declared {{YYYY-MM-DD HH:MM UTC}} ({{local time}}) by {{who}} · Severity: {{SEV1 / SEV2 / SEV3}} · Lead: {{person}}
> Channel: {{where updates go}} · State: {{open / contained / resolved}}

## Now

- **Impact:** {{what is broken or harmful, for whom, how many, in numbers}}
- **Contained:** {{no / yes, since HH:MM, by which action}}
- **Next update:** {{HH:MM}}

## Timeline

Written as it happens, in UTC with the local time alongside.

| Time (UTC) | Local | What happened | Who |
|---|---|---|---|
| {{HH:MM}} | {{HH:MM}} | {{detected, declared, action proposed, authorized, executed, effect observed, update sent}} | {{person / agent}} |

## Actions in production

| Time | Action | Command | Authorized by | Effect observed | Undo |
|---|---|---|---|---|---|
| {{HH:MM}} | {{what}} | {{exact command}} | {{the lead, verbatim}} | {{what changed, and how it was verified}} | {{exact revert}} |

## Evidence preserved

| What | Where it is kept | Captured at |
|---|---|---|
| {{log excerpt, metric screenshot, query output}} | {{file}} | {{HH:MM}} |

## Hypotheses

| Hypothesis | Confidence | Evidence for and against | State |
|---|---|---|---|
| {{hypothesis}} | {{high / medium / low}} | {{evidence}} | {{open / confirmed / discarded}} |

## Damage to repair

- {{records affected (count), customers affected (count), money, cost, exposure}}: {{plan, and who decides}}

## Resolution

- Resolved at: {{HH:MM UTC}}, because {{the impact ended, verified by}}
- Data lost or exposed: {{none / what}}
- Postmortem: {{who, and by when}}
