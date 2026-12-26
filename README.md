# team-os

**How an AI-first engineering team works with coding agents:** a normative engineering standard, methodologies packaged as skills, and the tools that enforce them. Built for Claude Code first. Other coding agents get the same instructions through `AGENTS.md`.

This is for the *human* engineering team. It is not a framework for teams of AI agents.

> **Status: pre-release.** The design is decided and recorded in [`docs/decisions/`](docs/decisions/). The standard, the methodologies and the tools are being written. See [`STATUS.md`](STATUS.md).

By Ruki · MIT

---

## The idea

When a team works through coding agents, the agent reads the team's rules far more often than any person does. So the rules have to be written for the agent, kept in one place, and enforced by machines wherever they cannot be allowed to fail. A rule nobody enforces is only a document.

team-os has two parts:

| Part | What it is | Who owns it |
|---|---|---|
| **The core** (this repository, public) | How any engineering team works with agents: the rule format, a generic base standard, methodologies and tools | The author, under MIT |
| **An instance** (one private repository per company) | What is specific to one company: its own rules, its own skills, its marketplace | That company |

A standard has three levels, and each level can add rules or declare its own variant of a rule above it, with the reason written down:

```
core      rules that hold for any engineering team
  company rules one company adds, in its instance
    project rules one project adds, in its own repository
```

## What v1 will contain

- **The engineering standard.** Each rule has a stable id, the rule, why it exists with evidence, who or what enforces it, the debt that still violates it (frozen, and allowed only to shrink), its exceptions and its amendments. A rule starts by warning and blocks once it is promoted. The core ships a generic base covering architecture, languages, code, testing, security, git, deployment and how a session works.
- **Methodologies as skills.** Resolve an issue, build a system (spec-driven and test-driven together), run an analysis, review code and handle an incident. Three more make team-os itself work: amend the standard, adopt team-os in a repository, and create a company instance.
- **Enforcement tools.** The Claude Code plugin (skills, subagents and hooks), a validator, and a CI template.
- **The instance template.**

Not in v1, though not ruled out: infrastructure for background agents, LLM proxies, MCP portals, metrics dashboards, per-agent adapters, and rolling out managed settings.

## Layout

```
team-os/
├── AGENTS.md, CLAUDE.md          how agents work on this repository
├── STATUS.md                     where things stand
├── docs/decisions/               one ADR per decision
├── docs/research/                dated research with sources
├── .claude-plugin/               the public marketplace of the core
└── plugins/team-os/              everything that reaches a user's machine
    ├── standard/                 the core standard
    ├── skills/                   one folder per methodology
    ├── agents/                   subagents
    ├── hooks/                    deterministic guards
    ├── scripts/                  the validator and the hook scripts
    ├── evals/                    the activation suite for claude plugin eval
    └── templates/                what a repository and an instance start from
```

## How a company will use it

1. The company creates its instance from the template: a private repository with its own standard, its own plugin, and a marketplace that lists the core pinned to a commit.
2. Each repository that adopts team-os gets a short block in its `AGENTS.md`, a `CLAUDE.md` that imports it, and settings that register the company marketplace.
3. Each person installs the company plugin once, and the core comes with it as a dependency.
4. Updates arrive automatically. Teams on Claude Team or Enterprise can enforce the plugin from managed settings instead.

The reasoning behind each step is in [`docs/decisions/`](docs/decisions/).

## Related tools

- **[empresa-os](https://github.com/Danielrp551/empresa-os)** covers how a company operates. team-os covers how its engineering team works. They are independent, and team-os reuses empresa-os formats for decision records, methodologies and postmortems.
- **A company brain** (a separate tool that stores what a company knows) is also independent. When one is installed, the team-os methodologies defer to its source-verification skill instead of repeating it.

## Language

Content that agents read is in English. Agents answer people in their own language through Claude Code's `language` setting. See [ADR 0009](docs/decisions/0009-write-agent-facing-content-in-english.md).

## License

[MIT](LICENSE) © 2026 Daniel Rivas Pareja
