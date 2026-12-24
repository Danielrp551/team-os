// The team-os mod: the guards of the standard, before each shell call and each file edit of a session.
// The decisions live in the pure reader (../lib); this module only reads the context through $ and answers.
// See docs/initiatives/hooks/ in the team-os core repository.

import type { Register } from 'claude-code'
import { judgeShell, judgeEdit, judgeRead, concerns } from '../lib/guards.mjs'
import { repoOf, adoptionOf } from '../lib/where.mjs'
import { createOnce, callKey, AGAIN } from '../lib/once.mjs'
import { programsOf } from '../lib/production.mjs'
import { denyWords, hideValues, hideWhole, hideCredentialLines, HIDDEN_NOTE } from '../lib/secrets.mjs'

// The engine draws a plugin's status line as "⚠ <plugin>: <text>" (seen in Claude Code 2.1.355),
// so the text leaves the name out and the person reads "team-os: guards on".
const ON = 'guards on'
// Outside adopted repositories, credentials and the standard are still guarded (D-6, ADR 0031).
const ELSEWHERE = 'credentials and standard'

const FAILED =
  'team-os: a guard failed, so this call is refused in a repository that adopted team-os. ' +
  'Tell the person. To work without team-os in this folder, they can turn the plugin off for it: ' +
  'add "enabledPlugins": { "team-os@<marketplace>": false } to .claude/settings.local.json, ' +
  'with the marketplace they installed team-os from.'

type Io = { kind(p: string): Promise<'file' | 'dir' | null>; read(p: string): Promise<string>; list(p: string): Promise<{ name: string; kind: string }[]> }

function ioOf($: any): Io {
  return {
    async kind(p) {
      try {
        const s = await $.fs.stat(p)
        return s.kind === 'dir' ? 'dir' : 'file'
      } catch (no: any) {
        if (/ENOENT/.test(String(no?.message ?? no))) return null
        throw no
      }
    },
    async read(p) {
      return await $.fs.read(p)
    },
    async list(p) {
      const entries = await $.fs.list(p)
      return (entries ?? []).map((x: any) => ({ name: String(x.name), kind: x.kind === 'dir' ? 'dir' : 'file' }))
    },
  }
}

const shellOf = (tool: string) => (tool === 'PowerShell' ? 'powershell' : 'bash')

// The calls this session refused instead of asking (D-7, D-8): in auto mode the dialog shows Claude Code's
// own text and the agent never receives an ask's reason, so the first time the agent reads why and what to do.
const seen = createOnce()

// D-11: the agent loops that were already told how the standard changes; their edits to it then pass.
const guided = new Set<string>()
/** A guide answer: the first real call of each agent loop is refused with the reason, and the rest pass. */
const guideOnce = (e: any): boolean => {
  if (typeof e.tool_use_id !== 'string') return false
  const loop = String(e.agentId ?? '')
  if (guided.has(loop)) return false
  guided.add(loop)
  return true
}

// D-10: the shell calls whose output shows a credential file, by call id or command, and how to hide it.
const masks = new Map<string, 'values' | 'whole'>()
const WITHHELD =
  'team-os could not hide the values of a credential file in this output, so it withholds it (TO-SEC-1). ' +
  'Ask the person to check the file.'
// When the hook itself fails after the tool ran: the call is not refused, its result is only withheld.
const UNREAD =
  'team-os could not read back the result of this call, so it withholds it. The call may have run: ' +
  'check its effects before running it again.'

/** Applies a hiding to every text the model reads of a tool's result. */
function hideIn(out: any, fn: (s: string) => string, note: string): any {
  const r = out.result
  const result =
    r && typeof r.stdout === 'string'
      ? { ...r, stdout: fn(r.stdout) + note, stderr: typeof r.stderr === 'string' ? fn(r.stderr) : r.stderr }
      : r && r.file && typeof r.file.content === 'string'
        ? { ...r, file: { ...r.file, content: fn(r.file.content) + note } }
        : deep(r, fn)
  return { ...out, result, ...(typeof out.text === 'string' ? { text: fn(out.text) + note } : {}) }
}
/** Every string of a result the mod does not know the shape of, such as Grep's. */
const deep = (v: any, fn: (s: string) => string): any =>
  typeof v === 'string' ? fn(v) : Array.isArray(v) ? v.map((x) => deep(x, fn)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x, fn)])) : v
const hider = (style: 'values' | 'whole' | 'lines' | null) => (style === 'whole' ? hideWhole : style === 'values' ? hideValues : hideCredentialLines)

// The production programs of the session folder's repository, for the quick reject (F3). Read again when
// adoption.json's modification time changes; a missing file is looked for again on every call. A command
// that changes folder is read in full, because it may reach another repository's patterns.
const MOVES = /(^|[;&|({\s'"`])(cd|pushd|chdir|set-location|sl|push-location)(\s|$)|\benv\s+(-[a-zA-Z]*C|--chdir)/i
let repoFor: { cwd: string; repo: string | null } | null = null
let programsFor: { file: string; mtime: number | null; programs: string[]; words: string[] } | null = null
let wordsNow: string[] = []
async function programsOfCwd($: any, cwd: string, io: Io): Promise<string[]> {
  wordsNow = []
  try {
    // a folder with no repository is looked at again on every call, as a git init may make one
    if (!repoFor || repoFor.cwd !== cwd || !repoFor.repo) repoFor = { cwd, repo: await repoOf(cwd, io) }
    if (!repoFor.repo) return []
    const file = `${repoFor.repo}/.team-os/adoption.json`
    let mtime: number | null = null
    try {
      mtime = Number((await $.fs.stat(file)).mtimeMs ?? 0)
    } catch {
      mtime = null
    }
    if (programsFor && programsFor.file === file && programsFor.mtime === mtime) {
      wordsNow = programsFor.words
      return programsFor.programs
    }
    let programs: string[] = []
    let words: string[] = []
    if (mtime !== null) {
      try {
        const company = JSON.parse(await $.fs.read(file))?.company
        words = denyWords(company?.deny)
        const list = company?.production
        if (Array.isArray(list)) {
          programs = programsOf(list.map((x: any) => x?.pattern).filter((p: any) => typeof p === 'string' && /^(Bash|PowerShell)\(.+\)$/s.test(p)))
        }
      } catch {
        programs = [] // a malformed file guards no production; the validator reports it (REP-09)
      }
    }
    programsFor = { file, mtime, programs, words }
    wordsNow = words
    return programs
  } catch {
    return [] // never fail here: a file error never refuses a command no guard concerns (F1)
  }
}

// The last status line set, so an unchanged one costs no call to the engine,
// and the folder it was worked out for, so it is read again only when the folder changes.
let shown: string | undefined | null = null
let shownFor: string | null = null
const showStatus = ($: any, text: string | undefined) => {
  if (text === shown) return
  $.ui.status(text)
  shown = text
}
const statusFor = async ($: any, cwd: string, io: Io) => {
  if (cwd === shownFor) return
  const adopted = (await adoptionOf(await repoOf(cwd, io), io)) === 'adopted'
  shownFor = cwd
  showStatus($, adopted ? ON : ELSEWHERE)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    // a new conversation starts over: the agent is told again, and nothing refused before counts
    guided.clear()
    masks.clear()
    const out = await next(e)
    try {
      await statusFor($, e.cwd, ioOf($))
    } catch {
      // the status line is a sign, not a guard: a failure here leaves it as it was
    }
    return out
  })

  on('tool.check', { tool: ['Bash', 'PowerShell'] }, async ($, e, next) => {
    const command = String((e.input as { command?: unknown })?.command ?? '')
    const cwd = await $.session.cwd()
    const programs = await programsOfCwd($, cwd, ioOf($))
    const words = wordsNow
    const readAll = MOVES.test(command)
    const lower = command.toLowerCase()
    if (!readAll && !concerns(command, programs) && !words.some((w) => lower.includes(w))) {
      try {
        await statusFor($, cwd, ioOf($))
      } catch {
        // the status line is a sign, not a guard: a failure here must not refuse a command no guard concerns
      }
      return next(e)
    }
    const r = await judgeShell(command, shellOf(e.tool), cwd, ioOf($), {}, programs, { readAll, words })
    try {
      showStatus($, r.startAdopted ? ON : ELSEWHERE)
      shownFor = cwd
    } catch {
      // as above: the status line never decides a call
    }
    if (r.mask) {
      masks.set(`cmd:${command}`, r.mask)
      if (typeof e.tool_use_id === 'string') masks.set(e.tool_use_id, r.mask)
    }
    if (r.answer === 'refuse') return { decision: 'deny', reason: r.reason }
    if (r.answer === 'guide' && guideOnce(e)) return { decision: 'deny', reason: r.reason }
    const below = await next(e)
    if (r.answer === 'ask' && below.decision !== 'deny') {
      // a query names no call, so it is answered as the person would be asked, and consumes nothing
      const real = typeof e.tool_use_id === 'string'
      if (real && !seen(callKey(e.tool, `${e.agentId ?? ''}|${cwd}`, command))) return { decision: 'deny', reason: r.reason + AGAIN }
      return { decision: 'ask', reason: r.reason }
    }
    return below
  }).catch(async ($, e, next) => {
    // Fail closed where the standard applies (ADR 0028, ADR 0031): read the adoption again, on the shortest path.
    try {
      const io = ioOf($)
      const adoption = await adoptionOf(await repoOf(await $.session.cwd(), io), io)
      if (adoption === 'not') return await next(e)
    } catch {
      // the adoption cannot be known: refuse
    }
    return { decision: 'deny', reason: FAILED }
  })

  // D-10: hide the values of credential files in what the shell prints. It never throws: a failure while a mask
  // was due withholds the output; otherwise the output goes on as it is.
  on('tool.call', { tool: ['Bash', 'PowerShell'] }, async ($, e: any, next) => {
    const command = String(e.command ?? '')
    // the check runs inside next(e), before the tool: its mark is read after
    const out: any = await next(e)
    const key = typeof e.tool_use_id === 'string' && masks.has(e.tool_use_id) ? e.tool_use_id : `cmd:${command}`
    const style = masks.get(key) ?? null
    masks.delete(key)
    masks.delete(`cmd:${command}`)
    if (!out || out.deny) return out
    try {
      return hideIn(out, hider(style), style ? HIDDEN_NOTE : '')
    } catch {
      return style ? { deny: WITHHELD } : out
    }
  }).catch(() => ({ deny: UNREAD }))

  // D-10: the Read and Grep tools on a credential file, in every folder.
  on('tool.call', { tool: ['Read', 'Grep'] }, async ($, e: any, next) => {
    let style: 'values' | 'whole' | 'lines' | null = null
    try {
      style = (await judgeRead(e.tool, e, await $.session.cwd(), ioOf($))).mask
    } catch {
      style = null // the path is not known to be a credential
    }
    const out: any = await next(e)
    if (!style || !out || out.deny) return out
    try {
      // a search over a folder hides only the lines of credential files, and says so only when it does
      return hideIn(out, hider(style), style === 'lines' ? '' : HIDDEN_NOTE)
    } catch {
      return style === 'lines' ? out : { deny: WITHHELD }
    }
  }).catch(() => ({ deny: UNREAD }))

  // The standard guard on file edits, in every folder (AE17, AE18, AE36; ADR 0027, ADR 0031).
  on('tool.check', { tool: ['Edit', 'Write', 'NotebookEdit'] }, async ($, e, next) => {
    const cwd = await $.session.cwd()
    const r = await judgeEdit(e.tool, e.input, cwd, ioOf($))
    if (r.answer === 'guide' && guideOnce(e)) return { decision: 'deny', reason: r.reason }
    const below = await next(e)
    if (r.answer === 'ask' && below.decision !== 'deny') {
      const real = typeof e.tool_use_id === 'string'
      if (real && !seen(callKey(e.tool, `${e.agentId ?? ''}|${cwd}`, JSON.stringify(e.input)))) return { decision: 'deny', reason: r.reason + AGAIN }
      return { decision: 'ask', reason: r.reason }
    }
    return below
  }).catch(async ($, e, next) => {
    // Fail closed only where the edited file's repository adopted team-os (ADR 0031)
    try {
      const io = ioOf($)
      const input = (e.input ?? {}) as { file_path?: unknown; notebook_path?: unknown }
      const target = String(input.file_path ?? input.notebook_path ?? '')
      const folder = target ? target.replace(/[\\/][^\\/]*$/, '') : await $.session.cwd()
      const adoption = await adoptionOf(await repoOf(folder, io), io)
      if (adoption === 'not') return await next(e)
    } catch {
      // the adoption cannot be known: refuse
    }
    return { decision: 'deny', reason: FAILED }
  })
}
