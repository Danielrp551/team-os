# How to build a company instance on a public core, and keep it current

**Date:** 2026-12-21.

**Method.** A research subagent read the sources raw, on 2026-12-21, and ran Claude Code 2.1.353 in an isolated configuration directory, against a local git repository. The browser rung was not needed. The maintainer's session re-checked the `git-subdir` fields in the marketplace reference and the 2.1.348 entry of the Claude Code changelog.

**Legend:** [F] fact from the source · [T] observed in the test run · [I] interpretation.

## Claude Code mechanics

All from `code.claude.com/docs/en/`, read raw.

- **`plugins/marketplace-reference`**
  - [F] `git-subdir` takes `url` (a full git URL or `owner/repo`), `path`, `ref` and `sha`.
  - [F] With both `ref` and `sha`, Claude Code checks out the `sha`, and installation succeeds even if the `ref` was deleted.
  - [F] Only the subdirectory is installed, with a sparse checkout.
- **`plugins/loading`**
  - [F] A plugin's version comes first from its `plugin.json`, then from the marketplace entry. Without either, it is derived from the commit.
  - [F] Third-party marketplaces do not update automatically by default. `autoUpdate` goes next to `source` in `extraKnownMarketplaces`, or is toggled in `/plugin`.
- **`plugins/dependencies`**
  - [F] Dependencies are declared as a name, `name@marketplace`, or an object with `name`, `version` and `marketplace`.
  - [F] A version range is resolved against release tags named `<plugin>--v<version>`.
  - [F] A dependency from another marketplace installs only if the root marketplace lists that marketplace in `allowCrossMarketplaceDependenciesOn`.
  - [F] A plugin that holds only a `dependencies` array is a valid bundle for a team.
  - [F] An update installs newly added dependencies from version 2.1.319.
- **`plugins/host-marketplace`**
  - [F] Claude Code runs `git` on the person's machine, without prompts, and has no token of its own.
  - [F] `gh auth login` plus `gh auth setup-git` works. A `GITHUB_TOKEN` alone does not authenticate.
  - [F] In the background, a credential helper that would need to ask fails silently.
  - [F] A fixed `version` means new commits reach nobody until the string changes.
- **`plugins/org` and `plugins/install`.** [F] `enabledPlugins` in a project's settings does not install anything, and an untrusted folder ignores the marketplace without a message.
- **Claude Code changelog**
  - [F] 2.1.69 added `git-subdir`.
  - [F] 2.1.288 fixed it on git older than 2.39.
  - [F] 2.1.348 fixed private repositories on macOS when git keeps the HTTPS login in the keychain.
- **Test run**
  - [T] With `"dependencies": ["team-os"]` and the core listed by `git-subdir` and `sha`, the install brought the core at the pinned `sha`.
  - [T] With `{"name": "team-os", "version": "^0.1"}`, the install failed without release tags. With a tag, it installed the tagged commit, not the pinned `sha`.

## Keeping a generated project current

- **Copier** (raw documentation)
  - [F] `copier update` regenerates the project with the old template version, diffs it against the project, moves to the new version and reapplies the diff.
  - [F] The answers file records the template's commit.
  - [F] `copier check-update` reports a newer release.
- **cruft** (raw README)
  - [F] `.cruft.json` records the template's commit.
  - [F] `cruft check` fails in CI when the project is behind, and the README shows a weekly workflow that opens a pull request.
- **Cookiecutter.** [F] It does not update a generated project.

## Company layers on a shared base

- **GitHub Spec Kit** (raw documentation)
  - [F] Presets stack by priority, with an organization's own catalog.
  - [F] An upgrade uses a manifest to avoid overwriting files the user edited.
- **Agent OS** (raw repository). [F] Profiles inherit from one another. Installing copies the standards into the project, and reinstalling overwrites them after confirmation.
- **Backstage Software Templates** (raw documentation)
  - [F] They create a repository from a template.
  - [F] No mechanism to propagate template changes was found in the pages read.

## What this changes for team-os

- [I] Reference the core by `sha` and never copy it, as Copier and cruft record a commit and the brain's copied plugin drifts.
- [I] Depend on `team-os` without a version range, because of the test run.
- [I] Bundles by role, as the dependencies page shows for teams. Add a bundle with everything.
- [I] Record the pin in `core.lock`, and check for updates in CI, as cruft does.

## Not verified

- The minimum version for `dependencies` and for `allowCrossMarketplaceDependenciesOn`.
- Whether `extraKnownMarketplaces` with `enabledPlugins` in user settings installs on its own, without managed settings.
- A background update of a real private repository. The test used a local `file://` repository.
- A dependency from another marketplace with the allowlist set.
