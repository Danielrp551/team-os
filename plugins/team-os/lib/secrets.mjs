// Credential files (F4): which names hold credentials, for the guard that keeps them out of the
// conversation and out of git (TO-SEC-1). Pure: it imports nothing.
// See docs/initiatives/hooks/phases/F4-everywhere/PLAN.md.

const LOOK_ALIKE = new Set(["example", "sample", "template", "dist"]);
const KEY_FILES = new Set(["id_rsa", "id_dsa", "id_ecdsa", "id_ed25519", ".netrc", "_netrc", ".git-credentials", ".npmrc", ".pypirc"]);
// Folders whose files come from a package, not from the people who hold the credentials.
const VENDORED = new Set(["node_modules", ".venv", "venv", "site-packages", "dist-packages", "vendor"]);
// Under a secrets/ folder, source and documents are code about secrets, not secrets.
const SOURCE = /\.(ts|tsx|js|jsx|mjs|cjs|py|go|rs|java|kt|rb|cs|swift|php|md|mdx)$/i;

const parts = (p) => String(p).replace(/\\/g, "/").split("/").filter((s) => s !== "" && s !== ".");

/** A glob of a deny rule, as Claude Code writes it: `**` any folders, `*` any part of a name. */
function globToTest(glob) {
  const segs = glob.split("/").filter(Boolean);
  const one = (pat, name) => {
    const pieces = pat.split("*");
    if (pieces.length === 1) return pat === name;
    const first = pieces[0];
    const last = pieces[pieces.length - 1];
    if (name.length < first.length + last.length || !name.startsWith(first) || !name.endsWith(last)) return false;
    let at = first.length;
    for (let k = 1; k < pieces.length - 1; k++) {
      const f = name.indexOf(pieces[k], at);
      if (f < 0) return false;
      at = f + pieces[k].length;
    }
    return at <= name.length - last.length;
  };
  const walk = (si, pi, path) => {
    if (si === segs.length) return pi === path.length;
    if (segs[si] === "**") {
      if (si === segs.length - 1) return true;
      for (let k = pi; k <= path.length; k++) if (walk(si + 1, k, path)) return true;
      return false;
    }
    return pi < path.length && one(segs[si], path[pi]) && walk(si + 1, pi + 1, path);
  };
  return (rel) => walk(0, 0, parts(rel));
}

const denyPaths = (deny) => (Array.isArray(deny) ? deny : []).map((d) => (typeof d === "string" ? /^Read\(\.\/(.+)\)$/.exec(d.trim()) : null)).filter(Boolean).map((m) => m[1]);

/** The globs of a company's `Read(./…)` deny rules, for the files they name; other rules are left out. */
export function denyGlobs(deny = []) {
  return denyPaths(deny).map(globToTest);
}

/** The longest literal piece of each deny glob, for the quick reject: `**\/*.tfvars` gives `.tfvars`. */
export function denyWords(deny = []) {
  const out = [];
  for (const p of denyPaths(deny)) {
    const best = p.split(/[*/]/).filter(Boolean).sort((a, b) => b.length - a.length)[0];
    if (best && best.length > 2 && !out.includes(best.toLowerCase())) out.push(best.toLowerCase());
  }
  return out;
}

/**
 * Whether a path names a credential file: by its name and folders, or by one of the company's deny
 * globs, matched against its path from the repository root. Look-alikes always win.
 */
export function isCredential(path, globs = [], abs = null, root = null) {
  const segs = parts(path);
  const name = segs[segs.length - 1] ?? "";
  const lower = name.toLowerCase();
  if (lower.split(".").some((piece) => LOOK_ALIKE.has(piece)) || lower === "readme.md") return false;
  if (segs.slice(0, -1).some((s) => VENDORED.has(s.toLowerCase()))) return false;
  const folders = segs.slice(0, -1).map((s) => s.toLowerCase());
  if (folders.includes("secrets") && !SOURCE.test(lower)) return true;
  if (lower === ".env" || lower.startsWith(".env.") || (lower.endsWith(".env") && lower.length > 4)) return true;
  if (/\.(pem|key|p12|pfx)$/.test(lower)) return true;
  if (KEY_FILES.has(lower)) return true;
  if (lower === "credentials" && folders.includes(".aws")) return true;
  if (lower === "credentials.json" || /^service-account.*\.json$/.test(lower)) return true;
  if (globs.length && abs && root) {
    const a = String(abs).replace(/\\/g, "/");
    const r = String(root).replace(/\\/g, "/").replace(/\/$/, "");
    if (a.toLowerCase().startsWith(`${r.toLowerCase()}/`) && globs.some((g) => g(a.slice(r.length + 1)))) return true;
  }
  return false;
}

/** The names a quick reject looks for before reading anything: a credential may be named. */
export const CREDENTIAL_WORD = /\.env\b|\.(pem|key|p12|pfx)\b|\bid_(rsa|dsa|ecdsa|ed25519)\b|credentials|service-account|netrc|\.npmrc|\.pypirc|(^|[\\/\s'"])secrets[\\/]/i;

// ------------------------------------------------------------------------------------------------
// Hiding the values (D-10): what the model sees in place of a credential file's content.

const STRUCTURED = /\.(ya?ml|json|ini|toml|conf|cfg|properties)$/i;

/** How a credential file is hidden: "values" keeps its names and hides each value; "whole" hides it all. */
export function hideStyle(path) {
  const lower = (parts(path).pop() ?? "").toLowerCase();
  if (lower === ".env" || lower.startsWith(".env.") || lower.endsWith(".env")) return "values";
  if (lower === "credentials" || lower === ".npmrc" || lower === ".pypirc") return "values";
  if (STRUCTURED.test(lower)) return "values";
  return "whole";
}

/** A value as the model sees it: its length, never its text. An empty value stays empty. */
const dots = (v) => {
  const raw = v.replace(/^(["'])([\s\S]*)\1$/, "$2");
  return raw === "" ? v : `•••• (${raw.length} characters)`;
};

/** Hides every value of `NAME=value`, `"name": "value"` and `name: value`, and every key block, keeping the names. */
export function hideValues(text) {
  let t = String(text);
  t = t.replace(/-----BEGIN [A-Z0-9 ]+-----[\s\S]*?-----END [A-Z0-9 ]+-----/g, "[team-os: a key is hidden]");
  t = t.replace(/("[^"\n]+"\s*:\s*)("(?:[^"\\\n]|\\.)*")/g, (m, k, v) => k + dots(v));
  t = t.replace(/((?:^|[\s:;,{(])(?:export\s+)?[A-Za-z_][A-Za-z0-9_.-]*[ \t]*=[ \t]*)("(?:[^"\\\n]|\\.)*"|'[^'\n]*'|[^\s#;,\n]*)/g, (m, k, v) => (v === "" ? m : k + dots(v)));
  t = t.replace(/^([ \t]*[A-Za-z_][A-Za-z0-9_.-]*:[ \t]+)(?!["{[]|\/\/)(\S.*)$/gm, (m, k, v) => k + dots(v));
  return t;
}

/** Hides a whole credential file, saying how long it was. */
export function hideWhole(text) {
  const n = String(text).replace(/\n$/, "").split("\n").length;
  return `[team-os: the content of a credential file is hidden (${n} lines). Ask the person if you need something from it.]\n`;
}

/** In a search's output, hides the values of the lines that come from a credential file: `.env:1:KEY=value`. */
export function hideCredentialLines(text) {
  const s = String(text);
  if (!CREDENTIAL_WORD.test(s)) return s;
  return s
    .split("\n")
    .map((line) => {
      const drive = /^[A-Za-z]:[\\/]/.test(line) ? line.slice(0, 2) : "";
      const rest = line.slice(drive.length);
      const at = rest.indexOf(":");
      if (at <= 0) return line;
      if (!isCredential(drive + rest.slice(0, at))) return line;
      return drive + rest.slice(0, at + 1) + hideValues(rest.slice(at + 1));
    })
    .join("\n");
}

/** The note the model reads after a hidden output, so it knows what happened and how to go on. */
export const HIDDEN_NOTE =
  "\n[team-os: values of credential files are hidden (TO-SEC-1): names and lengths are shown. If you need a value, ask the person to check it.]";
