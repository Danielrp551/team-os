# F4 · the guards that act in every folder · Done

## Where it runs

- **On `main` since 2026-12-24:** version 0.0.40, at `ff5ec4d`, a fast-forward from `20fb76d` approved by the maintainer («si apruebo, tnemos que arpovechar el iumral grande de tokens que tneemos ahora»). CI green on all eight jobs, [run 51689010737](https://github.com/Danielrp551/team-os/actions/runs/51689010737).
- **Roll back:** revert the phase's commits. The plugin goes back to 0.0.38, F3's guards. The phase ends at 0.0.40.

## What changed in behavior

In a session with team-os, **in every folder**, adopted or not:

- **Credentials** (TO-SEC-1, D-10):
  - a command that shows a credential file runs, and the mod hides what it returns before the model reads it. Each value becomes its length, line by line; a key file is hidden whole. The model reads a note that says so, and how to go on;
  - the Read and Grep tools on such a file are hidden the same way, and a search over a folder hides the lines that come from one;
  - staging a credential file is refused, and so is writing the mask back into a file;
  - in an adopted repository, the company's deny patterns add their own files.
- **The standard** (ADR 0027, D-11, ADR 0033):
  - the first edit to a file of the standard in a conversation, in each agent loop, is refused with what to do: explain each change to the person and wait for their approval in the chat;
  - after that, edits to the standard pass, and the person sees no dialog;
  - it covers Edit, Write and NotebookEdit, and shell commands that write such a file;
  - templates with `{{placeholders}}` and test fixtures are not the standard.
- **The status line** reads `team-os: credentials and standard` outside adopted repositories.
- **Failure:** outside an adopted repository, a guard that fails lets the call pass; inside, it refuses, judged from the edited file's folder.

## Decisions taken in this phase

- **D-10:** hide the values instead of refusing to show a credential file. The maintainer asked whether refusing was more regulation than help.
- **D-11 and ADR 0033:** no dialog for the standard, after the maintainer proposed approving in the chat instead.

## The reviews

- **The plan:** 16 findings, all taken into the design, recorded in `PLAN.md`.
- **The diff:** a fresh reader fuzzed it 80,000 times with no throw, and found 12 problems. All were fixed with tests written first:
  - **values leaked through diffs and context lines:** `git diff .env` and `grep -C3 KEY .env` showed `+API_KEY=value`. The hiding is now line by line, after the first `=` or `:`, whatever the value's shape;
  - JSON lists, YAML quotes and blocks, TOML arrays, values with spaces, and a key cut before its end leaked;
  - the Grep tool over a folder was not filtered;
  - `cat .e*`, `xargs -a .env`, `find -name .env -exec cat`, `openssl -in`, `mapfile < .env`, `cat <<< "$(cat .env)"` and PowerShell's `-Path:.env` were not hidden;
  - hiding a refused command's output would have hidden its reason;
  - the model could have written the mask back into `.env`, losing the value;
  - quiet edits to the standard passed: `sed -i std/*.md`, `rm -rf std`, `sort -o`, `curl -o`, `node --eval=`, `python - <<EOF`, and .NET calls in PowerShell;
  - renderers and linters such as `glow`, `vale`, `pandoc` and `npx markdownlint-cli2` were guided;
  - **the header's pattern was cubic:** a 100,000-character line could hang a Write. It is now linear, in the validator too;
  - three tests could not fail.
- **The mutations:** 40 of 40 caught, after one more test, for a key block cut before its end.
- **What the mutation run taught:** putting the cubic pattern back hung the tests instead of failing them, and a hung test would have held a CI job for up to six hours. Each CI job now stops after 15 minutes, in this repository and in the reusable workflow that company repositories call.

## What remains

- **For F5, the maintainer's interactive check:**
  - the plugin on a real `.env` and a real key file, which the local hook keeps off the scratchpad;
  - an amendment through `amend-standard` with D-11.
- **Not tested:** that a new conversation starts the guide and the memories over. `session.start` clears them, but `claude plugin test` cannot raise a second session.
- **Accepted risk, as recorded in the plan:**
  - `python -c` or `node -e` reading a credential, and `printenv`;
  - commands for another machine, such as `docker exec … cat .env`;
  - a credential copied under another name and then shown;
  - a long-running `tail -f` whose output is kept outside the tool's result;
  - `git checkout .` and `git apply` over standard files.
