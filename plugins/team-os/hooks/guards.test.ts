// The mod's adapter, under `claude plugin test`: what reaches Claude Code for each answer, the status line,
// and the failure handler. The decisions themselves are tested in the core repository's tests/hooks.
// Covers AE28 and AE30 of the hooks initiative's spec.

import { expect, test } from 'claude-code/testing'

const BLOCK = '<!-- team-os:begin -->\n- **Standard:** core team-os · company acme\n<!-- team-os:end -->\n'

// An invented filesystem: an adopted repository, one that is not, and one whose AGENTS.md is a folder.
// Paths are absolute on every platform; a drive letter the engine adds on Windows is ignored.
const FILES: Record<string, string | 'dir'> = {
  '/acme/app/.git': 'dir',
  '/acme/app/agents.md': BLOCK,
  '/acme/plain/.git': 'dir',
  '/acme/plain/agents.md': '# no block\n',
  '/acme/broken/.git': 'dir',
  '/acme/broken/agents.md': 'dir',
}
const key = (p: string) => p.replace(/\\/g, '/').replace(/^[A-Za-z]:/, '').toLowerCase()

/** The engine beneath the mod: the folder, the files, the status line and the engine's own verdict. */
function world(on: any, opts: { cwd: string; verdict?: 'allow' | 'ask' | 'deny'; failFirstCwd?: boolean; statDenied?: boolean }) {
  const status: (string | undefined)[] = []
  let cwdCalls = 0
  on('session.cwd', () => {
    cwdCalls++
    if (opts.failFirstCwd && cwdCalls === 1) throw new Error('a seeded failure')
    return { value: opts.cwd }
  })
  on('fs.stat', (_: any, e: any) => {
    if (opts.statDenied) throw new Error(`stat ${e.path} failed: EACCES`)
    const f = FILES[key(e.path)]
    if (f === undefined) throw new Error(`stat ${e.path} failed: ENOENT`)
    return { value: { kind: f === 'dir' ? 'dir' : 'file', size: 0, mtimeMs: 0 } }
  })
  on('fs.read', (_: any, e: any) => {
    const f = FILES[key(e.path)]
    if (f === undefined || f === 'dir') throw new Error(`read ${e.path} failed: EISDIR`)
    return { value: f }
  })
  on('ui.status', (_: any, e: any) => {
    status.push(e.text)
    return { value: undefined }
  })
  on('tool.check', () => ({ decision: opts.verdict ?? 'allow' }))
  return status
}

const check = ($: any, command: string, tool = 'Bash') => $.tool.check({ tool, input: { command } })

test('a refusal reaches Claude Code as a deny with its rule', async ($, on) => {
  world(on, { cwd: '/acme/app' })
  const v = await check($, 'git add -A')
  expect(v.decision).toBe('deny')
  expect(String(v.reason)).toContain('TO-GIT-2')
})

test('PowerShell is guarded too', async ($, on) => {
  world(on, { cwd: '/acme/app' })
  const v = await check($, '& git add -A', 'PowerShell')
  expect(v.decision).toBe('deny')
})

test('an ask reaches Claude Code as an ask', async ($, on) => {
  world(on, { cwd: '/acme/app' })
  const v = await check($, 'git add $FILES')
  expect(v.decision).toBe('ask')
  expect(String(v.reason)).toContain('could not be read')
})

test('an ask under an engine deny stays a deny', async ($, on) => {
  world(on, { cwd: '/acme/app', verdict: 'deny' })
  const v = await check($, 'git add $FILES')
  expect(v.decision).toBe('deny')
})

test('a pass keeps the engine verdict', async ($, on) => {
  world(on, { cwd: '/acme/app', verdict: 'ask' })
  const v = await check($, 'git add src/a.ts')
  expect(v.decision).toBe('ask')
})

test('outside an adopted repository, staging everything passes', async ($, on) => {
  world(on, { cwd: '/acme/plain' })
  const v = await check($, 'git add -A')
  expect(v.decision).toBe('allow')
})

test('the status line is set in an adopted repository', async ($, on) => {
  const status = world(on, { cwd: '/acme/app' })
  await check($, 'git status')
  expect(status.at(-1)).toBe('team-os: guards on')
})

test('the status line is cleared outside an adopted repository', async ($, on) => {
  const status = world(on, { cwd: '/acme/plain' })
  await check($, 'git status')
  expect(status.at(-1)).toBeUndefined()
})

test('a guard that fails in an adopted repository refuses, saying how to turn team-os off', async ($, on) => {
  world(on, { cwd: '/acme/app', failFirstCwd: true })
  const v = await check($, 'git status')
  expect(v.decision).toBe('deny')
  expect(String(v.reason)).toContain('enabledPlugins')
})

test('a guard that fails outside an adopted repository keeps the engine verdict', async ($, on) => {
  world(on, { cwd: '/acme/plain', failFirstCwd: true })
  const v = await check($, 'git status')
  expect(v.decision).toBe('allow')
})

test('a guard that fails where AGENTS.md cannot be read refuses', async ($, on) => {
  world(on, { cwd: '/acme/broken', failFirstCwd: true })
  const v = await check($, 'git status')
  expect(v.decision).toBe('deny')
})

test('where AGENTS.md cannot be read, staging everything is still refused', async ($, on) => {
  world(on, { cwd: '/acme/broken' })
  const v = await check($, 'git add -A')
  expect(v.decision).toBe('deny')
  expect(String(v.reason)).toContain('could not be read')
})

test('a file error never refuses a command no guard concerns', async ($, on) => {
  world(on, { cwd: '/acme/plain', statDenied: true })
  const v = await check($, 'ls -la')
  expect(v.decision).toBe('allow')
})

test('a file error refuses a git command, because the adoption cannot be known', async ($, on) => {
  world(on, { cwd: '/acme/app', statDenied: true })
  const v = await check($, 'git status')
  expect(v.decision).toBe('deny')
})
