# {{Company}} declarations

Level: company · Prefix: {{PREFIX}} · Owner: {{owner of the company standard}}
Scope: the choices the team-os core leaves to this company. One section per core declaration (`standard/declarations.md` in the team-os core). Projects inherit everything here that their team-os block does not change.

<!-- Fill every field. Write "none" when a field does not apply, never leave it empty. -->

## TO-DCL-1 · The standard

- **Company prefix:** {{PREFIX}}
- **Owner of the company standard:** {{person or role}}
- **Company standard lives in:** {{path inside this instance, for example standard/}}

## TO-DCL-2 · Languages

- **Language people read:** {{for example Spanish}}
- **Claude Code `language` setting in our repositories:** {{for example "spanish"}}

## TO-DCL-3 · Git conventions

- **Branch model:** {{for example develop, then qa, then prod, promoted by fast-forward}}
- **Shared branches:** {{list}}
- **Branches that deploy on push:** {{list, or none}}
- **Commit message format and language:** {{format}}
- **Co-author line on commits:** {{yes / no}}

## TO-DCL-4 · Where work is tracked

- **Tickets:** {{tool or path}}
- **Initiatives:** {{path pattern, for example docs/<initiative>/}}
- **Analyses:** {{path pattern}}
- **Incidents and postmortems:** {{path or tool}}

## TO-DCL-6 · Production

- **Incident runbook:** {{path from the instance root, for example plugin/runbook/incident-runbook.md, made from templates/instance/incident-runbook.md}}

The runbook holds the platforms, deploy and rollback, the incident channel, the severity thresholds, who can lead, and the production command patterns that require authorization.

## TO-DCL-7 · What feeds the guards

- **Forbidden market literals:** {{list, for example a currency symbol, a fixed time zone, a country calling code}}
- **Credential file patterns to deny:** {{list of Read deny patterns, beyond the core defaults}}
- **Secret manager:** {{name}}

## TO-DCL-8 · The toolbox

- **Plugins by role:** {{role: plugins}}
- **Which tool for which work:** {{kind of work: tool}}
- **Code patterns live in:** {{path}}
- **Domain sources for research:** {{kind of question: sources}}
- **Subagent model and effort:** {{for example sonnet, medium to map and high to analyze or build}}

## TO-DCL-9 · LLM providers

- **Providers:** {{list, or none}}
- **Models allowed:** {{exact model ids}}
- **Data each provider may receive:** {{provider: data}}

## TO-DCL-10 · Review

- **Who knows each sensitive area:** {{area: person}}
