# Incident runbook: {{company}}

The company's own part of `handle-incident`. Keep it current: an untested lever, or a stale command, costs minutes during an incident.

## Where incidents live

- Records: {{path, for example docs/incidents/YYYY-MM-DD-<slug>.md, or 50-operacion/incidentes/ with empresa-os}}
- Channel: {{where incidents are announced and updated}}
- Who can lead: {{people}}
- How to escalate when the lead is unreachable: {{path}}

## Severity thresholds

| Level | This company's thresholds |
|---|---|
| SEV1 | {{for example: any message sent to customers by mistake; any exposure of personal data; cost above N per hour; the main service down}} |
| SEV2 | {{thresholds}} |
| SEV3 | {{thresholds}} |

## Containment levers by system

| System | Lever | Command | Undo | Tested on | Ordering dependencies |
|---|---|---|---|---|---|
| {{system}} | {{flag / pause / config restore / traffic shift / scale down / revoke}} | {{exact command}} | {{exact revert}} | {{YYYY-MM-DD, or never}} | {{what must happen first}} |

## Commands that touch production

These patterns are what a team-os hook will ask authorization for:

- {{for example: `gcloud run services update-traffic * --project <prod>`}}

## Where to look first

| System | Logs | Metrics | Status page of the provider |
|---|---|---|---|
| {{system}} | {{how to read them, read-only}} | {{dashboard}} | {{URL}} |

## Legal and contractual duties

- {{for example: notify the data protection authority within N hours of a personal data incident; notify a client under contract}}. The person decides and notifies.
