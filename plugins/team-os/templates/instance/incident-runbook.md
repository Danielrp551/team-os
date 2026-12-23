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

Each pattern is one a team-os hook asks authorization for, in Claude Code's permission shape, with a command it must match and one of the same program it must not. `*` matches any text; a trailing ` *` or `:*` also matches the command alone. Assignments before the program, as in `AWS_PROFILE=prod aws *`, match the command's environment. The validator checks both examples (INS-06), and `adopt-repo` copies the patterns into each repository.

- {{for example: `Bash(gcloud run services update-traffic * --project acme-prod*)` · matches `gcloud run services update-traffic api --to-latest --project acme-prod` · not `gcloud run services update-traffic api --project acme-dev`}}

Write one pattern for each order of flags people use (`kubectl --context prod apply`, `kubectl apply --context prod`), and one for each command that switches to production for the commands after it, such as `kubectl config use-context prod*` or `terraform workspace select prod*`. Name the program: a pattern that starts with `*` also matches its words written as data, such as a commit message.

## Where to look first

| System | Logs | Metrics | Status page of the provider |
|---|---|---|---|
| {{system}} | {{how to read them, read-only}} | {{dashboard}} | {{URL}} |

## Legal and contractual duties

- {{for example: notify the data protection authority within N hours of a personal data incident; notify a client under contract}}. The person decides and notifies.
