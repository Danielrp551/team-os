// The team-os mod: the guards of the standard, before each shell call of a session.
// The decisions live in the pure reader (../lib); this module only reads the context through $ and answers.
// See docs/initiatives/hooks/ in the team-os core repository.

import type { Register } from 'claude-code'
import { judgeShell, concerns } from '../lib/guards.mjs'
import { repoOf, adoptionOf } from '../lib/where.mjs'
import { createOnce, callKey, AGAIN } from '../lib/once.mjs'
import { programsOf } from '../lib/production.mjs'

// The engine draws a plugin's status line as "⚠ <plugin>: <text>" (seen in Claude Code 2.1.355),
// so the text leaves the name out and the person reads "team-os: guards on".
const ON = 'guards on'

const FAILED =
  'team-os: a guard failed, so this call is refused in a repository that adopted team-os. ' +
  'Tell the person. To work without team-os in this folder, they can turn the plugin off for it: ' +
  'add "enabledPlugins": { "team-os@<marketplace>": false } to .claude/settings.local.json, ' +
  'with the marketplace they installed team-os from.'

type Io = { kind(p: string): Promise<'file' | 'dir' | null>; read(p: string): Promise<string> }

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
  }
}

const shellOf = (tool: string) => (tool === 'PowerShell' ? 'powershell' : 'bash')

// The calls this session refused instead of asking (D-7, D-8): in auto mode the dialog shows Claude Code's
// own text and the agent never receives an ask's reason, so the first time the agent reads why and what to do.
const seen = createOnce()

// The production programs of the session folder's repository, for the quick reject (F3). Read again when
// adoption.json's modification time changes; a missing file is looked for again on every call. A command
// that changes folder is read in full, because it may reach another repository's patterns.
const MOVES = /(^|[;&|({\s'"`])(cd|pushd|chdir|set-location|sl|push-location)(\s|$)|\benv\s+(-[a-zA-Z]*C|--chdir)/i
let repoFor: { cwd: string; repo: string | null } | null = null
let programsFor: { file: string; mtime: number | null; programs: string[] } | null = null
async function programsOfCwd($: any, cwd: string, io: Io): Promise<string[]> {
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
    if (programsFor && programsFor.file === file && programsFor.mtime === mtime) return programsFor.programs
    let programs: string[] = []
    if (mtime !== null) {
      try {
        const list = JSON.parse(await $.fs.read(file))?.company?.production
        if (Array.isArray(list)) {
          programs = programsOf(list.map((x: any) => x?.pattern).filter((p: any) => typeof p === 'string' && /^(Bash|PowerShell)\(.+\)$/s.test(p)))
        }
      } catch {
        programs = [] // a malformed file guards no production; the validator reports it (REP-09)
      }
    }
    programsFor = { file, mtime, programs }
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
  showStatus($, adopted ? ON : undefined)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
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
    const readAll = MOVES.test(command)
    if (!readAll && !concerns(command, programs)) {
      try {
        await statusFor($, cwd, ioOf($))
      } catch {
        // the status line is a sign, not a guard: a failure here must not refuse a command no guard concerns
      }
      return next(e)
    }
    const r = await judgeShell(command, shellOf(e.tool), cwd, ioOf($), {}, programs, { readAll })
    try {
      showStatus($, r.startAdopted ? ON : undefined)
      shownFor = cwd
    } catch {
      // as above: the status line never decides a call
    }
    if (r.answer === 'refuse') return { decision: 'deny', reason: r.reason }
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
}
