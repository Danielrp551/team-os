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
  '/acme/app/.git/head': 'ref: refs/heads/feature\n',
  '/acme/app/.team-os/adoption.json': '{"company":{"prefix":"ACME","deny":[],"sharedBranches":["main"],"production":[{"pattern":"Bash(acmectl deploy * --env prod*)","matches":"acmectl deploy api --env prod","notMatches":"acmectl deploy api --env staging"}]}}',
  '/acme/odd/.git': 'dir',
  '/acme/odd/agents.md': BLOCK,
  '/acme/odd/.team-os/adoption.json': '<<<<<<< HEAD\n{}\n=======\n',
  '/acme/plain/.git': 'dir',
  '/acme/plain/agents.md': '# no block\n',
  '/acme/broken/.git': 'dir',
  '/acme/broken/agents.md': 'dir',
  '/acme/broken/.team-os/adoption.json': '{}',
  '/acme/plain/.team-os/adoption.json': '{}',
}
const MTIME: Record<string, number> = {}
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
    const k = key(e.path)
    // a folder that holds a listed file is a folder too
    const f = FILES[k] ?? (Object.keys(FILES).some((x) => x.startsWith(`${k}/`)) ? 'dir' : undefined)
    if (f === undefined) throw new Error(`stat ${e.path} failed: ENOENT`)
    return { value: { kind: f === 'dir' ? 'dir' : 'file', size: 0, mtimeMs: MTIME[key(e.path)] ?? 0 } }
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
  expect(status.at(-1)).toBe('guards on')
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

// D-7, D-8: a real call that a guard would ask about is refused the first time, with the reason and how to go on;
// the same call again is asked. A query names no call, so it is asked and consumes nothing.

test('D-7: the first ask of a real call is refused with the reason, and the same call again is asked', async ($, on) => {
  world(on, { cwd: '/acme/app' })
  const asked: any[] = []
  on('classic.PermissionRequest', (_: any, e: any) => {
    asked.push(e)
    return { hookSpecificOutput: { hookEventName: 'PermissionRequest', decision: { behavior: 'deny', message: 'the test says no' } } }
  })
  on('tool.call', () => ({ result: { text: 'ran' } }))
  const first: any = await $.tool.call({ tool: 'Bash', command: 'git commit --no-verify -m x' })
  expect(String(first.text)).toContain('TO-GIT-5')
  expect(String(first.text)).toContain('run the same command again')
  expect(asked.length).toBe(0)
  await $.tool.call({ tool: 'Bash', command: 'git commit --no-verify -m x' })
  expect(asked.length).toBe(1)
})

test('D-7: a changed command, or the same one in a subagent, is refused once again', async ($, on) => {
  world(on, { cwd: '/acme/app' })
  const asked: any[] = []
  on('classic.PermissionRequest', (_: any, e: any) => {
    asked.push(e)
    return { hookSpecificOutput: { hookEventName: 'PermissionRequest', decision: { behavior: 'deny', message: 'no' } } }
  })
  on('tool.call', () => ({ result: { text: 'ran' } }))
  await $.tool.call({ tool: 'Bash', command: 'git commit --no-verify -m x' })
  const other: any = await $.tool.call({ tool: 'Bash', command: 'git commit --no-verify -m y' })
  expect(String(other.text)).toContain('run the same command again')
  const sub: any = await $.tool.call({ tool: 'Bash', command: 'git commit --no-verify -m x', agentId: 'a1' })
  expect(String(sub.text)).toContain('run the same command again')
  expect(asked.length).toBe(0)
})

test('D-7: a query is asked and does not use up the first refusal', async ($, on) => {
  world(on, { cwd: '/acme/app' })
  on('tool.call', () => ({ result: { text: 'ran' } }))
  const q = await check($, 'git commit --no-verify -m x')
  expect(q.decision).toBe('ask')
  const first: any = await $.tool.call({ tool: 'Bash', command: 'git commit --no-verify -m x' })
  expect(String(first.text)).toContain('run the same command again')
})

test('D-7: a refusal is never turned into an ask, however often it comes', async ($, on) => {
  world(on, { cwd: '/acme/app' })
  on('tool.call', () => ({ result: { text: 'ran' } }))
  for (let k = 0; k < 2; k++) {
    const r: any = await $.tool.call({ tool: 'Bash', command: 'git push -f origin feature' })
    expect(String(r.text)).toContain('TO-GIT-4')
    expect(String(r.text)).not.toContain('run the same command again')
  }
})

test('D-7: under an engine deny, the repeated call stays a deny and nobody is asked', async ($, on) => {
  world(on, { cwd: '/acme/app', verdict: 'deny' })
  const asked: any[] = []
  on('classic.PermissionRequest', (_: any, e: any) => {
    asked.push(e)
    return { hookSpecificOutput: { hookEventName: 'PermissionRequest', decision: { behavior: 'allow' } } }
  })
  on('tool.call', () => ({ result: { text: 'ran' } }))
  for (let k = 0; k < 2; k++) {
    const r: any = await $.tool.call({ tool: 'Bash', command: 'git commit --no-verify -m x' })
    expect(JSON.stringify(r)).not.toContain('ran')
  }
  expect(asked.length).toBe(0)
})

// F3: production commands, through the mod's list of production programs (AE14, D-8).

test('F3: a production command with no git is refused once with TO-WRK-6, then asked', async ($, on) => {
  world(on, { cwd: '/acme/app' })
  const asked: any[] = []
  on('classic.PermissionRequest', (_: any, e: any) => {
    asked.push(e)
    return { hookSpecificOutput: { hookEventName: 'PermissionRequest', decision: { behavior: 'deny', message: 'no' } } }
  })
  on('tool.call', () => ({ result: { text: 'ran' } }))
  const first: any = await $.tool.call({ tool: 'Bash', command: 'acmectl deploy api --env prod' })
  expect(String(first.text)).toContain('TO-WRK-6')
  expect(String(first.text)).toContain('run the same command again')
  await $.tool.call({ tool: 'Bash', command: 'acmectl deploy api --env prod' })
  expect(asked.length).toBe(1)
  const staging: any = await $.tool.call({ tool: 'Bash', command: 'acmectl deploy api --env staging' })
  expect(JSON.stringify(staging)).toContain('ran')
})

test('F3: from a folder that is not adopted, a cd into an adopted repository is judged by its patterns', async ($, on) => {
  world(on, { cwd: '/acme/plain' })
  on('tool.call', () => ({ result: { text: 'ran' } }))
  const r: any = await $.tool.call({ tool: 'Bash', command: 'cd /acme/app && acmectl deploy api --env prod' })
  expect(String(r.text)).toContain('TO-WRK-6')
})

test('F3: a malformed adoption.json refuses nothing', async ($, on) => {
  world(on, { cwd: '/acme/odd' })
  expect((await check($, 'ls -la')).decision).toBe('allow')
  expect((await check($, 'acmectl deploy api --env prod')).decision).toBe('allow')
  // a cd reads the command in full, so the malformed file is really read
  expect((await check($, 'cd /acme/odd && acmectl deploy api --env prod')).decision).toBe('allow')
})

test('F3: an edited adoption.json is read again', async ($, on) => {
  world(on, { cwd: '/acme/app' })
  on('tool.call', () => ({ result: { text: 'ran' } }))
  const before: any = await $.tool.call({ tool: 'Bash', command: 'acmeadm db migrate' })
  expect(JSON.stringify(before)).toContain('ran')
  const k = '/acme/app/.team-os/adoption.json'
  const old = FILES[k]
  FILES[k] = '{"company":{"production":[{"pattern":"Bash(acmeadm db migrate:*)"}]}}'
  MTIME[k] = 2
  try {
    const after: any = await $.tool.call({ tool: 'Bash', command: 'acmeadm db migrate' })
    expect(String(after.text)).toContain('TO-WRK-6')
  } finally {
    FILES[k] = old
    delete MTIME[k]
  }
})
