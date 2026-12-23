# Incident runbook: Acme

Invented for the validator's tests.

## Where incidents live

- Records: docs/incidents/YYYY-MM-DD-<slug>.md
- Channel: an invented incident channel
- Who can lead: the Acme engineering lead
- How to escalate when the lead is unreachable: call the second lead

## Severity thresholds

| Severity | Threshold |
|---|---|
| SEV1 | any message sent to customers by mistake |
| SEV2 | a feature down for more than an hour |
| SEV3 | anything else that needs a fix |

## Commands that touch production

- `Bash(acmectl deploy * --env prod*)` · matches `acmectl deploy api --env prod` · not `acmectl deploy api --env staging`
- `Bash(acmectl db migrate:*)` · matches `acmectl db migrate --to 42` · not `acmectl db status`
