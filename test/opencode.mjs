// Exercise the installed package and actual V2 model requests without an account.
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { lstatSync, realpathSync } from "node:fs"
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from "node:path"
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const id = 'opencode-orchestrate'
const skillFile = `skills/${id}/SKILL.md`

function sandboxParent() {
  const parent = realpathSync(tmpdir())
  const system = process.platform === "darwin" ? "/Library/Application Support/opencode"
    : process.platform === "win32" ? join(process.env.ProgramData, "opencode") : "/etc/opencode"
  const paths = [system]
  for (let dir = parent; ; dir = dirname(dir)) {
    for (const name of ["opencode.json", "opencode.jsonc", ".opencode", ".git"]) {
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
    throw new Error("Set TMPDIR to a trusted, user-owned directory")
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
  for (const path of ['package.json', 'index.js', 'LICENSE', skillFile]) {
    assert.ok(files.includes(path), `Missing from npm package: ${path}`)
  }
  const prefix = join(sandbox, 'consumer')
  npm('install', '--prefix', prefix, join(sandbox, pkg.filename))
  return join(prefix, 'node_modules', id)
}

// The only stand-in is the model: capture the OpenAI-compatible request and
// terminate the turn without tool calls. Do not print prompts or server auth.
async function recorder(cleanup, requests) {
  const server = createServer(async (req, res) => {
    if (req.method !== 'POST' || req.url !== '/v1/chat/completions') {
      res.writeHead(404).end()
      return
    }
    let raw = ''
    for await (const chunk of req.setEncoding('utf8')) raw += chunk
    const { messages, model } = JSON.parse(raw)
    requests.push(messages)
    res.writeHead(200, { 'Content-Type': 'text/event-stream' })
    for (const [delta, finish_reason] of [[{ role: 'assistant', content: 'Recorded.' }, null], [{}, 'stop']]) {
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
  await writeFile(join(env.XDG_CONFIG_HOME, 'opencode/opencode.json'), '{"update":"disable"}')
  const child = spawn(process.env.OPENCODE_BIN || 'opencode',
    ['serve', '--hostname', '127.0.0.1', '--port', '0'], { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] })
  cleanup.defer(async () => {
    for (const signal of ["SIGTERM", "SIGKILL"]) {
      if (!child.pid || child.exitCode !== null || child.signalCode !== null) return
      child.kill(signal)
      try {
        await once(child, "exit", { signal: AbortSignal.timeout(3000) })
        return
      } catch (error) {
        if (signal === "SIGKILL" || error.name !== "AbortError") throw error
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
    timeout.addEventListener("abort", () => reject(timeout.reason), { once: true })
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
  const sandbox = await mkdtemp(join(sandboxParent(), "orchestrate test-"))
  cleanup.defer(() => rm(sandbox, { recursive: true, force: true, maxRetries: 3 }))
  const plugin = install(sandbox)
  const cwd = join(sandbox, 'project')
  const requests = []
  const baseURL = await recorder(cleanup, requests)
  const plugins = [plugin]
  if (process.env.SUPERPOWERS_DIR) {
    const dir = resolve(process.env.SUPERPOWERS_DIR)
    plugins.unshift(dir)
    const { version } = JSON.parse(await readFile(join(dir, "package.json"), "utf8"))
    t.diagnostic(`Superpowers ${version}`)
  }
  await mkdir(join(cwd, '.opencode/skills'), { recursive: true })
  await writeFile(join(cwd, '.opencode/skills/fixture.md'), 'Keep the fixture marker.')
  const config = {
    model: 'local/recorder',
    providers: { local: {
      name: 'Local test', env: ['RECORDER_KEY'], package: '@opencode/ai/providers/openai-compatible',
      settings: { baseURL }, models: {
        recorder: { name: 'Default' },
        selected: { name: 'Selected', capabilities: { tools: true } },
      },
    } },
    permissions: [
      { action: '*', resource: '*', effect: 'deny' },
      { action: 'skill', resource: '*', effect: 'allow' },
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
  const input = () => requests.at(-1).flatMap(m => m.content).map(c => c?.text ?? c).join('\n')
  assert.ok(!input().includes(body))
  await api(`${path}/command`, { name: 'orchestrate', text: '' })
  await wait()
  assert.ok(input().includes(marker), 'Lost prior context')
  assert.ok(input().includes(body), 'Bundled skill did not reach the model')
  t.diagnostic('Bare command: same session, agent and model; prior text and skill reached provider')

  const text = '@general — keep $1 and !`printf literal`'
  await api(`${path}/command`, {
    name: 'orchestrate', text, delivery: 'queue',
    skills: [{ id: 'fixture' }, { id }], agents: [{ name: 'general' }],
    files: [{ uri: 'data:text/plain;base64,dGVzdA==', name: 'note.txt' }],
  })
  await wait()
  const users = (await api(`${path}/message?type=user&order=asc`)).data
  assert.equal(users.length, 3)
  assert.ok(users[2].text.startsWith(text))
  assert.equal(users[2].files[0].name, 'note.txt')
  assert.equal(users[2].agents[0].name, 'general')
  assert.deepEqual(users[2].skills.map(s => s.id), ['fixture', id])
  t.diagnostic('Arguments: literal text, file, agent and existing skill attachments preserved')

  const { data: denied } = await api('session', {
    title: 'Denied', permissions: [{ action: 'skill', resource: id, effect: 'deny' }],
  })
  await assert.rejects(api(`session/${denied.id}/command`, { name: 'orchestrate', text: '' }), /deni|permission/i)
  assert.equal((await api(`session/${denied.id}/message?type=user`)).data.length, 0)
  t.diagnostic('Denied skill: no user prompt submitted')

  const directory = join(sandbox, 'standalone')
  await mkdir(directory)
  await writeFile(join(directory, 'opencode.json'), JSON.stringify({
    ...config, skills: [join(plugin, 'skills')],
  }))
  const { data: manual } = await api('session', { title: 'Skill only', location: { directory }, ...selection })
  const prompt = "Use this skill explicitly."
  const before = requests.length
  await api(`session/${manual.id}/prompt`, { text: prompt, skills: [{ id }] })
  await wait(`session/${manual.id}`)
  assert.ok(requests.length > before, "No standalone provider request")
  assert.ok(input().includes(prompt))
  assert.ok(input().includes(body))
  assert.ok(!input().includes(marker), 'Session context leaked')
  const query = `?location[directory]=${encodeURIComponent(directory)}`
  assert.equal((await api(`skill${query}`)).data.find(s => s.id === id)?.autoinvoke, false)
  assert.ok(!(await api(`command${query}`)).data.some(c => c.name === 'orchestrate'))
  t.diagnostic('Standalone skill: explicitly loaded in another project without the plugin')
})
