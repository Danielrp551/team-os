// The reader of shell commands, for the subset the guards need. Pure: it imports nothing.
//
// readCommand(text, shell) returns { steps, errors }. A step is one of:
//   { kind: "run", argv, dynamic, globbed, env, input }   a simple command, after quote removal
//   { kind: "cd", to, push, pop, back, dynamic, sub }      a folder change
//   { kind: "scope", steps }                              a subshell, a pipeline member, a block
// A substitution's commands come before the command whose word holds them, because the shell
// runs them first. Errors name what could not be read. See docs/initiatives/hooks/phases/F1-skeleton/PLAN.md.

export const MAX_TEXT = 128 * 1024;

const utf8Length = (s) => {
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x80) n += 1;
    else if (c < 0x800) n += 2;
    else if (c >= 0xd800 && c <= 0xdbff) { n += 4; i++; }
    else n += 3;
  }
  return n;
};

/** The program's name, without its folder, its extension or its case. */
export function programName(word) {
  const base = word.split(/[\\/]/).pop();
  return base.replace(/\.(exe|cmd|bat)$/i, "").toLowerCase();
}

const CD = new Map([
  ["cd", "cd"], ["chdir", "cd"], ["pushd", "push"], ["popd", "pop"],
  ["set-location", "cd"], ["sl", "cd"], ["push-location", "push"], ["pop-location", "pop"],
]);

/** Turns a simple command's words into a step: a folder change or a run. */
function finish(cmd) {
  if (!cmd.argv.length) {
    // a redirection with no command still reads or writes its file: `> f`, `$(< f)`, `{ …; } > f`
    if (!cmd.reads && !cmd.writes) return null;
    cmd.argv = [cmd.reads ? "cat" : ":"];
    cmd.dynamic = [false];
    cmd.globbed = [false];
    cmd.subs = [[]];
  }
  const name = cmd.dynamic[0] ? cmd.argv[0] : programName(cmd.argv[0]);
  cmd.argv[0] = name;
  const kind = cmd.dynamic[0] ? null : CD.get(name);
  if (!kind) return cmd;
  if (kind === "pop") return { kind: "cd", to: null, pop: true };
  let i = 1;
  while (i < cmd.argv.length && cmd.argv[i].startsWith("-") && cmd.argv[i] !== "-") i++;
  const at = i < cmd.argv.length ? i : -1;
  const step = { kind: "cd", to: null };
  if (kind === "push") step.push = true;
  if (at < 0) return step;
  if (cmd.dynamic[at]) {
    step.dynamic = true;
    if (cmd.subs[at] && cmd.subs[at].length === 1 && cmd.argv[at] === "") step.sub = cmd.subs[at][0];
    return step;
  }
  if (cmd.argv[at] === "-") step.back = true;
  else step.to = cmd.argv[at];
  return step;
}

const newCmd = () => ({ kind: "run", argv: [], dynamic: [], globbed: [], env: {}, subs: [] });

const clean = (step) => {
  if (step && step.kind === "run") {
    // a word that is one whole substitution keeps its text, so a guard can resolve a known one
    (step.subs ?? []).forEach((s, k) => {
      if (s && s.length === 1 && step.argv[k] === "") (step.subText ??= {})[k] = s[0];
    });
    delete step.subs; delete step.envDyn;
  }
  return step;
};

/** A run built by a guard, such as the command after a wrapper, turned into a step as the reader would. */
export const stepOf = (run) => clean(finish({ ...run, argv: [...run.argv], subs: run.subs ?? [] }));

/** Marks the runs of a substitution: their output becomes a word of another command, not the conversation's. */
const captured = (steps) => {
  for (const s of steps) {
    if (s.kind === "run") s.captured = true;
    else if (s.kind === "scope") captured(s.steps);
  }
  return steps;
};

const DECLARERS = new Set(["export", "local", "declare", "readonly", "typeset"]);

// ---------------------------------------------------------------- Bash

const BASH_RESERVED = new Set(["if", "then", "else", "elif", "fi", "while", "until", "do", "done", "{", "}", "!", "time", "coproc", "in", "esac", "function"]);
const BASH_STOP = new Set([" ", "\t", "\n", ";", "&", "|", "<", ">", "(", ")"]);

function readBash(src, errors) {
  let i = 0;
  const pending = []; // heredocs waiting for the next newline: { delim, quoted, strip, cmd }
  const vars = new Map(); // variables assigned a static value earlier in the same command
  const exported = new Map(); // variables exported earlier in the same command, in the environment of the commands after

  /** At a "$": a variable assigned earlier in this command, read as its value. */
  function knownVar() {
    const text = src.slice(i, i + 256);
    const m = /^\$([A-Za-z_][A-Za-z0-9_]*)/.exec(text) || /^\$\{([A-Za-z_][A-Za-z0-9_]*)\}/.exec(text);
    if (!m || !vars.has(m[1])) return null;
    i += m[0].length;
    return vars.get(m[1]);
  }

  const peek = (s) => src.startsWith(s, i);

  /** Reads the bodies of the heredocs pending at a newline. Returns the steps their substitutions run. */
  function readHeredocs() {
    const out = [];
    while (pending.length) {
      const h = pending.shift();
      const lines = [];
      let found = false;
      while (i < src.length) {
        let end = src.indexOf("\n", i);
        if (end < 0) end = src.length;
        const raw = src.slice(i, end);
        i = end < src.length ? end + 1 : end;
        const line = h.strip ? raw.replace(/^\t+/, "") : raw;
        if (line === h.delim) { found = true; break; }
        lines.push(line);
      }
      if (!found) errors.push(`a heredoc with no end (delimiter ${h.delim})`);
      const body = lines.length ? lines.join("\n") + "\n" : "";
      h.cmd.input = body;
      if (!h.quoted) out.push(...substitutionsIn(body));
    }
    return out;
  }

  /** The commands an unquoted heredoc body runs through $( … ) and backticks. */
  function substitutionsIn(body) {
    const out = [];
    for (let k = 0; k < body.length; k++) {
      if (body[k] === "\\") { k++; continue; }
      if (body.startsWith("$(", k) && body[k + 2] !== "(") {
        const inner = matchParen(body, k + 2);
        if (inner === null) { errors.push("an unclosed parenthesis in a heredoc"); break; }
        out.push(...readInner(body.slice(k + 2, inner)));
        k = inner;
      } else if (body[k] === "`") {
        const end = body.indexOf("`", k + 1);
        if (end < 0) { errors.push("an unclosed backtick in a heredoc"); break; }
        out.push(...readInner(body.slice(k + 1, end)));
        k = end;
      }
    }
    return out;
  }

  /** The index of the ")" that closes text[from - 1] = "(", honoring quotes. */
  function matchParen(text, from) {
    let depth = 1;
    for (let k = from; k < text.length; k++) {
      const c = text[k];
      if (c === "\\") { k++; continue; }
      if (c === "'") { const e = text.indexOf("'", k + 1); if (e < 0) return null; k = e; continue; }
      if (c === '"') {
        for (k++; k < text.length && text[k] !== '"'; k++) if (text[k] === "\\") k++;
        continue;
      }
      if (c === "(") depth++;
      else if (c === ")" && --depth === 0) return k;
    }
    return null;
  }

  function readInner(text) {
    const r = readCommand(text, "bash");
    errors.push(...r.errors);
    return r.steps;
  }

  function skipBlanks() {
    for (;;) {
      if (src[i] === " " || src[i] === "\t") i++;
      else if (src[i] === "\\" && src[i + 1] === "\n") i += 2;
      else break;
    }
  }

  /** One word. Returns { value, dynamic, globbed, subs, assign, pre } where pre holds substitution steps. */
  function readWord() {
    let value = "";
    let dynamic = false;
    let globbed = false;
    let quotedBeforeEq = false;
    let quotedAny = false;
    const subs = [];
    const pre = [];
    const start = i;
    const substitution = () => {
      // at "$(" or "`"
      if (src[i] === "`") {
        let end = i + 1;
        let inner = "";
        for (; end < src.length && src[end] !== "`"; end++) {
          if (src[end] === "\\" && end + 1 < src.length) { inner += src[end + 1]; end++; } else inner += src[end];
        }
        if (end >= src.length) { errors.push("an unclosed backtick"); i = src.length; return; }
        i = end + 1;
        subs.push(inner.trim());
        pre.push(...captured(readInner(inner)));
        dynamic = true;
        return;
      }
      if (src[i + 2] === "(") {
        const close = src.indexOf("))", i + 3);
        i = close < 0 ? src.length : close + 2;
        if (close < 0) errors.push("an unclosed arithmetic expansion");
        dynamic = true;
        return;
      }
      i += 2;
      const from = i;
      const steps = parseList(")");
      subs.push(src.slice(from, Math.max(from, i - 1)).trim());
      pre.push(...captured(steps));
      dynamic = true;
    };
    while (i < src.length) {
      const c = src[i];
      if (BASH_STOP.has(c)) break;
      if (c === "\\") {
        if (src[i + 1] === "\n") { i += 2; continue; }
        if (i + 1 < src.length) value += src[i + 1];
        quotedAny = true;
        i += 2;
        continue;
      }
      if (c === "'") {
        quotedAny = true;
        const end = src.indexOf("'", i + 1);
        if (end < 0) { errors.push("an unclosed single quote"); i = src.length; break; }
        value += src.slice(i + 1, end);
        if (!value.includes("=")) quotedBeforeEq = true;
        i = end + 1;
        continue;
      }
      if (c === "$" && src[i + 1] === "'") {
        let k = i + 2;
        let s = "";
        for (; k < src.length && src[k] !== "'"; k++) {
          if (src[k] === "\\" && k + 1 < src.length) {
            const n = src[++k];
            s += { n: "\n", t: "\t", r: "\r", "\\": "\\", "'": "'", '"': '"', a: "\x07", e: "\x1b", "0": "\0" }[n] ?? "\\" + n;
          } else s += src[k];
        }
        if (k >= src.length) { errors.push("an unclosed single quote"); i = src.length; break; }
        value += s;
        quotedBeforeEq = true;
        quotedAny = true;
        i = k + 1;
        continue;
      }
      if (c === '"') {
        i++;
        quotedAny = true;
        if (!value.includes("=")) quotedBeforeEq = true;
        let closed = false;
        while (i < src.length) {
          const d = src[i];
          if (d === '"') { closed = true; i++; break; }
          if (d === "\\" && i + 1 < src.length) {
            const n = src[i + 1];
            if (n === "\n") { i += 2; continue; }
            value += "$`\"\\".includes(n) ? n : "\\" + n;
            i += 2;
            continue;
          }
          if (d === "`" || (d === "$" && src[i + 1] === "(")) { substitution(); continue; }
          if (d === "$") { const known = knownVar(); if (known !== null) { value += known; continue; } }
          if (d === "$" && /[A-Za-z_{@*#?$!0-9-]/.test(src[i + 1] ?? "")) dynamic = true;
          value += d;
          i++;
        }
        if (!closed) { errors.push("an unclosed double quote"); break; }
        continue;
      }
      if (c === "`" || (c === "$" && src[i + 1] === "(")) { substitution(); continue; }
      if (c === "$") { const known = knownVar(); if (known !== null) { value += known; continue; } }
      if (c === "$" && /[A-Za-z_{@*#?$!0-9-]/.test(src[i + 1] ?? "")) dynamic = true;
      if (c === "*" || c === "?" || c === "[") globbed = true;
      value += c;
      i++;
    }
    const m = !quotedBeforeEq && /^([A-Za-z_][A-Za-z0-9_]*)=/.exec(src.slice(start, i));
    return { value, dynamic, globbed, quotedAny, subs, pre, assign: m ? m[1] : null };
  }

  /** One simple command, or a subshell. Returns its steps. */
  /** Skips an arithmetic ((…)) at i. */
  function skipArithmetic() {
    const close = matchParen(src, i + 1);
    if (close === null) { errors.push("an unclosed arithmetic expression"); i = src.length; return; }
    i = close + 1;
  }

  /** Skips a [[ … ]] test at i, after its opening word: it runs nothing but its substitutions. */
  function skipTest(steps) {
    for (let k = i; k < src.length; k++) {
      const c = src[k];
      if (c === "\\") { k++; continue; }
      if (c === "\x27") { const e = src.indexOf("\x27", k + 1); if (e < 0) break; k = e; continue; }
      if (c === "$" && src[k + 1] === "(") { const e = matchParen(src, k + 2); if (e === null) break; steps.push(...readInner(src.slice(k + 2, e))); k = e; continue; }
      if (src.startsWith("]]", k)) { i = k + 2; return; }
    }
    errors.push("an unclosed [[ test");
    i = src.length;
  }

  function parseCommand(until) {
    skipBlanks();
    if (src[i] === "(" && src[i + 1] === "(") { skipArithmetic(); return []; }
    if (src[i] === "(") {
      i++;
      // a subshell: what it exports ends with it
      const saved = new Map(exported);
      const out = [{ kind: "scope", steps: parseList(")") }];
      exported.clear();
      for (const [k, v] of saved) exported.set(k, v);
      for (;;) {
        skipBlanks();
        const r = /^(\d*)(>>|&>>|&>|>&|<&|>\||<>|>|<)/.exec(src.slice(i, i + 6));
        if (!r) break;
        i += r[0].length;
        skipBlanks();
        const w = readWord();
        out.push(...w.pre);
        // the subshell's output goes to the file
        if (!w.dynamic && r[2] !== ">&" && r[2] !== "<&") out.push({ kind: "run", argv: [r[2] === "<" ? "cat" : ":"], dynamic: [false], globbed: [false], env: {}, [r[2] === "<" ? "reads" : "writes"]: [w.value] });
      }
      return out;
    }
    const cmd = newCmd();
    for (const [name, value] of exported) cmd.env[name] = value;
    const steps = [];
    let skippingFor = false;
    let afterTime = false;
    while (i < src.length) {
      skipBlanks();
      const c = src[i];
      if (c === "(" && src[i + 1] === "(" && (skippingFor || !cmd.argv.length)) { skipArithmetic(); continue; }
      if ((c === "<" || c === ">") && src[i + 1] === "(") {
        // a process substitution: its commands run, and the word they stand for is dynamic
        i += 2;
        steps.push(...parseList(")"));
        cmd.argv.push(""); cmd.dynamic.push(true); cmd.globbed.push(false); cmd.subs.push([]);
        continue;
      }
      const redir = /^(\d*)(<<<|<<-|<<|>>|&>>|&>|>&|<&|>\||<>|>|<)/.exec(src.slice(i, i + 6));
      if (!redir && (c === undefined || c === "\n" || c === ";" || c === "&" || c === "|" || (c === ")" && until === ")"))) break;
      if (c === ")") { errors.push("an unbalanced parenthesis"); i++; continue; }
      if (c === "(" && src[i + 1] === ")" && cmd.argv.length === 1 && !cmd.dynamic[0]) {
        // a function definition: its body is read as the commands that follow
        i += 2;
        cmd.argv = []; cmd.dynamic = []; cmd.globbed = []; cmd.subs = [];
        continue;
      }
      if (c === "(") break;
      if (c === "#") { while (i < src.length && src[i] !== "\n") i++; break; }
      if (redir) {
        i += redir[0].length;
        skipBlanks();
        const op = redir[2];
        if (op === "<<" || op === "<<-") {
          const w = readWord();
          pending.push({ delim: w.value, quoted: w.quotedAny, strip: op === "<<-", cmd });
        } else {
          const w = readWord();
          steps.push(...w.pre);
          if (op === "<<<") cmd.input = w.value;
          // the files a redirection writes or reads, for the guards of F4; a duplicated descriptor is neither
          else if (!w.dynamic && (op === ">" || op === ">>" || op === "&>" || op === "&>>" || op === ">|" || op === "<>")) (cmd.writes ??= []).push(w.value);
          else if (!w.dynamic && op === "<") (cmd.reads ??= []).push(w.value);
        }
        continue;
      }
      const w = readWord();
      steps.push(...w.pre);
      if (w.value.endsWith("=") && src[i] === "(") {
        // an array: name=( … ). Its elements are data
        const close = matchParen(src, i + 1);
        if (close === null) { errors.push("an unclosed array"); i = src.length; break; }
        w.value += src.slice(i, close + 1);
        i = close + 1;
      }
      if (!cmd.argv.length && !w.dynamic && w.value === "[[") { skipTest(steps); continue; }
      if (!cmd.argv.length) {
        if (skippingFor) continue;
        if (w.assign !== null && w.assign !== undefined) {
          // a value built at run time is marked, so a guard knows it may be anything
          cmd.env[w.assign] = w.dynamic ? "\u0001" : w.value.slice(w.assign.length + 1);
          (cmd.envDyn ??= {})[w.assign] = w.dynamic;
          continue;
        }
        if (!w.dynamic && BASH_RESERVED.has(w.value)) { afterTime = w.value === "time"; continue; }
        if (afterTime && !w.dynamic && w.value === "-p") { afterTime = false; continue; }
        if (!w.dynamic && (w.value === "for" || w.value === "select" || w.value === "case")) {
          if (w.value === "case") errors.push("a case statement");
          skippingFor = true;
          continue;
        }
      }
      cmd.argv.push(w.value);
      cmd.dynamic.push(w.dynamic);
      cmd.globbed.push(w.globbed && !w.dynamic ? true : w.globbed);
      cmd.subs.push(w.subs);
    }
    if (!cmd.argv.length) {
      for (const [name, value] of Object.entries(cmd.env)) {
        if (cmd.envDyn?.[name]) vars.delete(name); else vars.set(name, value);
      }
    } else if (cmd.argv[0] === "unset" && !cmd.dynamic[0]) {
      cmd.argv.slice(1).forEach((a) => { exported.delete(a); vars.delete(a); });
    } else if (DECLARERS.has(cmd.argv[0])) {
      cmd.argv.forEach((a, k) => {
        const m = k > 0 && /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/s.exec(a);
        if (m) {
          if (cmd.dynamic[k]) vars.delete(m[1]); else vars.set(m[1], m[2]);
          if (cmd.argv[0] === "export") exported.set(m[1], cmd.dynamic[k] ? "\u0001" : m[2]);
        } else if (k > 0 && cmd.argv[0] === "export" && /^[A-Za-z_][A-Za-z0-9_]*$/.test(a) && vars.has(a)) {
          // export NAME, after NAME=value: the value goes to the commands after it
          exported.set(a, vars.get(a));
        }
      });
    }
    const step = clean(finish(cmd));
    // a substitution's runs feed this command: its name tells a guard whether their output gets printed
    const by = step && step.kind === "run" ? step.argv[0] : "";
    const feed = (list) => {
      for (const s of list) {
        if (s.kind === "run" && s.captured && s.capturedBy === undefined) s.capturedBy = by;
        else if (s.kind === "scope") feed(s.steps);
      }
    };
    feed(steps);
    if (step) steps.push(step);
    return steps;
  }

  /** A pipeline: each member in its own scope when there is more than one. */
  function parsePipeline(until) {
    const members = [parseCommand(until)];
    for (;;) {
      skipBlanks();
      if (peek("||")) break;
      if (peek("|&")) i += 2;
      else if (src[i] === "|") i++;
      else break;
      skipNewlinesInto(members[members.length - 1]);
      members.push(parseCommand(until));
    }
    if (members.length === 1) return members[0];
    return members.map((m) => ({ kind: "scope", steps: m }));
  }

  function skipNewlinesInto(target) {
    for (;;) {
      skipBlanks();
      if (src[i] === "\n") { i++; target.push(...readHeredocs()); }
      else if (src[i] === "#") { while (i < src.length && src[i] !== "\n") i++; }
      else break;
    }
  }

  function parseList(until) {
    const steps = [];
    for (;;) {
      skipBlanks();
      if (i >= src.length) {
        if (until === ")") errors.push("an unclosed parenthesis");
        break;
      }
      const c = src[i];
      if (until === ")" && c === ")") { i++; break; }
      if (c === "\n") { i++; steps.push(...readHeredocs()); continue; }
      if (c === ";") { i++; continue; }
      if (c === "#") { while (i < src.length && src[i] !== "\n") i++; continue; }
      const piped = parsePipeline(until);
      skipBlanks();
      if (peek("&&") || peek("||")) {
        steps.push(...piped);
        i += 2;
        skipNewlinesInto(steps);
        continue;
      }
      if (src[i] === "&" && !peek("&>")) {
        i++;
        steps.push({ kind: "scope", steps: piped });
        continue;
      }
      steps.push(...piped);
      if (i < src.length && !"\n;)".includes(src[i])) {
        // a character the command reader stopped at without consuming, such as "(" mid-command
        errors.push(`an unexpected "${src[i]}" at character ${i + 1}`);
        i++;
      }
    }
    return steps;
  }

  const steps = parseList(null);
  if (pending.length) for (const h of pending) errors.push(`a heredoc with no end (delimiter ${h.delim})`);
  return steps;
}

// ---------------------------------------------------------------- PowerShell

const PS_KEYWORDS = new Set([
  "if", "elseif", "else", "foreach", "for", "while", "do", "until", "switch", "try", "catch", "finally",
  "function", "filter", "param", "begin", "process", "end", "return", "throw", "trap", "data", "in",
]);
const PS_STOP = new Set([" ", "\t", "\n", ";", "|", "(", ")", "{", "}"]);

function readPowerShell(src, errors) {
  let i = 0;
  const env = {};

  function readInner(text) {
    const r = readCommand(text, "powershell");
    errors.push(...r.errors);
    return r.steps;
  }

  function skipBlanks() {
    for (;;) {
      if (src[i] === " " || src[i] === "\t") i++;
      else if (src[i] === "`" && src[i + 1] === "\n") i += 2;
      else if (src.startsWith("<#", i)) {
        const end = src.indexOf("#>", i + 2);
        i = end < 0 ? src.length : end + 2;
      } else break;
    }
  }

  /** The index of the ")" closing a "$(" or "(" opened before from, honoring quotes. */
  function matchParen(text, from) {
    let depth = 1;
    for (let k = from; k < text.length; k++) {
      const c = text[k];
      if (c === "`") { k++; continue; }
      if (c === "'") { for (k++; k < text.length; k++) { if (text[k] === "'" && text[k + 1] === "'") k++; else if (text[k] === "'") break; } continue; }
      if (c === '"') { for (k++; k < text.length && text[k] !== '"'; k++) if (text[k] === "`") k++; continue; }
      if (c === "(") depth++;
      else if (c === ")" && --depth === 0) return k;
    }
    return null;
  }

  function readWord() {
    let value = "";
    let dynamic = false;
    let quoted = false;
    let here = false;
    const subs = [];
    const pre = [];
    const sub = (at) => {
      // at "$(": read until the matching ")"
      const close = matchParen(src, at + 2);
      if (close === null) { errors.push("an unclosed parenthesis"); i = src.length; return; }
      const inner = src.slice(at + 2, close);
      subs.push(inner.trim());
      pre.push(...readInner(inner));
      dynamic = true;
      i = close + 1;
    };
    while (i < src.length) {
      const c = src[i];
      if (PS_STOP.has(c)) break;
      if (c === "`") {
        if (src[i + 1] === "\n") { i += 2; continue; }
        if (i + 1 < src.length) value += src[i + 1];
        i += 2;
        continue;
      }
      if (c === "@" && (src[i + 1] === "'" || src[i + 1] === '"') && src[i + 2] === "\n" && value === "") {
        const q = src[i + 1];
        const endRe = new RegExp(`\\n${q}@`, "g");
        endRe.lastIndex = i + 2;
        const m = endRe.exec(src);
        if (!m) { errors.push("a here-string with no end"); i = src.length; return { value, dynamic, quoted: true, subs, pre, here: true }; }
        const body = src.slice(i + 3, m.index);
        if (q === '"') {
          for (let k = 0; k < body.length; k++) {
            if (body[k] === "`") { k++; continue; }
            if (body.startsWith("$(", k)) {
              const close = matchParen(body, k + 2);
              if (close === null) break;
              pre.push(...readInner(body.slice(k + 2, close)));
              dynamic = true;
              k = close;
            } else if (body[k] === "$") dynamic = true;
          }
        }
        value = body;
        quoted = true;
        here = true;
        i = m.index + 3;
        continue;
      }
      if (c === "'") {
        let k = i + 1;
        let s = "";
        for (; k < src.length; k++) {
          if (src[k] === "'" && src[k + 1] === "'") { s += "'"; k++; } else if (src[k] === "'") break; else s += src[k];
        }
        if (k >= src.length) { errors.push("an unclosed single quote"); i = src.length; break; }
        value += s;
        quoted = true;
        i = k + 1;
        continue;
      }
      if (c === '"') {
        i++;
        quoted = true;
        let closed = false;
        while (i < src.length) {
          const d = src[i];
          if (d === '"' && src[i + 1] === '"') { value += '"'; i += 2; continue; }
          if (d === '"') { closed = true; i++; break; }
          if (d === "`" && i + 1 < src.length) {
            const n = src[i + 1];
            value += { n: "\n", t: "\t", r: "\r", "0": "\0", a: "\x07" }[n] ?? n;
            i += 2;
            continue;
          }
          if (d === "$" && src[i + 1] === "(") { sub(i); continue; }
          if (d === "$" && /[A-Za-z_{?$^:]/.test(src[i + 1] ?? "")) dynamic = true;
          value += d;
          i++;
        }
        if (!closed) { errors.push("an unclosed double quote"); break; }
        continue;
      }
      if ((c === "$" || c === "@") && src[i + 1] === "(") { sub(i); continue; }
      if (c === "$" && /[A-Za-z_{?$^:]/.test(src[i + 1] ?? "")) dynamic = true;
      value += c;
      i++;
    }
    return { value, dynamic, quoted, subs, pre, here };
  }

  function parseCommand() {
    skipBlanks();
    const cmd = newCmd();
    Object.assign(cmd.env, env);
    const steps = [];
    let assigning = false;
    let expressionOnly = false;
    while (i < src.length) {
      skipBlanks();
      const c = src[i];
      if (c === undefined || c === "\n" || c === ";" || c === "|" || c === "(" || c === ")" || c === "{" || c === "}") break;
      if (src.startsWith("&&", i)) break;
      if (c === "#") { while (i < src.length && src[i] !== "\n") i++; break; }
      if (src.startsWith("--%", i) && /[\s]|$/.test(src[i + 3] ?? "")) {
        i += 3;
        let end = i;
        while (end < src.length && src[end] !== "\n" && src[end] !== "|") end++;
        for (const part of src.slice(i, end).split(/[ \t]+/).filter(Boolean)) {
          cmd.argv.push(part);
          cmd.dynamic.push(false);
          cmd.globbed.push(false);
          cmd.subs.push([]);
        }
        i = end;
        break;
      }
      const redir = /^(\d|\*)?(>>|>|<)(&\d)?/.exec(src.slice(i, i + 5));
      if (redir && cmd.argv.length) {
        i += redir[0].length;
        if (!redir[3]) {
          skipBlanks();
          const w = readWord();
          steps.push(...w.pre);
          if (!w.dynamic && redir[2] !== "<") (cmd.writes ??= []).push(w.value);
        }
        continue;
      }
      if (!cmd.argv.length && !assigning && (c === "&" || (c === "." && /[ \t]/.test(src[i + 1] ?? "")))) { i++; continue; }
      if (c === "=" && cmd.argv.length === 1 && cmd.dynamic[0] && !assigning) {
        i++;
        assigning = true;
        const name = /^\$env:([A-Za-z_][A-Za-z0-9_]*)$/i.exec(cmd.argv[0]);
        cmd.envName = name ? name[1] : null;
        cmd.argv = []; cmd.dynamic = []; cmd.globbed = []; cmd.subs = [];
        continue;
      }
      const w = readWord();
      steps.push(...w.pre);
      if (w.value.endsWith("=") && !w.quoted && !cmd.argv.length && /^\$/.test(w.value) && !assigning) {
        // "$x=" written without a space
        const name = /^\$env:([A-Za-z_][A-Za-z0-9_]*)=$/i.exec(w.value);
        assigning = true;
        cmd.envName = name ? name[1] : null;
        continue;
      }
      if (!cmd.argv.length) {
        if (assigning && (w.quoted || w.dynamic || w.here || /^[-\d@$]/.test(w.value))) {
          if (cmd.envName) env[cmd.envName] = w.value;
          expressionOnly = true;
          continue;
        }
        if (!assigning && !w.quoted && !w.dynamic && PS_KEYWORDS.has(w.value.toLowerCase())) continue;
      }
      if (expressionOnly) continue;
      cmd.argv.push(w.value);
      cmd.dynamic.push(w.dynamic);
      cmd.globbed.push(false);
      cmd.subs.push(w.subs);
    }
    delete cmd.envName;
    if (!expressionOnly) {
      const step = clean(finish(cmd));
      if (step) steps.push(step);
    }
    return steps;
  }

  function parseList(until) {
    const steps = [];
    let pipeline = null;
    const flush = () => {
      if (pipeline && pipeline.length > 1) steps.push(...pipeline.map((m) => ({ kind: "scope", steps: m })));
      else if (pipeline) steps.push(...pipeline[0]);
      pipeline = null;
    };
    for (;;) {
      skipBlanks();
      if (i >= src.length) {
        if (until) errors.push("an unclosed parenthesis or brace");
        break;
      }
      const c = src[i];
      if (until && c === until) { i++; break; }
      if (c === ")" || c === "}") { errors.push(`an unbalanced "${c}"`); i++; continue; }
      if (c === "\n" || c === ";") { flush(); i++; continue; }
      if (src.startsWith("&&", i) || src.startsWith("||", i)) { flush(); i += 2; continue; }
      if (c === "#") { while (i < src.length && src[i] !== "\n") i++; continue; }
      if (c === "|") { i++; pipeline = pipeline ?? [[]]; pipeline.push([]); continue; }
      let part;
      if (c === "(" || c === "{") {
        i++;
        part = [{ kind: "scope", steps: parseList(c === "(" ? ")" : "}") }];
      } else {
        part = parseCommand();
      }
      if (!pipeline) pipeline = [part];
      else pipeline[pipeline.length - 1].push(...part);
    }
    flush();
    return steps;
  }

  return parseList(null);
}

/**
 * cmd.exe, for a string that cmd /c runs (F2). Words split on spaces and tabs; "…" quotes; ^ escapes
 * outside quotes; &, &&, ||, | and newlines separate commands; parentheses group without a scope, as
 * in cmd. %NAME% and !NAME! make a word dynamic. A redirection's target is data. `cd /d` drops its /d.
 */
function readCmd(src, errors) {
  const steps = [];
  let cmd = null;
  let word = null;
  let redirect = false;
  const startWord = () => { if (!word) word = { value: "", dynamic: false }; };
  const endWord = () => {
    if (!word) return;
    if (redirect) redirect = false;
    else {
      cmd ??= { kind: "run", argv: [], dynamic: [], globbed: [], env: {}, subs: [] };
      cmd.argv.push(word.value); cmd.dynamic.push(word.dynamic); cmd.globbed.push(false); cmd.subs.push([]);
    }
    word = null;
  };
  const endCmd = () => {
    endWord();
    if (!cmd) return;
    if (cmd.argv[0] && cmd.argv[0].startsWith("@") && !cmd.dynamic[0]) cmd.argv[0] = cmd.argv[0].slice(1);
    if (/^(cd|chdir|pushd)$/i.test(cmd.argv[0] ?? "")) {
      const keep = cmd.argv.map((w, k) => k === 0 || !/^\/d$/i.test(w));
      for (const key of ["argv", "dynamic", "globbed", "subs"]) cmd[key] = cmd[key].filter((_, k) => keep[k]);
    }
    const step = clean(finish(cmd));
    if (step) steps.push(step);
    cmd = null;
  };
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === "\"") { quoted = false; continue; }
      startWord();
      if ((c === "%" || c === "!") && /^[A-Za-z_][A-Za-z0-9_]*[%!]/.test(src.slice(i + 1))) word.dynamic = true;
      word.value += c;
      continue;
    }
    if (c === "^") { startWord(); word.value += src[++i] ?? ""; continue; }
    if (c === "\"") { startWord(); quoted = true; continue; }
    if (c === " " || c === "\t") { endWord(); continue; }
    if (c === "&" || c === "|" || c === "\n" || c === "(" || c === ")") {
      if ((c === "&" || c === "|") && src[i + 1] === c) i++;
      endCmd();
      continue;
    }
    if (c === ">" || c === "<") {
      endWord();
      if (src[i + 1] === ">") i++;
      if (src[i + 1] === "&") { i += 2; continue; }
      redirect = true;
      continue;
    }
    startWord();
    if ((c === "%" || c === "!") && /^[A-Za-z_][A-Za-z0-9_]*[%!]/.test(src.slice(i + 1))) word.dynamic = true;
    word.value += c;
  }
  if (quoted) errors.push("an unclosed quote");
  endCmd();
  return steps;
}

/** Reads one command line of the given shell: "bash" or "powershell". */
export function readCommand(text, shell) {
  const errors = [];
  if (utf8Length(text) > MAX_TEXT) return { steps: [], errors: ["the command is over 128 KiB"] };
  const src = String(text).replace(/\r\n?/g, "\n");
  try {
    const steps = shell === "powershell" ? readPowerShell(src, errors) : shell === "cmd" ? readCmd(src, errors) : readBash(src, errors);
    return { steps, errors };
  } catch {
    // the reader itself failed, as on a command nested thousands of levels deep: it is unreadable
    return { steps: [], errors: ["the command is nested too deeply to read"] };
  }
}
