<!--
  Adapted from empresa-os v0.1.0, plantillas/documentos/incidente.md (MIT).
  Changes from the original:
  - translated to English;
  - "Root cause" became "Systemic causes and contributing factors", following Learning from Incidents;
  - technical sections added: mechanism, evidence, why that day, recurrence, fix and reinforcements, residual risk, repair.
  If empresa-os changes its template, bring the change over and update this note.
-->
# Postmortem: {{what happened}}

**Date:** {{YYYY-MM-DD}} · **Severity:** {{SEV1 / SEV2 / SEV3}} · **Lead:** {{person}}
**Detected:** {{HH:MM UTC}}, by {{how it was detected}} · **Contained:** {{HH:MM}} · **Resolved:** {{HH:MM}}
**Time to detect:** {{minutes}} · **Time to resolve:** {{minutes}}

## Summary

{{Three to five lines: what happened, the impact in numbers, how it was contained, and whether any data was lost.}}

## Impact

{{How many were affected, what it cost, what broke. Numbers, not adjectives.}}

## Timeline

| Time (UTC) | What happened |
|---|---|
| {{HH:MM}} | {{event}} |

## Mechanism

{{How the failure worked, step by step, from the trigger to the impact.}}

## Evidence

{{The logs, queries and metrics that show it, all read-only, with their location.}}

## Why that day, and when it recurs

{{What made it happen then, and under which conditions it happens again.}}

## Systemic causes and contributing factors

{{Why the failure was possible. Go down to the system: a control that was missing, a check that did not exist, an assumption that was false. Include organizational factors too: fatigue, a recent handover, a deadline, unclear ownership.

There is rarely a single root cause. If a cause names a person or says "human error", you have not reached the system yet.}}

## What went well

{{What worked in the response. Reinforce it on purpose. If a postmortem only lists failures, nobody wants to write the next one.}}

## Fix and reinforcements

{{The fix, its tests, and the guards added so the same class of failure is caught next time.}}

## Repair

{{What the incident damaged, and how it was restored, with counts.}}

## Residual risk

{{What can still go wrong, and why it is accepted or how it is watched.}}

## Actions

<!-- Each one has an owner and a date, and can be verified. "Be more careful"
     is not an action: it cannot be verified and does not survive a bad day. -->

| Action | Owner | By when | State |
|---|---|---|---|
| {{action}} | {{owner}} | {{YYYY-MM-DD}} | {{open / done}} |

## Propagation

- Methodology or runbook updated: {{which, and which section}}
- Rule proposed for the standard (warn-only): {{id, or none}}
- Cost recorded in: {{where}}
- Decision record opened: {{NNNN, if a decision changed}}
