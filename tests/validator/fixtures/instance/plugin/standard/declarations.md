# Acme declarations

Level: company · Prefix: ACME · Owner: the Acme engineering lead
Scope: the choices the team-os core leaves to this company. Invented for the validator's tests.

<!-- Fill every field. Write "none" when a field does not apply, never leave it empty. -->

## TO-DCL-1 · The standard

- **Company prefix:** ACME
- **Owner of the company standard:** the Acme engineering lead
- **Company standard lives in:** plugin/standard/

## TO-DCL-2 · Languages

- **Language people read:** Spanish
- **Claude Code `language` setting in our repositories:** "spanish"

## TO-DCL-3 · Git conventions

- **Branch model:** main only, with short-lived branches
- **Shared branches:** main
- **Branches that deploy on push:** none
- **Commit message format and language:** imperative subject, in English
- **Co-author line on commits:** yes

## TO-DCL-4 · Where work is tracked

- **Tickets:** an invented tracker
- **Initiatives:** docs/initiatives/<slug>/
- **Analyses:** docs/analyses/<slug>/
- **Incidents and postmortems:** docs/incidents/

## TO-DCL-6 · Production

- **Incident runbook:** plugin/runbook/incident-runbook.md

## TO-DCL-7 · What feeds the guards

- **Forbidden market literals:** a currency symbol, a fixed time zone
- **Credential file patterns to deny:** none beyond the core defaults
- **Secret manager:** an invented vault

## TO-DCL-8 · The toolbox

- **Plugins by role:** everyone: acme-all
- **Which tool for which work:** analysis: run-analysis
- **Code patterns live in:** plugin/patterns/
- **Domain sources for research:** none yet
- **Subagent model and effort:** sonnet, medium to map and high to build

## TO-DCL-9 · LLM providers

- **Providers:** none
- **Models allowed:** none
- **Data each provider may receive:** none

## TO-DCL-10 · Review

- **Who knows each sensitive area:** billing: the Acme engineering lead
