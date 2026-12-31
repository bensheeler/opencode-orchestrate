// Exercise the installed package and actual V2 model requests without an account.
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { lstatSync, realpathSync } from 'node:fs'
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const id = 'opencode-orchestrate'
const skillFile = `skills/${id}/SKILL.md`
const hold = 'Pause this specific request for the interrupt test.'
const busy = 'Hold this turn until the handoff is queued.'
const leadMarker = 'Hold the orchestration lead.'
const childMarker = 'Hold the child session.'
const summary = '## Objective\n- Verify the blue fixture after compaction.'

function sandboxParent() {
  const parent = realpathSync(process.env.TMPDIR || process.env.XDG_RUNTIME_DIR || tmpdir())
  const system = process.platform === 'darwin' ? '/Library/Application Support/opencode'
    : process.platform === 'win32' ? join(process.env.ProgramData, 'opencode') : '/etc/opencode'
  const paths = [system]
  for (let dir = parent; ; dir = dirname(dir)) {
    for (const name of ['opencode.json', 'opencode.jsonc', '.opencode', '.git',
      '.agents/skills', '.claude/skills', 'AGENTS.md', 'CLAUDE.md', 'CONTEXT.md']) {
      paths.push(join(dir, name))
    }
    if (dirname(dir) === dir) break
  }
  for (const path of paths) {
    if (lstatSync(path, { throwIfNoEntry: false })) {
      throw new Error(`Inherited OpenCode configuration or project: ${path}`)
    }
  }
  const { uid, mode } = lstatSync(parent)
  if (process.getuid && (uid !== process.getuid() || (mode & 0o022))) {
    throw new Error('Set TMPDIR to a trusted, user-owned directory')
  }
  return parent
}

function install(sandbox) {
  const npm = (...args) => execFileSync('npm', [
    ...args, '--offline', '--ignore-scripts', '--no-audit', '--no-fund',
    '--cache', join(sandbox, 'npm-cache'),
  ], { cwd: root, encoding: 'utf8', timeout: 30_000 })
  const [pkg] = JSON.parse(npm('pack', '--json', '--pack-destination', sandbox))
  const files = pkg.files.map(f => f.path)
  assert.deepEqual(files.sort(), ['LICENSE', 'README.md', 'index.js', 'package.json', skillFile])
  const prefix = join(sandbox, 'consumer')
  npm('install', '--prefix', prefix, join(sandbox, pkg.filename))
  return join(prefix, 'node_modules', id)
}

// The only stand-in is the model: capture the OpenAI-compatible request and
// normally terminate without tool calls. Do not print prompts or server auth.
async function recorder(cleanup, requests, held, pending) {
  const server = createServer(async (req, res) => {
    if (req.method !== 'POST' || req.url !== '/v1/chat/completions') {
      res.writeHead(404).end()
      return
    }
    let raw = ''
    for await (const chunk of req.setEncoding('utf8')) raw += chunk
    const { messages, model, tools = [] } = JSON.parse(raw)
    requests.push({ messages, model, tools })
    for (const marker of [leadMarker, childMarker]) {
      if (pending.turns.has(marker) && asText(messages).includes(marker)) {
        pending.turns.get(marker).resolve()
        pending.turns.delete(marker)
        return
      }
    }
    // Hold only this turn, until the test interrupts it on the real server.
    if (asText(messages).endsWith(hold)) {
      held.resolve()
      return
    }
    if (asText(messages).endsWith(busy)) {
      pending.started.resolve()
      await pending.release.promise
    }
    res.writeHead(200, { 'Content-Type': 'text/event-stream' })
    // Try a real, normally allowed read after the cancellation. A provider
    // might emit a tool call even if the request no longer advertises it.
    if ((asText(messages).includes(leadMarker) || asText(messages).endsWith('Resume the fixture read.')) && !pending.attempted) {
      pending.attempted = true
      const call = { index: 0, id: 'read_fixture', type: 'function',
        function: { name: 'read', arguments: JSON.stringify({ path: 'fixture.txt' }) } }
      const delta = { role: 'assistant', tool_calls: [call] }
      const event = { id: 'local', model, object: 'chat.completion.chunk', created: 1,
        choices: [{ index: 0, delta, finish_reason: 'tool_calls' }] }
      res.end(`data: ${JSON.stringify(event)}\n\ndata: [DONE]\n\n`)
      return
    }
    const content = model === 'summary' ? summary : 'Recorded.'
    for (const [delta, finish_reason] of [[{ role: 'assistant', content }, null], [{}, 'stop']]) {
      const event = { id: 'local', model, object: 'chat.completion.chunk', created: 1,
        choices: [{ index: 0, delta, finish_reason }] }
      res.write(`data: ${JSON.stringify(event)}\n\n`)
    }
    res.end('data: [DONE]\n\n')
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  cleanup.use(server)
  cleanup.defer(() => server.closeAllConnections())
  return `http://127.0.0.1:${server.address().port}/v1`
}

function asText(messages) {
  return messages.flatMap(m => m.content).map(c => c?.text ?? c).join('\n')
}

async function start(cleanup, sandbox, cwd) {
  const password = randomUUID()
  const env = {
    PATH: process.env.PATH, HOME: join(sandbox, 'home'), TMPDIR: sandbox,
    OPENCODE_PASSWORD: password, RECORDER_KEY: 'local-fixture',
  }
  for (const key of ['CONFIG_HOME', 'DATA_HOME', 'STATE_HOME', 'CACHE_HOME', 'RUNTIME_DIR']) {
    env[`XDG_${key}`] = join(sandbox, key)
  }
  await mkdir(join(env.XDG_CONFIG_HOME, 'opencode'), { recursive: true })
  await writeFile(join(env.XDG_CONFIG_HOME, 'opencode/opencode.json'), JSON.stringify({
    update: 'disable',
    policies: [
      { action: 'provider.use', resource: '*', effect: 'deny' },
      { action: 'provider.use', resource: 'local', effect: 'allow' },
    ],
  }))
  const child = spawn(process.env.OPENCODE_BIN || 'opencode',
    ['serve', '--hostname', '127.0.0.1', '--port', '0'], { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] })
  cleanup.defer(async () => {
    for (const signal of ['SIGTERM', 'SIGKILL']) {
      if (!child.pid || child.exitCode !== null || child.signalCode !== null) return
      child.kill(signal)
      try {
        await once(child, 'exit', { signal: AbortSignal.timeout(3000) })
        return
      } catch (error) {
        if (signal === 'SIGKILL' || error.name !== 'AbortError') throw error
      }
    }
  })
  const base = await new Promise((resolve, reject) => {
    let output = ''
    function listen(data) {
      output += data
      const match = output.match(/listening on (http:\/\/127\.0\.0\.1:\d+)\s/)
      if (match) resolve(match[1])
    }
    child.stdout.on('data', listen)
    child.stderr.on('data', listen)
    child.once('error', reject)
    child.once('exit', code => reject(new Error(`OpenCode exited on startup (${code})`)))
    const timeout = AbortSignal.timeout(20_000)
    timeout.addEventListener('abort', () => reject(timeout.reason), { once: true })
  })
  return async (path, body) => {
    const res = await fetch(`${base}/api/${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`opencode:${password}`).toString('base64')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(20_000),
    })
    if (!res.ok) throw new Error(`${path}: ${res.status} ${(await res.text()).slice(0, 400)}`)
    if (res.status !== 204) return res.json()
  }
}

test('packed plugin in a private OpenCode V2 server', { timeout: 90_000 }, async t => {
  await using cleanup = new AsyncDisposableStack()
  const sandbox = await mkdtemp(join(sandboxParent(), 'orchestrate test-'))
  cleanup.defer(() => rm(sandbox, { recursive: true, force: true, maxRetries: 3 }))
  const plugin = install(sandbox)
  const cwd = join(sandbox, 'project')
  const requests = []
  const held = Promise.withResolvers()
  const pending = { started: Promise.withResolvers(), release: Promise.withResolvers(), turns: new Map() }
  const baseURL = await recorder(cleanup, requests, held, pending)
  cleanup.defer(pending.release.resolve)
  const plugins = [plugin]
  if (process.env.SUPERPOWERS_DIR) {
    const dir = resolve(process.env.SUPERPOWERS_DIR)
    plugins.unshift(dir)
    const { version } = JSON.parse(await readFile(join(dir, 'package.json'), 'utf8'))
    t.diagnostic(`Superpowers ${version}`)
  }
  await mkdir(join(cwd, '.opencode/skills'), { recursive: true })
  const sentinel = 'Local fixture read succeeded'
  await writeFile(join(cwd, 'fixture.txt'), sentinel)
  await writeFile(join(cwd, '.opencode/skills/fixture.md'), 'Keep the fixture marker.')
  const config = {
    model: 'local/recorder',
    compaction: { keep: { tokens: 0 } },
    agents: { compaction: { model: 'local/summary' } },
    providers: { local: {
      name: 'Local test', env: ['RECORDER_KEY'], package: '@opencode/ai/providers/openai-compatible',
      settings: { baseURL }, models: {
        recorder: { name: 'Default' },
        summary: { name: 'Summary' },
        selected: { name: 'Selected', capabilities: { tools: true } },
      },
    } },
    permissions: [
      { action: '*', resource: '*', effect: 'deny' },
      { action: 'skill', resource: '*', effect: 'allow' },
      { action: 'read', resource: 'fixture.txt', effect: 'allow' },
    ],
  }
  await writeFile(join(cwd, 'opencode.json'), JSON.stringify({ ...config, plugins }))
  const api = await start(cleanup, sandbox, cwd)
  t.diagnostic(`OpenCode ${(await api('info')).version}`)
  const selection = { agent: 'plan', model: { providerID: 'local', id: 'selected', variant: 'default' } }
  const { data: session } = await api('session', { title: 'Orchestration test', ...selection })
  const path = `session/${session.id}`
  const wait = async (target = path) => {
    await api(`experimental/${target}/wait`, {})
    const { data: current } = await api(target)
    assert.equal(current.outcome, 'succeeded')
    assert.equal(current.agent, selection.agent)
    assert.deepEqual(current.model, selection.model)
  }
  const marker = 'Agreed: keep blue. Do not change red. What does /orchestrate mean?'
  await api(`${path}/prompt`, { text: marker })
  await wait()
  // The prompt waits for plugin activation. Registry reads alone can race startup.
  const skills = (await api('skill')).data
  assert.equal(skills.some(s => s.id === 'using-superpowers'), Boolean(process.env.SUPERPOWERS_DIR))
  assert.equal(skills.find(s => s.id === id)?.autoinvoke, false)
  assert.equal((await api('command')).data.filter(c => c.name === 'orchestrate').length, 1)
  assert.ok(requests.length > 0)
  assert.ok(!JSON.stringify(requests).includes(id), 'Skill leaked into ordinary model input')
  t.diagnostic('Ordinary conversation: hidden skill, no injection')

  const skill = (await readFile(join(plugin, skillFile), 'utf8')).replaceAll('\r\n', '\n')
  const body = skill.split(/^---$/m).slice(2).join('---').trim()
  assert.ok(body)
  const input = () => asText(requests.at(-1).messages)
  assert.ok(!input().includes(body))
  await api(`${path}/command`, { name: 'orchestrate', text: '' })
  await wait()
  assert.equal(requests.at(-1).model, selection.model.id)
  assert.ok(input().includes(marker), 'Lost prior context')
  assert.ok(input().includes(body), 'Bundled skill did not reach the model')
  t.diagnostic('Bare command: same session, agent and model; prior text and skill reached provider')

  await api(`${path}/prompt`, { text: hold })
  const timeout = AbortSignal.timeout(10_000)
  timeout.addEventListener('abort', () => held.reject(timeout.reason), { once: true })
  await held.promise
  assert.equal((await api(`${path}/interrupt`, {})).interrupted, true)
  await api(`experimental/${path}/wait`, {})
  assert.equal((await api(path)).data.outcome, 'interrupted')
  const resume = 'Continue the agreed work.'
  await api(`${path}/prompt`, { text: resume })
  await wait()
  assert.ok(input().includes(resume))
  assert.equal(input().split(body).length - 1, 1)
  const followUp = (await api(`${path}/message?type=user&order=asc`)).data.at(-1)
  assert.equal(followUp.text, resume)
  assert.deepEqual(followUp.skills ?? [], [])
  t.diagnostic('Resume: historical skill retained with no new attachment on plain follow-up')

  const text = '@general — keep $1 and !`printf literal`'
  await api(`${path}/command`, {
    name: 'orchestrate', text, delivery: 'queue',
    skills: [{ id: 'fixture' }, { id }], agents: [{ name: 'general' }],
    files: [{ uri: 'data:text/plain;base64,dGVzdA==', name: 'note.txt' }],
  })
  await wait()
  const users = (await api(`${path}/message?type=user&order=asc`)).data
  assert.equal(users.length, 5)
  const last = users.at(-1)
  assert.ok(last.text.startsWith(text))
  assert.equal(last.files[0].name, 'note.txt')
  assert.equal(last.agents[0].name, 'general')
  assert.deepEqual(last.skills.map(s => s.id), ['fixture', id])
  t.diagnostic('Arguments: literal text, file, agent and existing skill attachments preserved')

  const { data: active } = await api('session', { title: 'Busy queue', ...selection })
  const target = `session/${active.id}`
  await api(`${target}/prompt`, { text: busy })
  AbortSignal.timeout(10_000).addEventListener('abort', () => pending.started.reject(new Error('Turn never started')))
  await pending.started.promise
  const count = requests.length
  const queued = 'Only after the active turn finishes.'
  await api(`${target}/command`, { name: 'orchestrate', text: queued, delivery: 'queue' })
  const inbox = (await api(`${target}/inbox`)).data
  assert.deepEqual(inbox.map(item => item.delivery), ['queue'])
  assert.equal(requests.length, count)
  pending.release.resolve()
  await wait(target)
  assert.equal(requests.length, count + 1)
  const history = input()
  assert.equal(history.split(body).length - 1, 1)
  assert.equal(history.split(queued).length - 1, 1)
  assert.ok(history.includes(busy))
  assert.ok(history.indexOf('Recorded.') > history.indexOf(busy))
  assert.ok(history.indexOf(queued) > history.indexOf('Recorded.'))
  assert.deepEqual((await api(`${target}/inbox`)).data, [])
  t.diagnostic('Busy session: command queued and delivered once after the active response')

  const { data: lead } = await api('session', { title: 'Interrupted lead', ...selection })
  const { data: child } = await api('session', { title: 'Worker', parentID: lead.id, ...selection })
  const parentPath = `session/${lead.id}`
  const childPath = `session/${child.id}`
  async function holdTurn(route, marker, args = {}) {
    const started = Promise.withResolvers()
    pending.turns.set(marker, started)
    await api(route, { text: marker, ...args })
    AbortSignal.timeout(10_000).addEventListener('abort', () => started.reject(new Error(marker)))
    await started.promise
  }
  await holdTurn(`${parentPath}/command`, leadMarker, { name: 'orchestrate' })
  assert.ok(requests.at(-1).tools.some(tool => tool.function.name === 'read'))
  await holdTurn(`${childPath}/prompt`, childMarker)
  assert.equal((await api(`${parentPath}/interrupt`, {})).interrupted, true)
  await api(`experimental/${parentPath}/wait`, {})
  const wake = requests.length
  assert.equal((await api(`${childPath}/interrupt`, {})).interrupted, true)
  await api(`experimental/${childPath}/wait`, {})
  await wait(parentPath)
  assert.ok(input().includes(leadMarker) && input().includes('Subagent cancelled'))
  assert.equal(pending.attempted, true)
  for (const request of requests.slice(wake)) {
    assert.equal(request.tools.length, 0, 'Child cancellation reopened tool access')
    assert.ok(!asText(request.messages).includes(sentinel))
  }
  assert.ok(input().includes('Orchestration paused'))
  await api(`${parentPath}/compact`, {})
  await wait(parentPath)
  await api(`${parentPath}/synthetic`, { text: 'A late worker report.' })
  await wait(parentPath)
  assert.ok(input().includes('A late worker report.') && input().includes(summary))
  assert.equal(requests.at(-1).tools.length, 0, 'Compaction cleared the pause')
  assert.ok(input().includes('Orchestration paused'))
  pending.attempted = false
  await api(`${parentPath}/prompt`, { text: 'Resume the fixture read.' })
  await wait(parentPath)
  assert.ok(requests.at(-1).tools.length)
  assert.ok(input().includes(sentinel), 'Same fixture read should work after resuming')
  assert.ok(!input().includes('Orchestration paused'))
  t.diagnostic('Child cancellation: interrupted lead has no tools until the next user turn')

  // Force the earlier handoff out of the window. Its history must not be
  // mistaken for the skill delivered by a later command in the same session.
  await api(`${path}/compact`, {})
  await wait()
  const after = 'What remains after compaction?'
  await api(`${path}/prompt`, { text: after })
  await wait()
  assert.ok(input().includes(after))
  assert.ok(input().includes(summary))
  assert.ok(!input().includes(marker))
  assert.ok(!input().includes(body))
  const checkpoint = 'Resume from .orchestrate/blue/progress.md'
  await api(`${path}/command`, { name: 'orchestrate', text: checkpoint })
  await wait()
  assert.ok(input().includes(checkpoint))
  assert.ok(input().includes(summary))
  assert.equal(input().split(body).length - 1, 1, 'Missing or duplicate skill after compaction')
  t.diagnostic('Compaction: a new command reattaches the full skill alongside the summary')

  const { data: denied } = await api('session', {
    title: 'Denied', permissions: [{ action: 'skill', resource: id, effect: 'deny' }],
  })
  await assert.rejects(api(`session/${denied.id}/command`, { name: 'orchestrate', text: '' }), /deni|permission/i)
  assert.equal((await api(`session/${denied.id}/message?type=user`)).data.length, 0)
  t.diagnostic('Denied skill: no user prompt submitted')

  async function project(title, settings) {
    const directory = join(sandbox, title)
    await mkdir(directory, { recursive: true })
    await writeFile(join(directory, 'opencode.json'), JSON.stringify({ ...config, ...settings }))
    const { data } = await api('session', { title, location: { directory }, ...selection })
    return { path: `session/${data.id}`, query: `?location[directory]=${encodeURIComponent(directory)}` }
  }
  const destination = join(sandbox, 'Skill only', '.opencode', skillFile)
  await mkdir(dirname(destination), { recursive: true })
  await copyFile(join(plugin, skillFile), destination)
  const manual = await project('Skill only')
  const prompt = 'Use this skill explicitly.'
  const before = requests.length
  await api(`${manual.path}/prompt`, { text: prompt, skills: [{ id }] })
  await wait(manual.path)
  assert.ok(requests.length > before, 'No standalone provider request')
  assert.ok(input().includes(prompt))
  assert.ok(input().includes(body))
  assert.ok(!input().includes(marker), 'Session context leaked')
  assert.equal((await api(`skill${manual.query}`)).data.find(s => s.id === id)?.autoinvoke, false)
  assert.ok(!(await api(`command${manual.query}`)).data.some(c => c.name === 'orchestrate'))
  t.diagnostic('Standalone skill: explicitly loaded in another project without the plugin')

  const template = 'Use the existing project command.'
  const prior = await project('Prior command', { plugins, commands: { orchestrate: { template } } })
  await api(`${prior.path}/prompt`, { text: 'Check command precedence.' })
  await wait(prior.path)
  await api(`${prior.path}/command`, { name: 'orchestrate', text: '' })
  await wait(prior.path)
  assert.ok(input().includes(template))
  assert.ok(!input().includes(body))

  const dir = join(sandbox, 'Prior skill', '.opencode/skills', id)
  await mkdir(dir, { recursive: true })
  await writeFile(join(dir, 'SKILL.md'), '---\nname: unrelated\ndisable-model-invocation: true\n---\nOther.')
  const conflict = await project('Prior skill', { plugins })
  await api(`${conflict.path}/prompt`, { text: 'Check skill precedence.' })
  await wait(conflict.path)
  assert.equal((await api(`skill${conflict.query}`)).data.find(s => s.id === id)?.name, 'unrelated')
  await assert.rejects(api(`${conflict.path}/command`, { name: 'orchestrate', text: '' }), /differs from the bundled definition/)
  assert.equal((await api(`${conflict.path}/message?type=user`)).data.length, 1)
  t.diagnostic('Existing project command runs; a conflicting project skill prevents submission')
})
