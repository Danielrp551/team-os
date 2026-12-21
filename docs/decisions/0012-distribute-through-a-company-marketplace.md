# 0012. Distribute through a company marketplace with one user-scope install

- **Status:** accepted
- **Date:** 2026-12-20
- **Decider:** Daniel Rivas Pareja

## Context

The first adopting company has about a dozen engineers, each on their own laptop. It has no Claude Team or Enterprise plan yet and will have one later. Its repositories are private, on GitHub Free.

The Claude Code documentation, consulted 2026-12-20, says:

**Registration and installation**
- A project's `.claude/settings.json` can declare `extraKnownMarketplaces` and `enabledPlugins`. The marketplace is registered only after the person accepts the folder's trust dialog.
- `enabledPlugins` "doesn't install the plugin": each person still runs an install command (`plugins/org.md`).
- A plugin installed at project scope has to be installed again "in each of your clones". `--scope user` covers every project on the machine (`plugins/loading.md`).
- A plugin's dependencies install with it from v2.1.319, and a bundle plugin can install a whole set (`plugins/dependencies.md`).

**Private repositories**
- Claude Code uses the git credential the machine already stores, and never prompts.
- A token in the environment works only through a credential helper, such as `gh auth setup-git`.
- If the helper would need to prompt, the background update fails silently (`plugins/host-marketplace.md`).

**Updates**
- Auto-update is off by default for marketplaces that are not Anthropic's. It turns on with `autoUpdate` on the marketplace entry in a settings file, or with the toggle in `/plugin`.
- It runs up to ten minutes after the first message of a session (`plugins/loading.md`).
- A plugin with a fixed `version` updates only when that string changes (`plugins/manifest-reference.md`).

**With a Claude Team or Enterprise plan**
- Server-managed settings require one of those plans (`server-managed-settings.md`).
- From there, a managed `enabledPlugins` can force or block a plugin (`plugins/org.md`).

## Decision

**One-time setup per person**
1. **Prerequisites:** Claude Code v2.1.319 or later, and a stored git credential for the company organization (`gh auth login` and `gh auth setup-git`).
2. **Open any adopting repository** and accept the trust dialog. Its `.claude/settings.json` registers the company marketplace, with `autoUpdate: true`.
3. **Install:** `claude plugin install <company>@<company>-team-os --scope user`. The core installs with it as a dependency.

**How a new person finds out**
- The `AGENTS.md` block in each repository tells the agent to point the person to that command when the `team-os` skills are missing from the session.

**Scope of the hooks**
- Hooks act only in repositories that adopted team-os, except the secrets hook, which is useful everywhere.

**Updates**
1. The core releases a version.
2. The instance updates the pinned commit and its own plugin version through a pull request.
3. Machines pick it up on their own.
4. The validator fails when the plugin changes without a version bump.

**Other agents**
- People on other agents get the `AGENTS.md` block from the repository, and the same CI.

**With Enterprise**
- The plugin is forced from server-managed settings, and step 3 disappears.

## Alternatives considered

### Project-scope installs
Why not: about 20 installs per person, repeated for every new clone.

### Copy `.claude/` with skills and hooks into every repository
Why not: every repository freezes at the version it copied. empresa-os rejected this for the same reason.

### File-based managed settings on every laptop now
Why not now: it needs administrator rights on every machine, one by one. It makes sense from the server once Enterprise arrives.

## Consequences

- **Good:**
  - One command per person.
  - Updates arrive without anyone remembering.
  - Moving to Enterprise is a configuration change, not a redesign.
- **Bad:**
  - The plugin is active outside the company's repositories too, so hooks must check where they run. People with personal projects can turn it off per folder with `.claude/settings.local.json`.
  - It is not verified that `autoUpdate` declared in a project's settings is honored, so setup also includes turning on the toggle in `/plugin`.
- **Ordering constraint:** while this repository is private, no company machine can fetch the core, because they have no credential for the author's account. Either the core is published first, or the instance ships a temporary copy until it is. For local testing, `--plugin-dir` loads the plugin from disk.
- **Cost:** the validator runs in GitHub Actions. GitHub Free organizations include USD 12 per month of compute (GitHub plans page, consulted 2026-12-20), and the validator should take seconds; this is not measured yet.

## How we will know it was wrong

People run old versions for weeks because updates fail silently, or new people go days without the plugin despite the `AGENTS.md` hint.
