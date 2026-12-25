// The PLG checks: the plugins a marketplace lists, their version, and their skills.
// Each check is { id, scope, criterion, severityFrom, run(context) } and returns findings
// { check, file, line, message, rule }. The runner adds the severity.
// Check ids and what triggers them: docs/initiatives/validator/phases/F2-plugin/PLAN.md.
// PLG-09, the note on the plugin root for agents other than Claude Code: ADR 0034.

import { parseFrontmatter } from "../../lib/frontmatter.mjs";

const finding = (check, file, line, message) => ({ check, file, line, message, rule: null });

export const ALLOWED_FIELDS = ["name", "description", "license", "compatibility", "metadata", "allowed-tools", "when_to_use"];
const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** The variable only Claude Code fills in. Codex and OpenCode pass it to the model as it is (ADR 0034). */
export const PLUGIN_ROOT = "${CLAUDE_PLUGIN_ROOT}";
/** The line every SKILL.md carries when its skill names the plugin root, so any agent can resolve it. */
export const PLUGIN_ROOT_NOTE = "> Paths that start with `${CLAUDE_PLUGIN_ROOT}` are in this skill's plugin. If that name reached you as it is, it means the folder two levels above the one that holds this file.";
const length = (s) => [...String(s)].length;

const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*)(?:\.(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*))*))?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;

/** Parses a semantic version, or returns null. */
export function parseSemver(v) {
  const m = typeof v === "string" && v.match(SEMVER);
  return m ? { major: +m[1], minor: +m[2], patch: +m[3], pre: m[4] ? m[4].split(".") : [] } : null;
}

/** Compares two semantic versions as semver 2.0.0 does: negative, zero or positive. */
export function compareSemver(a, b) {
  const x = parseSemver(a);
  const y = parseSemver(b);
  for (const k of ["major", "minor", "patch"]) if (x[k] !== y[k]) return x[k] - y[k];
  if (!x.pre.length || !y.pre.length) return y.pre.length - x.pre.length;
  for (let i = 0; i < Math.max(x.pre.length, y.pre.length); i++) {
    const p = x.pre[i];
    const q = y.pre[i];
    if (p === undefined) return -1;
    if (q === undefined) return 1;
    const pn = /^\d+$/.test(p);
    const qn = /^\d+$/.test(q);
    if (pn && qn && +p !== +q) return +p - +q;
    if (pn !== qn) return pn ? -1 : 1;
    if (!pn && p !== q) return p < q ? -1 : 1;
  }
  return 0;
}

/** The skill files of every local plugin, parsed once. */
function* eachSkill(ctx) {
  for (const p of ctx.plugins) {
    if (!p.exists) continue;
    for (const s of p.skills) yield { plugin: p, skill: s };
  }
}

/** Skills whose frontmatter was read and has a name and a description. */
function* readableSkills(ctx) {
  for (const { plugin, skill } of eachSkill(ctx)) {
    const fm = skill.frontmatter;
    if (!fm.ok) continue;
    const name = fm.fields.get("name");
    const description = fm.fields.get("description");
    if (!name || typeof name.value !== "string" || !name.value) continue;
    if (!description || typeof description.value !== "string" || !description.value) continue;
    yield { plugin, skill, fm, name, description };
  }
}

const PLG00 = {
  id: "PLG-00",
  scope: "plugin",
  criterion: "AE4",
  severityFrom: "contract",
  run(ctx) {
    if (!ctx.marketplace) return [];
    const out = [];
    for (const p of ctx.plugins) {
      if (p.outside) out.push(finding("PLG-00", ".claude-plugin/marketplace.json", p.line, `the plugin ${p.name} has the source ${p.source}, which leaves the repository`));
      else if (!p.exists) out.push(finding("PLG-00", ".claude-plugin/marketplace.json", p.line, `the plugin ${p.name} has the source ${p.source}, which does not exist`));
    }
    if (!ctx.plugins.some((p) => p.exists)) {
      out.push(finding("PLG-00", ".claude-plugin/marketplace.json", 1, "the marketplace lists no local plugin, so nothing was checked"));
    }
    return out;
  },
};

const PLG01 = {
  id: "PLG-01",
  scope: "plugin",
  criterion: "AE14",
  severityFrom: "contract",
  needsBase: true,
  run(ctx) {
    const out = [];
    for (const p of ctx.plugins) {
      if (!p.exists) continue;
      const file = `${p.dir}/.claude-plugin/plugin.json`;
      if (!parseSemver(p.version)) {
        out.push(finding("PLG-01", file, p.versionLine, p.version === null ? `the plugin ${p.name} has no version` : `the plugin ${p.name} has the version "${p.version}", which is not a semantic version`));
        continue;
      }
      if (!ctx.base) continue;
      const changed = [...ctx.base.changed].filter((f) => f.startsWith(p.dir + "/"));
      if (!changed.length) continue;
      const before = ctx.base.show(file);
      if (before === null) continue;
      let baseVersion;
      try {
        baseVersion = JSON.parse(before).version;
      } catch {
        continue;
      }
      if (!parseSemver(baseVersion)) continue;
      if (compareSemver(p.version, baseVersion) <= 0) {
        const example = changed.slice(0, 2).join(", ");
        out.push(finding("PLG-01", file, p.versionLine, `the plugin ${p.name} changed since ${ctx.base.ref} (${changed.length} files, such as ${example}), but its version ${p.version} is not higher than ${baseVersion}`));
      }
    }
    return out;
  },
};

const PLG02 = {
  id: "PLG-02",
  scope: "plugin",
  criterion: "AE15",
  severityFrom: "contract",
  run(ctx) {
    const out = [];
    for (const { skill, name } of readableSkills(ctx)) {
      if (name.value !== skill.folder) out.push(finding("PLG-02", skill.path, name.line, `the skill is named "${name.value}", but its folder is "${skill.folder}"`));
    }
    return out;
  },
};

const PLG03 = {
  id: "PLG-03",
  scope: "plugin",
  criterion: "AE15",
  severityFrom: "contract",
  run(ctx) {
    const out = [];
    for (const { skill, fm } of readableSkills(ctx)) {
      for (const [key, f] of fm.fields) {
        if (!ALLOWED_FIELDS.includes(key)) out.push(finding("PLG-03", skill.path, f.line, `the field "${key}" is not in the open standard, and no decision allows it`));
      }
    }
    return out;
  },
};

const PLG04 = {
  id: "PLG-04",
  scope: "plugin",
  criterion: "AE15",
  severityFrom: "contract",
  run(ctx) {
    const out = [];
    for (const { skill, fm, description } of readableSkills(ctx)) {
      const when = fm.fields.get("when_to_use");
      const total = length(description.value) + (when && typeof when.value === "string" ? length(when.value) : 0);
      if (total > 1536) out.push(finding("PLG-04", skill.path, description.line, `description and when_to_use hold ${total} characters; the listing keeps 1,536`));
    }
    return out;
  },
};

const PLG05 = {
  id: "PLG-05",
  scope: "plugin",
  criterion: "AE15",
  severityFrom: "contract",
  run(ctx) {
    const out = [];
    for (const { skill, fm } of readableSkills(ctx)) {
      if (fm.bodyLines > 500) out.push(finding("PLG-05", skill.path, fm.bodyStart, `the body has ${fm.bodyLines} lines; move detail to references/ to stay under 500`));
    }
    return out;
  },
};

const PLG06 = {
  id: "PLG-06",
  scope: "plugin",
  criterion: "AE15",
  severityFrom: "contract",
  run(ctx) {
    const out = [];
    for (const { skill, name } of readableSkills(ctx)) {
      if (length(name.value) > 64 || !NAME.test(name.value)) {
        out.push(finding("PLG-06", skill.path, name.line, `the name "${name.value}" is not 1 to 64 characters of a-z, 0-9 and single hyphens`));
      }
    }
    return out;
  },
};

const PLG07 = {
  id: "PLG-07",
  scope: "plugin",
  criterion: "AE15",
  severityFrom: "contract",
  run(ctx) {
    const out = [];
    for (const { skill, description } of readableSkills(ctx)) {
      const n = length(description.value);
      if (n > 1024) out.push(finding("PLG-07", skill.path, description.line, `the description holds ${n} characters; the open standard allows 1,024`));
    }
    return out;
  },
};

const PLG08 = {
  id: "PLG-08",
  scope: "plugin",
  criterion: "AE15",
  severityFrom: "contract",
  run(ctx) {
    const out = [];
    for (const { skill } of eachSkill(ctx)) {
      const fm = skill.frontmatter;
      if (!fm.ok) {
        out.push(finding("PLG-08", skill.path, fm.line, `the frontmatter cannot be read: ${fm.reason}`));
        continue;
      }
      for (const key of ["name", "description"]) {
        const f = fm.fields.get(key);
        if (!f || typeof f.value !== "string" || !f.value) out.push(finding("PLG-08", skill.path, f ? f.line : 1, `the frontmatter has no ${key}`));
      }
    }
    return out;
  },
};

const PLG09 = {
  id: "PLG-09",
  scope: "plugin",
  criterion: "ADR 0034",
  severityFrom: "contract",
  run(ctx) {
    const out = [];
    for (const { skill, fm } of readableSkills(ctx)) {
      if (!skill.usesPluginRoot || skill.text.includes(PLUGIN_ROOT_NOTE)) continue;
      const lines = skill.text.split("\n");
      const h1 = lines.findIndex((l, i) => i + 1 >= fm.bodyStart && /^# /.test(l));
      const line = h1 === -1 ? fm.bodyStart : h1 + 1;
      out.push(finding("PLG-09", skill.path, line, `the skill names ${PLUGIN_ROOT}, which only Claude Code fills in; add this line under the title so Codex and OpenCode can resolve it: ${PLUGIN_ROOT_NOTE}`));
    }
    return out;
  },
};

export const checks = [PLG00, PLG01, PLG02, PLG03, PLG04, PLG05, PLG06, PLG07, PLG08, PLG09];

/** Reads a skill file into what the checks need. `usesPluginRoot`: some file of the skill names the plugin root. */
export function readSkill(path, folder, text, usesPluginRoot = false) {
  return { path, folder, text, usesPluginRoot, frontmatter: parseFrontmatter(text) };
}
