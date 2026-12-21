# The core engineering standard

## Written so far

- [`working-method.md`](working-method.md): the four moves every methodology follows (analyze, review, research, propose), and when and how to research.

## Still to be written

See [ADR 0007](../../../docs/decisions/0007-limit-v1-to-standard-methodologies-tools-and-instance-template.md). It will contain:

- **The rule format.** Each rule carries:
  - an id that is never reused;
  - the rule, and why it exists, with dated evidence;
  - who or what enforces it: a guard, a check, or review;
  - the frozen debt, which may only shrink;
  - its exceptions and amendments;
  - its state: *warn* or *block*. A rule warns until it is promoted ([ADR 0014](../../../docs/decisions/0014-one-owner-approves-what-binds.md)).
- **The three levels:** core, company and project. Each level can add rules and declare its own variant of a rule above it, with the reason.
- **The generic base,** one file per area: principles, how a session works, git, code, architecture, testing, security, operations, and work with LLMs. Only rules that hold for any engineering team. What is a company's own choice, such as the language of code, is declared by the company.
