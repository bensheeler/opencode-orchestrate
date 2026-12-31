import assert from "node:assert/strict"
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test from "node:test"
import { fileURLToPath, pathToFileURL } from "node:url"
import plugin from "opencode-orchestrate"

const id = "opencode-orchestrate"
const skillFile = `skills/${id}/SKILL.md`
const sessionID = "ses_current"

async function host({ adapter = plugin, commands = [], skills = [], denied = false } = {}) {
  const prompts = []
  const checks = []
  const history = []
  let onContext
  const get = key => skills.find(skill => skill.id === key)
  await adapter.setup({
    skill: {
      list: async () => ({ data: structuredClone(skills) }),
      transform: async edit => edit({ get, add: skill => skills.push(structuredClone(skill)) }),
    },
    command: {
      list: async () => ({ data: commands }),
      transform: async edit => edit({ add: command => commands.push(command) }),
    },
    permission: {
      async assert(input) {
        checks.push(input)
        if (denied) throw new Error("denied")
      },
    },
    session: {
      prompt: async input => { prompts.push(input) },
      hook: async (name, callback) => {
        if (name === "context") onContext = callback
      },
      context: async input => {
        assert.deepEqual(input, { sessionID })
        return history
      },
    },
  })
  function invoke(prompt = { text: "" }, delivery = "steer") {
    const command = commands.find(c => c.name === "orchestrate")
    assert.ok(command, "missing /orchestrate")
    return command.execute({ sessionID, prompt, delivery })
  }
  return { commands, skills, prompts, checks, invoke, history, onContext }
}

test("setup registers just the hidden bundled body and command without prompting", async () => {
  const { commands, skills, prompts, checks } = await host()
  assert.equal(plugin.id, id)
  assert.deepEqual(commands.map(c => c.name), ["orchestrate"])
  assert.deepEqual([checks, prompts], [[], []])
  const path = fileURLToPath(new URL(`../${skillFile}`, import.meta.url))
  const md = (await readFile(path, "utf8")).replaceAll("\r\n", "\n")
  const description = md.match(/^description: (.+)$/m)[1]
  const content = md.slice(md.indexOf("\n---\n") + 5).trim()
  assert.deepEqual(skills, [{ id, name: id, description, autoinvoke: false, path, content }])
})

test("checks permission then submits one same-session handoff preserving offsets and attachments", async () => {
  const { invoke, prompts, checks } = await host()
  const prompt = {
    text: "@a @file $other\n  !`literal`  ",
    metadata: { source: "fixture" },
    agents: [{ name: "a", mention: { start: 0, end: 2, text: "@a" } }],
    files: [{ uri: "file:///file", mention: { start: 3, end: 8, text: "@file" } }],
    skills: [{ id: "other", mention: { start: 9, end: 15, text: "$other" } }],
  }
  await invoke(structuredClone(prompt), "queue")
  assert.deepEqual(checks, [{ sessionID, action: "skill", resources: [id] }])
  assert.equal(prompts.length, 1)
  const { text, ...rest } = prompts[0]
  assert.ok(text.startsWith(prompt.text))
  assert.match(text.slice(prompt.text.length), /orchestrat/i)
  assert.deepEqual({ ...rest, text: prompt.text }, {
    ...prompt, sessionID, delivery: "queue", skills: [...prompt.skills, { id }],
    metadata: { source: "fixture", [id]: true },
  })
})

test("empty arguments hand off the discussion using steer delivery", async () => {
  const { invoke, prompts } = await host()
  await invoke()
  assert.match(prompts[0].text, /orchestrat/i)
  assert.deepEqual(prompts, [{ sessionID, delivery: "steer", text: prompts[0].text, skills: [{ id }], metadata: { [id]: true } }])
})

test("only an interrupted command turn pauses, across repeated background wakes", async () => {
  const { history, invoke, prompts, onContext } = await host()
  await invoke()
  const command = { type: "user", id: "first", metadata: prompts[0].metadata, skills: prompts[0].skills }
  const idle = { type: "idle", outcome: "succeeded" }
  const interrupted = { type: "idle", outcome: "interrupted" }
  const notice = { type: "synthetic" }
  async function check(paused) {
    const event = { sessionID, messages: [command, notice], tools: { shell: {}, edit: {} }, system: [] }
    await onContext(event)
    assert.deepEqual(Object.keys(event.tools), paused ? [] : ["shell", "edit"])
    assert.equal(event.system.length, paused ? 1 : 0)
  }
  history.push(interrupted, command, idle, notice)
  await check(false)
  history.push(interrupted, notice)
  await check(true)
  history.push(idle, notice)
  await check(true)
  history.push({ type: "user", text: "New task" }, interrupted, notice)
  await check(false)
  history.push(command)
  await check(false)
})

test("an existing skill mention survives without a duplicate", async () => {
  const { invoke, prompts } = await host()
  const text = `$${id}`
  const skills = [{ id, mention: { text, start: 0, end: text.length } }]
  await invoke({ text, skills: structuredClone(skills) })
  assert.deepEqual(prompts[0].skills, skills)
})

test("an existing command wins", async () => {
  const prior = { name: "orchestrate", description: "Existing" }
  const { commands, onContext } = await host({ commands: [prior] })
  assert.equal(onContext, undefined)
  assert.deepEqual(commands, [prior])
})

test("an existing conflicting skill stays registered and blocks handoff", async () => {
  const prior = { id, name: id, path: "/other/SKILL.md", content: "Other" }
  const { skills, invoke, prompts } = await host({ skills: [prior] })
  assert.deepEqual(skills, [prior])
  await assert.rejects(invoke(), /opencode-orchestrate/)
  assert.deepEqual(prompts, [])
})

for (const [reason, change] of Object.entries({
  missing: skills => skills.pop(),
  replaced: skills => { skills[0].content = "Other" },
  redirected: skills => { skills[0].path = "/other/SKILL.md" },
  visible: skills => { skills[0].autoinvoke = true },
})) {
  test(`rejects a ${reason} skill at invocation without submitting`, async () => {
    const { skills, invoke, prompts } = await host()
    assert.equal(skills.length, 1)
    change(skills)
    await assert.rejects(invoke(), /opencode-orchestrate/)
    assert.deepEqual(prompts, [])
  })
}

test("permission denial propagates without submitting", async () => {
  const { invoke, prompts } = await host({ denied: true })
  await assert.rejects(invoke(), /denied/)
  assert.deepEqual(prompts, [])
})

test("loads CRLF relative to the module and rejects damaged bundles", async t => {
  const root = await mkdtemp(join(tmpdir(), "orchestrate-"))
  t.after(() => rm(root, { recursive: true, force: true }))
  const entry = join(root, "index.mjs")
  await copyFile(new URL("../index.js", import.meta.url), entry)
  await mkdir(join(root, "skills", id), { recursive: true })
  const file = join(root, skillFile)
  const header = `---\nname: ${id}\ndescription: Use when testing\ndisable-model-invocation: true\n---\n`
  const md = header + "\nFirst\n---\nLast\n"
  await writeFile(file, md.replaceAll("\n", "\r\n"))
  const { default: adapter } = await import(pathToFileURL(entry))
  const { skills } = await host({ adapter })
  assert.deepEqual(skills, [{
    id, name: id, description: "Use when testing", path: file,
    autoinvoke: false, content: "First\n---\nLast",
  }])
  for (const damaged of [header, "Body only", md.replace(id, "other"), md.replace("true", "false"),
    md.replace("Use when testing", ""), md.replace("\n---\n", "\n")]) {
    await writeFile(file, damaged)
    await assert.rejects(host({ adapter }), /SKILL\.md/)
  }
})
