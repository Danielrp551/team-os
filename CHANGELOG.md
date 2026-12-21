# Changelog

Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions follow the `version` field of the plugin.

## [Unreleased]

### Added

**0.0.3 (2026-12-21)**

- The second methodology, `build-system`. It is spec-driven and test-driven together, with three sizes, an initiative folder, a living spec, vertical phases, and four human checkpoints. Its references cover decisions, spec writing, phases, and the small-feature record.
- Templates for the initiative folder in `templates/documents/initiative/`.
- ADR 0016, and the prior-art research for spec-driven development.
- `resolve-issue` now names `build-system` where it hands work over.

**0.0.2 (2026-12-21)**

- The first methodology, `resolve-issue`. It has eleven steps: analyze, review, research with judgment, propose, fix test-first, verify with evidence, independent review, then deliver and learn. Its references cover the causal chain, the evidence ladder, the pull request record and the data request.
- The shared working method in `standard/working-method.md`.
- ADR 0015, and the prior-art research for issue resolution.

**0.0.1 (2026-12-20)**

- The repository skeleton:
  - `README.md`, `AGENTS.md`, `CLAUDE.md`, `STATUS.md` and the MIT license;
  - the public marketplace and the empty `team-os` plugin;
  - pre-commit with gitleaks, and CI.
- Decision records 0001 to 0014, covering:
  - the working method, the methodologies and the development approach;
  - where always-on rules live, other coding agents, and protecting a standard;
  - the scope, the boundaries with neighboring tools, the language and the name;
  - the structure, distribution, ownership and approval.
- Research from 2026-12-20: how teams standardize engineering work with agents, what Claude Code offers to distribute it, and which language agent-facing content should use.
