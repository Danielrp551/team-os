# F4 · the guards that act in every folder · Verification

**Level:** 1 is an automated test, 2 a measurement by a script, 3 a run of the real Claude Code, 4 the maintainer's own check in his interactive session.

**When it was written.**
- The plan and its review came before any code.
- The tests were written before the code they cover:
  - the pure modules' tests failed because the modules did not exist;
  - each review's cases failed before their fixes;
  - D-10 and D-11 changed the expected answers of the tests first, and the code after.

## Rules for the reads

- Everything ran on the maintainer's laptop or in CI. Nothing touched a company repository.
- **The real sessions:**
  - they ran in throwaway folders in the scratchpad, with `claude -p --plugin-dir plugins/team-os --model haiku`;
  - empresa-os's `proteger-secretos` hook refused to create a test `.env` or a test key file for them, and that was respected. The hiding of values was shown in a lab session with a lab mod that uses the same mechanism; the plugin's own run on credential files is left for the maintainer's interactive check (F5).
- **The replay** read this repository's corpus on the laptop. Only counts enter the repository.

## By acceptance criterion

| Criterion | How it is checked | Expected | Evidence | Level |
|---|---|---|---|---|
| AE32, D-10, hiding | `hide-values.test.mjs`, `guards-f4-review.test.mjs` «every shape», «diff, context» | Every value shape is hidden line by line: quoted, lists, spaces, diff and context prefixes, numbered lines, key blocks whole or cut | Pass | 1 |
| AE32, D-10, which commands | `guards-f4.test.mjs` «AE32, D-10», «more ways», and the review's «more shell forms» | 15 Bash forms in two folders, 5 PowerShell forms, `git show`, `git diff`, `diff`, globs, `xargs -a`, `find -exec`, `openssl -in`, redirections and here-strings: each gets a mask; a key file is hidden whole | Pass | 1 |
| AE34 | «AE34», «look-alikes win», «a program's own operand», «uses that print nothing», «a credential captured for another command» | Look-alikes, data, `source`, `--env-file`, `cp`, `grep -q`, `sed -i`, `cut -f1`, a value captured into `export` or into a `curl` header pass with no mask | Pass | 1 |
| AE33 | «AE33» | `git add` of a credential, with or without `-f`, refused under TO-SEC-1; a refused command carries no mask, so its reason stays readable | Pass | 1 |
| D-10 in the mod | `claude plugin test plugins/team-os` | `cat .env`, Read on `.env`, a key file, a search over a folder, an ordinary output | Each hidden as expected, the ordinary output untouched | 1 |
| D-10 in a session | Lab session on Claude Code 2.1.355: a lab mod hiding a value in Read and Bash results | The model receives the value hidden from both | `API_KEY=••••` in both results; the value appeared 0 times in what the model received | 3 |
| The mask is never written back | «writing the mask back» | A Write or an Edit holding `•••• (N characters)` is refused under TO-SEC-1 | Pass | 1 |
| AE17, AE18, AE36, D-11 | «AE17», «AE36, AE18», «AE18: the rest of AGENTS.md», «a template», «NotebookEdit's path, a BOM» | Header files, the project standard, `adoption.json` and the block are guided; the rest of `AGENTS.md`, templates and fixtures pass | Pass | 1 |
| AE19, AE20 | «AE19 … AE20», «more programs only read», the review's «quiet edits» and «tools that only read» | Writers, redirections, option outputs, globs, folders, inline code, heredoc code and .NET calls are guided; readers, renderers, linters and runners of them pass | Pass | 1 |
| D-11 in the mod | `claude plugin test` «D-11» | The first edit in a loop is refused with the instruction; the same and other edits, and a `sed -i`, then pass; nobody is asked; another loop is told once too | Pass | 1 |
| D-11 in a session | Real session: two edits to a standard file | The first refused with the instruction, the second passes with no dialog | As expected; the file changed only by the second edit | 3 |
| AE35 | «a failing edit guard» in the mod | Outside an adopted repository a failing guard lets a real call pass; inside it refuses | Pass | 1 |
| AE30 | «outside an adopted repository, the status line…» | `credentials and standard`, on a command a guard concerns and on one it does not | Pass | 1 |
| Never crash | The diff reviewer's fuzzing; «a file error while looking at a candidate» | 80,000 random inputs throw nothing; an unreadable candidate never refuses | Pass | 1 |
| Speed | «the header check is linear» | A 100,000-character line in under 200 ms | Pass | 1 |
| Friction and speed, after the review's fixes | `replay.mjs` on the corpus of 1,464 real commands, without and with eight invented production patterns | No false refusal; the decision within the spec (mean under 10 ms, p99 under 50 ms) | Without patterns: 0 refusals, 1 unreadable, 13 guided, all real edits to the standard made in this repository with `sed -i` and `node -e`; mean 1.49 ms, p99 9.90 ms. With them: the same, plus F3's one true refusal; mean 1.80 ms, p99 12.12 ms | 2 |
| Each check is seen to fail (TO-TST-2) | 40 mutations, each removing one check, run against the tests | Each caught | 40 of 40. One survived first, the hiding of a key block cut before its end, and got its test. Restoring the old header pattern hung the tests instead of failing them, so the mutation run now has a timeout and each CI job stops after 15 minutes | 2 |
| CI | The branch's workflow | Eight jobs green | [Run 51523072581](https://github.com/Danielrp551/team-os/actions/runs/51523072581) at 0.0.39; [run 51604009027](https://github.com/Danielrp551/team-os/actions/runs/51604009027) at 0.0.40, after the review | 2 |

## Result

**Passed** at levels 1 to 3. The plugin's own run on credential files waits for the maintainer's interactive check in F5, because the local hook keeps test credentials off the laptop.
