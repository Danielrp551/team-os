# Design: the validator

## Approaches considered

### A. Minimal: grow today's checker
One script, with every check written inline, tested by running it on fixture folders.
- **Cost:** the least work now. The file would grow past a thousand lines, and a test could only see "it failed", not which check failed.
- **Ties us to:** rewriting the parsing when the hooks need it, because a mod cannot import a script that reads files with `node:fs` (ADR 0028).
- **Fits our case:** only for F1.

### B. Clean: a reader, one module per check, and a runner
- Pure parsers.
- One module per check, each a pure function from parsed data to findings.
- A runner that reads files, asks git, prints and exits.
- **Cost:** about forty small files before anything is visible.
- **Ties us to:** a module convention per check.
- **Fits our case:** yes, but heavier than six phases need.

### C. Pragmatic: the same three layers, with checks grouped by scope
- **The reader:** pure parsers, shared with the mod.
- **One module of checks per scope** (standard, plugin, amendments, instance, repository, work). Each check is a pure function with its own id.
- **One runner.**
- **Cost:** a dozen files. Each phase adds one module and its tests.
- **Ties us to:** the check ids and the finding shape below.
- **Fits our case:** the phases map one to one onto the modules, and the mod imports only the reader.

**Recommendation:** C. **Decided:** D-2, with D-3 to D-5 ([STATUS §4](STATUS.md#4-decisions)).

## Architecture

```
plugins/team-os/
├── lib/                      the reader: pure functions, imports nothing from node: (ADR 0028)
│   ├── markdown.mjs          headings, anchors, links
│   ├── rules.mjs             area header, rule blocks, tombstones, history lines
│   ├── frontmatter.mjs       the YAML subset skills use
│   ├── declarations.mjs      DCL sections, the team-os block, core.lock, adoption.json
│   └── markers.mjs           exception markers and debt files
└── scripts/
    ├── validate.mjs          the runner: options, files, git, severity, output, exit code
    └── checks/
        ├── standard.mjs      STD-*
        ├── plugin.mjs        PLG-*
        ├── amendments.mjs    AMD-*
        ├── instance.mjs      INS-*
        ├── repo.mjs          REP-*, EXC-*, DEBT-*
        └── work.mjs          WRK-* (F6)

tests/validator/              node:test, outside the plugin, so no laptop downloads it
└── fixtures/                 a small core-like tree, an "Acme" instance and an "Acme" repository, all clean
```

**How a run flows:**
1. The runner parses its options and detects the scopes (spec, "How it is invoked").
2. It reads the files each scope needs, and asks git for the files it tracks and for the base versions (`git show <base>:<path>`).
3. The reader turns text into data.
4. Each check turns data into findings: `{ check, file, line, message, rule }`.
5. The runner sets each finding's severity (below), sorts by file, line and check id, prints, and exits 0, 1 or 2.

**Where severity comes from.** Each check declares one of two things:
- **The rule it enforces,** such as `TO-SEC-2`. The finding takes that rule's state: a warning in `warn`, an error in `block`. Core rules take their state from the `index.json` shipped in the plugin, so a repository is judged by the core version it pins.
- **The team-os contract it protects,** such as the rule format (ADR 0021) or the amendment record (ADR 0027). Those findings are always errors.

Today every rule is in `warn`, so in an adopted repository only contract findings fail a run. A rule's findings start failing the day it is promoted.

## The checks

Each test seeds the mistake in a copy of a clean fixture and asserts that check id.

| Id | The mistake that triggers it | Criterion | Severity from |
|---|---|---|---|
| STD-00 | A standard folder with no rule blocks | AE4 | contract |
| STD-01 | An area file without the header sentence | AE7 | contract |
| STD-02 | A rule block missing a required field | AE8 | contract |
| STD-03 | A malformed id | AE8 | contract |
| STD-04 | A repeated id | AE8 | contract |
| STD-05 | A lowercase normative word outside bold, code and quotes | AE8 | contract |
| STD-06 | A SHOULD in `block` | AE8 | contract |
| STD-07 | A `block` state with no date | AE8 | contract |
| STD-08 | An `Enforced by` that is none of the four kinds | AE8 | contract |
| STD-09 | A `block` rule enforced by `to build` or `review` | AE8 | contract |
| STD-10 | A tombstone without a dated `Retired:` line | AE8 | contract |
| STD-11 | A `Varies` that names no rule of a higher level | AE9 | contract |
| STD-12 | A prefix that collides with another level | AE10 | TO-DCL-1 |
| STD-13 | An `index.json` that does not match the rule blocks | AE12 | contract |
| STD-14 | A link to a file that does not exist | AE13 | contract |
| STD-15 | A link to an anchor that does not exist | AE13 | contract |
| PLG-00 | A marketplace with no local plugin, or a local source that does not exist | AE4 | contract |
| PLG-01 | A plugin change without a higher version | AE14 | contract (ADR 0012) |
| PLG-02 | A skill `name` that differs from its folder | AE15 | contract |
| PLG-03 | A frontmatter field outside the allowed list | AE15 | contract (ADR 0005) |
| PLG-04 | `description` plus `when_to_use` over 1,536 characters | AE15 | contract |
| PLG-05 | A skill body over 500 lines | AE15 | contract |
| PLG-06 | A skill `name` that breaks the open standard's format | AE15 | contract (ADR 0005) |
| PLG-07 | A `description` over 1,024 characters | AE15 | contract (ADR 0005) |
| PLG-08 | A frontmatter that is missing, unreadable, or without `name` or `description` | AE15 | contract (ADR 0005) |
| PLG-09 | A skill with a file that names `${CLAUDE_PLUGIN_ROOT}`, and no note in its `SKILL.md` on where it points. Added after the close | ADR 0034 | contract |
| AMD-01 | A changed rule block with no new history line | AE16 | contract (ADR 0027) |
| AMD-02 | A rule block removed with no tombstone | AE17 | contract |
| AMD-03 | A tombstoned id back as a rule | AE18 | contract |
| AMD-04 | A new `Amended`, `Promoted`, `Re-frozen` or `Redacted` entry, or a new tombstone, with no `approved by` | AE19 | contract (ADR 0027) |
| AMD-05 | A new rule with no `Added` entry | AE33 | contract (ADR 0027) |
| AMD-06 | A change a machine can classify, without the entry its class needs | AE34 | contract (ADR 0027) |
| AMD-07 | An old History entry removed or rewritten, without an approved `Redacted` entry | AE34 | contract (ADR 0027) |
| INS-00 | An instance with no declarations file | AE4 | contract |
| INS-01 | A declaration section missing | AE20 | the TO-DCL rule of that section |
| INS-02 | A declaration still holding a placeholder | AE20 | the TO-DCL rule of that section |
| INS-03 | `core.lock` and the marketplace pin different commits | AE21 | contract (ADR 0024) |
| INS-04 | The core depended on with a version range | AE21 | contract (ADR 0024) |
| INS-05 | Production systems declared, and no complete runbook | AE22 | TO-DCL-6 |
| INS-06 | A runbook with no «Commands that touch production» section, a section with no pattern, or an entry without its two examples, outside Claude Code's `Bash(…)` shape, or broad enough to match its words written as data. Added after the close | AE22 | TO-DCL-6 |
| REP-01 | The team-os block without an end, doubled, fenced, or missing a required line | AE23 | the rule of the line |
| REP-02 | The team-os block holding a placeholder or an empty value | AE23 | the rule of the line |
| REP-03 | `CLAUDE.md` whose first line is not `@AGENTS.md` | AE24 | contract (ADR 0005) |
| REP-04 | `.claude/settings.json` without `language` | AE25 | TO-DCL-2 |
| REP-05 | A `deny` rule that `adoption.json` lists, missing from the settings | AE25 | TO-SEC-2 |
| REP-06 | No `REVIEW.md` | AE26 | TO-DCL-10 |
| REP-07 | A personal file that git, without a person's excludes, would not ignore | AE26 | TO-SEC-1 |
| REP-08 | A managed file, other than `CLAUDE.md`, that drifted from its recorded hash or is gone | AE27 | always a warning |
| REP-09 | `adoption.json` missing, unreadable, or without a non-empty `company.deny` | AE25 | contract (ADR 0026) |
| REP-10 | `adoption.json` without `company.sharedBranches` or `company.production`. Added after the close | AE25 | warning |
| EXC-01 | An exception marker without its reason, decision or date | AE28 | contract |
| EXC-02 | A marker that names an id that does not exist | AE28 | contract |
| EXC-03 | A marker of a project rule missing from that rule's **Exceptions** | AE28 | contract |
| EXC-04 | A project rule's listed exception with no marker | AE28 | contract |
| EXC-05 | An exception past its `until` date, or with a malformed one | AE28 | contract |
| DEBT-01 | A debt file with more entries than at the base | AE29 | contract |
| DEBT-02 | A debt entry past its `until` date, or with a malformed one | AE29 | contract |
| DEBT-03 | A debt file whose count differs from its project rule's **Debt**, or that names no known rule | AE29 | contract |

The instance checks INS-01, INS-02 and INS-05 take the state of the TO-DCL rule each finding names. A file with no rule block and at least one `## TO-DCL-<n>` section is a declarations file, not an area ([F4 plan](phases/F4-instance/PLAN.md)).

F6 adds its checks when it is planned.

## Patterns used, and why

| Pattern | Where | Why it fits |
|---|---|---|
| Functional core, imperative shell | The reader and checks are pure; only the runner touches files, git and the clock | The mod can reuse the reader, and tests need no file system mocks |
| Check registry with stable ids | Each module exports its checks with their ids | Tests assert one id per seeded mistake, and an id can be searched for |
| Clock injection | `--today` | Expiry checks are repeatable (TO-TST-7) |
| Golden fixtures plus seeded mutations | `tests/validator/` | One clean tree, and one mutation per check, as TO-TST-2 asks of every guard |

## Data and contracts

**The finding.** `{ check, file, line, message, rule }`, plus a severity the runner adds. Owner: the runner. Ordering: file, line, check id.

**The output.**
- **Text, one problem per line:** `file:line: error|warning <check id> message`.
- **Inside GitHub Actions:** the same, plus annotations for the first 10 errors and the first 10 warnings, because GitHub keeps at most 10 of each per step. The full list goes to the job summary.
- **`--format json`:** the findings as an array, for tools.
- **The last line:** the counts and the elapsed time.
- **Exit codes:** 0 clean, 1 problems, 2 a broken run.

**`index.json`.** One per standard folder, next to the area files. Owner: the validator, with `--write-index`. Rules sorted by id, two-space indentation, a final newline. It is compared after parsing, so formatting alone is not a difference.

**`.team-os/adoption.json` gains two fields,** written by `adopt-repo`:
- `company.prefix`, for STD-12;
- `company.deny`, the `deny` rules the company declares, for REP-05.

So an adopted repository carries, at adoption, the company facts its checks need, and the validator makes no network call. The format lives in `adopt-repo/references/repo-files.md`, which F5 updates.

**`Retired` history lines name who approved.** Today `classes.md` writes "Retired YYYY-MM-DD (<decision>). <why>." Since the owner approves a retirement, F3 adds ", approved by <who>" so AMD-04 can check it. Exceptions already carry `decision=`. A looser variant cannot be told from a stricter one by a machine, so it stays with review.

## Distribution

**In this repository.**
- CI runs the validator on Linux and Windows, with the full history so the base exists.
- pre-commit runs it as a local hook.

**In a company repository** ([research §1 and §2](research.md)):
- **pre-commit.** The core gets two files at its root:
  - `package.json`, with no dependencies and a `bin` that points to `plugins/team-os/scripts/validate.mjs`;
  - `.pre-commit-hooks.yaml`, with `language: node`, an exact Node 24 `language_version`, `pass_filenames: false` and `always_run: true`.

  The repository adds the hook pinned to the commit its instance pins. The first run downloads Node, which took about a minute and a half on Windows.
- **CI.** The core gets a reusable workflow, `.github/workflows/team-os-validate.yml`. It:
  - checks out the calling repository with its full history;
  - checks out the core at `job.workflow_sha`;
  - sets up Node;
  - runs the validator, with read-only permissions.

  The repository calls it in four lines, pinned to the same commit as `core.lock`:

  ```yaml
  jobs:
    team-os:
      uses: Danielrp551/team-os/.github/workflows/team-os-validate.yml@<the sha in core.lock>
  ```

`adopt-repo` writes both, and the update pull request of the instance moves the pin forward in every repository.

## Rollout and rollback

- **F1 to F3 roll out on this repository first.** The checker in the maintainer's scratchpad is retired once F1 runs in CI and in pre-commit.
- **F4 and F5 roll out on fixtures, then on the first company instance.**
- **Rollback:** revert the commit. CI and pre-commit go back to the checks they had.

## Risks

| Risk | Impact | Mitigation |
|---|---|---|
| A false positive blocks commits in a company repository | People skip the hook, or stop trusting it | Only contract findings fail a run while every rule is in `warn`. Each check is mutation-tested and run on the real tree before release |
| Parsing markdown with regular expressions breaks on an unusual layout | A missed or a wrong finding | The formats are ours and fixed in templates. The fixtures copy the real templates |
| Windows paths and line endings | A different result on Windows | CI runs the tests on Windows too, and hashes normalize line endings |
| A shallow clone in CI has no base | The checks that need a base are skipped | The workflow fetches the base, and a skipped check is printed, never silent |
