# Templates

| Folder | What it holds | State |
|---|---|---|
| `documents/initiative/` | The initiative folder used by `build-system`: `STATUS.md`, `spec.md`, `research.md`, `design.md`, and a phase's `PLAN.md`, `VERIFICATION.md` and `DONE.md` ([ADR 0016](../../../docs/decisions/0016-build-systems-with-sized-ceremony-and-a-living-spec.md)) | written |
| `documents/` (other) | Decision record, methodology and postmortem, adapted from empresa-os with a note of origin ([ADR 0008](../../../docs/decisions/0008-keep-team-os-independent-from-empresa-os-and-the-company-brain.md)) | to be written |
| `repo/` | What "adopt team-os in a repository" writes: the `AGENTS.md` block, a `CLAUDE.md` that imports it, `.claude/settings.json` (language, marketplace, plugin), `REVIEW.md`, CI and pre-commit | `REVIEW.md` written ([ADR 0017](../../../docs/decisions/0017-reuse-the-built-in-review-and-add-conformance-and-validation.md)); the rest to be written |
| `instance/` | The company instance template: its standard, its plugin, and a marketplace that lists the core pinned to a commit | to be written |

Placeholders look like `{{this}}`. File names stay in English, and the content follows the language the company declares.
