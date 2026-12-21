# Fleet mode: many repositories at once

Bring a set of repositories to the basic level in one pass. The work is the same as for one repository, done for each, and reviewed as a set.

## Steps

1. **List the set.** Use the company's repositories from the instance's inventory, active or not. Leave out archived ones, and any the owner excludes.
2. **Inventory each one, read-only,** at basic level: its instruction files, its settings, its `.gitignore`, its pre-commit, and a credential scan of its history.
3. **One plan for the whole set.** A table with one row per repository:

   | Repository | Has `AGENTS.md` / `CLAUDE.md` | What gets merged | Settings keys kept | History scan | Notes |
   |---|---|---|---|---|---|

   Plus the rescue map of each repository that has instructions to rescue.

   **⏸ One approval covers the plan:** the owner approves the table and the rescue maps. A repository with a credential finding leaves the batch until it is rotated.
4. **Work each repository on its own branch,** `team-os/adopt`, writing the basic files.
5. **One summary for review.**
   - Before any push, the owner sees the summary: per repository, the files written and the diff size.
   - Then, on request, any single diff.
6. **Ask once for the push and the pull requests of the whole set,** naming the repositories. Then push and open one pull request per repository.
7. **Each lead merges their repository's pull request.** Track which are merged in the summary table, in the instance's `STATUS.md`.

## Rules

- **One pull request per repository,** never a single change across many.
- **Never push to the default branch.**
- **A repository whose files diverge** in a way the plan did not foresee leaves the batch, and is adopted on its own.
- **Moving a repository from basic to full** is a later, separate adoption of that repository.
