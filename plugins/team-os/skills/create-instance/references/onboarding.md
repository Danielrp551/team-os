# Onboarding one person

The person does each step on their own machine. The agent can explain each step and check the results, but never changes someone else's machine or accounts.

## Checklist

1. **Claude Code 2.1.348 or later:** `claude --version`.
   - 2.1.319 is the version from which an update installs newly added dependencies.
   - 2.1.348 also covers `git-subdir` on a private repository on macOS with the keychain.

   Both come from the Claude Code changelog, read 2026-12-21.
2. **Git access to the instance's private repository:**

   ```
   gh auth login
   gh auth setup-git
   ```

   Claude Code runs `git` without prompts. In the background, a credential helper that would need to ask fails silently, and a `GITHUB_TOKEN` alone does not authenticate (`plugins/host-marketplace`, consulted 2026-12-21).
3. **Add the marketplace and install the person's bundle,** at user scope:

   ```
   claude plugin marketplace add <org>/<company>-team-os
   claude plugin install <company>-<role>@<company>-team-os --scope user
   ```

   Their role is `all` if they work across roles, or one role, such as `data`, if not.
4. **Finish the setup by asking Claude.** In a new session, the person pastes one request, and Claude shows each change before making it. Nobody edits `~/.claude/settings.json` by hand: it can hold hundreds of entries ([ADR 0036](https://github.com/Danielrp551/team-os/blob/main/docs/decisions/0036-raise-the-skill-listing-budget-in-each-persons-settings-and-let-claude-finish-the-setup.md)). The request asks for:
   - **`"autoUpdate": true`** on the marketplace's entry in `extraKnownMarketplaces`, which `marketplace add` already wrote. Third-party marketplaces do not update on their own by default (`plugins/loading`).
   - **`"skillListingBudgetFraction": 0.02`.** The skill listing gets 1% of the context window by default, and the descriptions of the least-used skills are dropped first, a skill just installed among them. team-os alone takes about 1,874 tokens, against about 2,000 at a 200k window (`skills` and `settings`, consulted 2026-12-26).
   - **Any tool of the bundle that is also installed from another marketplace,** to uninstall that copy. Otherwise it loads twice.
   - **Whatever the company's tools need to be switched off,** such as a tool's telemetry.

   The instance's README holds the exact request.
5. **Check:** `claude plugin list` shows the bundle, the company plugin and `team-os`. A new session lists the team-os skills.
6. **Claude in Chrome,** for the research rung of the working method:
   - install the extension;
   - choose between keeping it on by default and starting `claude --chrome` when researching ([ADR 0019](https://github.com/Danielrp551/team-os/blob/main/docs/decisions/0019-climb-an-access-ladder-and-use-the-browser-for-research.md)).
7. **On Codex or OpenCode,** as well as or instead of Claude Code: after step 2, follow [`other-agents.md`](../../adopt-repo/references/other-agents.md).
   - **Codex** installs `team-os` and the company plugin from the same marketplace, by name, because it does not follow a bundle's dependencies.
   - **OpenCode** reads the skills from a clone of the core.

   The guards run only in Claude Code.
8. **Then adopt each repository** the person works on, with `adopt-repo`.

## Updating by hand

If an update is needed before the automatic refresh:

```
claude plugin marketplace update <company>-team-os
claude plugin update <company>-<role>@<company>-team-os
```

Then run `/reload-plugins`, or start a new session.
