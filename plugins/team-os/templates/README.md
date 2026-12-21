# Templates

| Folder | What it holds | State |
|---|---|---|
| `documents/initiative/` | The initiative folder used by `build-system`: `STATUS.md`, `spec.md`, `research.md`, `design.md`, and a phase's `PLAN.md`, `VERIFICATION.md` and `DONE.md` ([ADR 0016](../../../docs/decisions/0016-build-systems-with-sized-ceremony-and-a-living-spec.md)) | written |
| `documents/analysis/` | The single analysis document, and the study folder used by `run-analysis` (`README.md`, `01-context-and-data.md`, `03-findings.md`; `02-research.md` copies the initiative research template) ([ADR 0018](../../../docs/decisions/0018-analyze-with-problem-solving-data-checks-and-a-pyramid.md)) | written |
| `documents/incident/` | The live incident record used by `handle-incident` ([ADR 0020](../../../docs/decisions/0020-a-person-leads-incidents-and-authorizes-every-production-action.md)) | written |
| `documents/standard-area.md` | An area of a company or project standard, in the rule format ([ADR 0021](../../../docs/decisions/0021-write-each-rule-as-a-block-with-strength-state-and-a-ratchet.md)) | written |
| `documents/postmortem.md` | The postmortem, adapted from empresa-os with a note of origin ([ADR 0008](../../../docs/decisions/0008-keep-team-os-independent-from-empresa-os-and-the-company-brain.md), [ADR 0020](../../../docs/decisions/0020-a-person-leads-incidents-and-authorizes-every-production-action.md)) | written |
| `documents/` (other) | Decision record and methodology, adapted from empresa-os with a note of origin | to be written |
| `repo/` | What "adopt team-os in a repository" writes: the `AGENTS.md` block, a `CLAUDE.md` that imports it, `.claude/settings.json` (language, marketplace, plugin), `REVIEW.md`, CI and pre-commit | `REVIEW.md`, `agents-block.md` and `claude-md.md` written ([ADR 0017](../../../docs/decisions/0017-reuse-the-built-in-review-and-add-conformance-and-validation.md)); the rest to be written |
| `instance/` | The company instance template: its standard, its plugin, a marketplace that lists the core pinned to a commit, and its incident runbook | `incident-runbook.md` and `declarations.md` written; the rest to be written |

Placeholders look like `{{this}}`. File names stay in English, and the content follows the language the company declares.
