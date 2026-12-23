// The INS checks: a company instance's declarations, core.lock and incident runbook.
// Each check is { id, scope, criterion, severityFrom, run(context) } and returns findings.
// severityFrom "finding" means each finding takes the state of the rule it names.
// Check ids and what triggers them: docs/initiatives/validator/phases/F4-instance/PLAN.md.

import path from "node:path";
import { parseId } from "../../lib/rules.mjs";
import { placeholderLines, parseDeclarations, parseLock, repoSlug, runbookPath } from "../../lib/declarations.mjs";
import { productionProblems } from "../../lib/production.mjs";

export const DECLARATIONS = "plugin/standard/declarations.md";
const LOCK = "core.lock";
const MARKET = ".claude-plugin/marketplace.json";
const finding = (check, file, line, message, rule = null) => ({ check, file, line, message, rule });

/** Everything the INS checks read, computed once per run. */
function instance(ctx) {
  if (ctx._instance !== undefined) return ctx._instance;
  if (!ctx.isInstance) return (ctx._instance = null);
  const hasDeclarations = ctx.exists(DECLARATIONS);
  const text = hasDeclarations ? ctx.text(DECLARATIONS) : "";
  const parsed = parseDeclarations(text);
  const template = ctx.declarationsTemplate ? parseDeclarations(ctx.declarationsTemplate) : { sections: [] };
  const dcl = [...ctx.coreRules.values()].filter((r) => {
    const id = parseId(r.id);
    return id && id.prefix === "TO" && id.area === "DCL";
  });
  const required = dcl.filter((r) => /every company instance(?! with)/.test(r.appliesTo || ""));
  return (ctx._instance = { hasDeclarations, text, parsed, template, dcl, required });
}

const INS00 = {
  id: "INS-00",
  scope: "instance",
  criterion: "AE4",
  severityFrom: "contract",
  run(ctx) {
    const i = instance(ctx);
    if (!i || i.hasDeclarations) return [];
    return [finding("INS-00", ctx.exists(LOCK) ? LOCK : MARKET, 1, `the instance has no ${DECLARATIONS}, so no declaration was checked`)];
  },
};

const INS01 = {
  id: "INS-01",
  scope: "instance",
  criterion: "AE20",
  severityFrom: "finding",
  run(ctx) {
    const i = instance(ctx);
    if (!i || !i.hasDeclarations) return [];
    const present = new Set(i.parsed.sections.map((s) => s.id));
    return i.required
      .filter((r) => !present.has(r.id))
      .map((r) => finding("INS-01", DECLARATIONS, 1, `the declaration ${r.id} · ${r.title} has no section`, r.id));
  },
};

const INS02 = {
  id: "INS-02",
  scope: "instance",
  criterion: "AE20",
  severityFrom: "finding",
  run(ctx) {
    const i = instance(ctx);
    if (!i || !i.hasDeclarations) return [];
    const out = [];
    const known = new Set(i.dcl.map((r) => r.id));
    const sections = i.parsed.sections;
    const sectionAt = (line) => [...sections].reverse().find((s) => s.line <= line);
    for (const line of placeholderLines(i.text)) {
      const s = sectionAt(line);
      const rule = s && known.has(s.id) ? s.id : "TO-DCL-1";
      out.push(finding("INS-02", DECLARATIONS, line, "a {{placeholder}} from the template is still here", rule));
    }
    const seen = new Set();
    for (const s of sections) {
      if (seen.has(s.id)) {
        out.push(finding("INS-02", DECLARATIONS, s.line, `the section ${s.id} is repeated`, known.has(s.id) ? s.id : "TO-DCL-1"));
        continue;
      }
      seen.add(s.id);
      if (!known.has(s.id)) {
        out.push(finding("INS-02", DECLARATIONS, s.line, `${s.id} is not a declaration of the core`, "TO-DCL-1"));
        continue;
      }
      const expected = (i.template.sections.find((t) => t.id === s.id) || { fields: [] }).fields.map((f) => f.name);
      const names = new Set(s.fields.map((f) => f.name));
      for (const name of expected) {
        if (!names.has(name)) out.push(finding("INS-02", DECLARATIONS, s.line, `${s.id} lacks the field "${name}"`, s.id));
      }
      for (const f of s.fields) {
        if (!f.value) out.push(finding("INS-02", DECLARATIONS, f.line, `${s.id}: the field "${f.name}" is empty; write "none" if it does not apply`, s.id));
      }
    }
    return out;
  },
};

const isSha = (v) => /^[0-9a-f]{40}$/i.test(v || "");

const INS03 = {
  id: "INS-03",
  scope: "instance",
  criterion: "AE21",
  severityFrom: "contract",
  run(ctx) {
    if (!ctx.isInstance) return [];
    const out = [];
    const market = ctx.marketplace;
    const marketText = market ? ctx.text(MARKET) : "";
    const cores = market && Array.isArray(market.plugins) ? market.plugins.filter((p) => p && p.name === "team-os") : [];
    const lineOfCore = (n = 0) => {
      let at = -1;
      for (let k = 0; k <= n; k++) at = marketText.indexOf('"team-os"', at + 1);
      return at < 0 ? 1 : marketText.slice(0, at).split("\n").length;
    };
    if (!ctx.exists(LOCK)) {
      return [finding("INS-03", MARKET, 1, "the marketplace pins the core, but core.lock is missing")];
    }
    const lock = parseLock(ctx.text(LOCK));
    for (const r of lock.repeated) out.push(finding("INS-03", LOCK, r.line, `core.lock repeats the key "${r.key}"`));
    for (const key of ["repository", "path", "sha", "version"]) {
      if (!lock.keys.has(key) || !lock.keys.get(key).value) out.push(finding("INS-03", LOCK, 1, `core.lock lacks "${key}"`));
    }
    const sha = lock.keys.get("sha");
    const shaOk = sha && isSha(sha.value);
    if (sha && sha.value && !shaOk) out.push(finding("INS-03", LOCK, sha.line, `core.lock's sha "${sha.value}" is not a full 40-character commit`));

    if (!market) {
      out.push(finding("INS-03", LOCK, 1, "core.lock exists, but there is no marketplace that pins the core"));
      return out;
    }
    if (cores.length === 0) {
      out.push(finding("INS-03", MARKET, 1, "the marketplace lists no team-os entry"));
      return out;
    }
    if (cores.length > 1) out.push(finding("INS-03", MARKET, lineOfCore(1), "the marketplace lists team-os more than once"));
    const entry = cores[0];
    const src = entry.source;
    if (!src || typeof src !== "object" || src.source !== "git-subdir" || !isSha(src.sha)) {
      out.push(finding("INS-03", MARKET, lineOfCore(0), "the team-os entry is not a git-subdir source pinned by a full sha"));
      return out;
    }
    if (shaOk && sha.value.toLowerCase() !== src.sha.toLowerCase()) {
      out.push(finding("INS-03", LOCK, sha.line, `core.lock pins ${sha.value.slice(0, 7)}, the marketplace pins ${src.sha.slice(0, 7)}`));
    }
    const repo = lock.keys.get("repository");
    if (repo && repo.value && repoSlug(repo.value) !== repoSlug(src.url)) {
      out.push(finding("INS-03", LOCK, repo.line, `core.lock names the repository ${repo.value}, the marketplace ${src.url}`));
    }
    const p = lock.keys.get("path");
    const norm = (v) => String(v || "").replace(/^\.\//, "").replace(/\/$/, "");
    if (p && p.value && norm(p.value) !== norm(src.path)) {
      out.push(finding("INS-03", LOCK, p.line, `core.lock names the path ${p.value}, the marketplace ${src.path}`));
    }
    return out;
  },
};

/** Lines of `{ "name": "team-os…", … "version" … }` objects in a JSON text. */
function rangedCoreDependencies(text) {
  const out = [];
  for (const m of text.matchAll(/\{[^{}]*"name"\s*:\s*"team-os(?:@[^"]*)?"[^{}]*\}/g)) {
    if (/"version"\s*:/.test(m[0])) out.push(text.slice(0, m.index).split("\n").length);
  }
  return out;
}

const INS04 = {
  id: "INS-04",
  scope: "instance",
  criterion: "AE21",
  severityFrom: "contract",
  run(ctx) {
    if (!ctx.isInstance) return [];
    const out = [];
    for (const p of ctx.plugins) {
      const manifest = `${p.dir}/.claude-plugin/plugin.json`;
      if (!p.exists || !ctx.exists(manifest)) continue;
      for (const line of rangedCoreDependencies(ctx.text(manifest))) {
        out.push(finding("INS-04", manifest, line, `${p.name} depends on team-os with a version; depend on it by name, so the pinned sha is what installs`));
      }
    }
    if (ctx.marketplace) {
      for (const line of rangedCoreDependencies(ctx.text(MARKET))) {
        out.push(finding("INS-04", MARKET, line, "a marketplace entry depends on team-os with a version; depend on it by name"));
      }
    }
    return out;
  },
};

const INS05 = {
  id: "INS-05",
  scope: "instance",
  criterion: "AE22",
  severityFrom: "TO-DCL-6",
  run(ctx) {
    const i = instance(ctx);
    if (!i || !i.hasDeclarations) return [];
    const s = i.parsed.sections.find((x) => x.id === "TO-DCL-6");
    const field = s && s.fields.find((f) => f.name === "Incident runbook");
    if (!field || !field.value) return [];
    const r = runbookPath(field.value);
    if (r.kind !== "path") return [];
    const rel = r.link ? path.posix.join(path.posix.dirname(DECLARATIONS), r.path) : r.path;
    const target = path.posix.normalize(rel).replace(/\/$/, "");
    if (target.startsWith("..") || path.posix.isAbsolute(r.path)) {
      return [finding("INS-05", DECLARATIONS, field.line, `the runbook ${r.path} is outside the instance`, "TO-DCL-6")];
    }
    if (!ctx.exists(target)) return [finding("INS-05", DECLARATIONS, field.line, `the runbook ${target} does not exist`, "TO-DCL-6")];
    if (ctx.isDir(target)) return [finding("INS-05", DECLARATIONS, field.line, `the runbook ${target} is a folder, not a file`, "TO-DCL-6")];
    return placeholderLines(ctx.text(target)).map((line) => finding("INS-05", target, line, "a {{placeholder}} from the runbook template is still here", "TO-DCL-6"));
  },
};

/** The runbook's path inside the instance, as INS-05 resolves it, or null when INS-05 reports it. */
function runbookFile(ctx, i) {
  const s = i.parsed.sections.find((x) => x.id === "TO-DCL-6");
  const field = s && s.fields.find((f) => f.name === "Incident runbook");
  if (!field || !field.value) return null;
  const r = runbookPath(field.value);
  if (r.kind !== "path") return null;
  const rel = r.link ? path.posix.join(path.posix.dirname(DECLARATIONS), r.path) : r.path;
  const target = path.posix.normalize(rel).replace(/\/$/, "");
  if (target.startsWith("..") || path.posix.isAbsolute(r.path) || !ctx.exists(target) || ctx.isDir(target)) return null;
  return target;
}

// The runbook's production patterns, which the hooks ask about (hooks F3, AE16): each in Claude Code's
// Bash(…) shape, with an example it must match and one it must not, that answer right.
const INS06 = {
  id: "INS-06",
  scope: "instance",
  criterion: "AE22",
  severityFrom: "finding",
  run(ctx) {
    const i = instance(ctx);
    if (!i || !i.hasDeclarations) return [];
    const target = runbookFile(ctx, i);
    if (!target) return [];
    const lines = ctx.text(target).replace(/\r\n?/g, "\n").split("\n");
    const head = lines.findIndex((l) => /^##\s+Commands that touch production\s*$/.test(l));
    if (head < 0) return [finding("INS-06", target, 1, "the runbook has no «Commands that touch production» section, so the hooks guard no production command", "TO-DCL-6")];
    const out = [];
    let items = 0;
    let fenced = false;
    for (let k = head + 1; k < lines.length; k++) {
      const l = lines[k];
      if (/^\s*(```|~~~)/.test(l)) { fenced = !fenced; continue; }
      if (fenced) continue;
      if (/^#{1,2}\s/.test(l)) break;
      if (!/^\s*([-*]|\d+[.)])\s/.test(l) || l.includes("{{")) continue;
      // an item may go on over the indented lines after it
      let item = l;
      while (k + 1 < lines.length && /^\s{2,}\S/.test(lines[k + 1]) && !/^\s*([-*]|\d+[.)])\s/.test(lines[k + 1])) item += ` ${lines[k + 1].trim()}`, k++;
      items++;
      for (const why of productionProblems(item)) out.push(finding("INS-06", target, lines.indexOf(l) + 1, why, "TO-DCL-6"));
    }
    if (!items) out.push(finding("INS-06", target, head + 1, "the section lists no production pattern, so the hooks guard no production command", "TO-DCL-6"));
    return out;
  },
};

export const checks = [INS00, INS01, INS02, INS03, INS04, INS05, INS06];
