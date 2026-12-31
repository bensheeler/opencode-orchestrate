import { readFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"

const id = "opencode-orchestrate"
const path = fileURLToPath(new URL(`./skills/${id}/SKILL.md`, import.meta.url))
const handoff = "Use the attached orchestration skill to carry out the agreed task in this conversation. Respect the scope and constraints we discussed."

async function bundledSkill() {
  const markdown = (await readFile(path, "utf8")).replaceAll("\r\n", "\n")
  // This package owns the three-line header; only accept its plain scalar format.
  const header = /^---\nname: (.+)\ndescription: (Use when [^:\n]+)\ndisable-model-invocation: true\n---\n/.exec(markdown)
  const content = header && markdown.slice(header[0].length).trim()
  if (!content || header[1] !== id) throw new Error(`Invalid bundled SKILL.md: ${path}`)
  return { id, name: id, description: header[2], autoinvoke: false, path, content }
}

async function guardInterruptions(ctx) {
  // Compaction drops both the command metadata and the interrupted idle
  // entry. Retain only the command state until a new user turn arrives.
  const compacted = new Map()
  async function state({ sessionID, messages }) {
    const previous = compacted.get(sessionID)
    if (!previous && !messages.some(message => message.metadata?.[id] === true)) return
    // Provider messages omit idle outcomes; the stored context includes them.
    const history = await ctx.session.context({ sessionID })
    const turn = history.findLastIndex(message => message.type === "user")
    const user = history[turn]
    if (user && (user.metadata?.[id] !== true || !user.skills?.some(skill => skill.id === id))) {
      compacted.delete(sessionID)
      return
    }
    if (!user && !previous) return
    const command = user?.id ?? previous.command
    const interrupted = history.some((message, i) =>
      i > turn && message.type === "idle" && message.outcome === "interrupted")
    const alreadyPaused = previous?.paused && previous.command === command
    return { command, paused: interrupted || Boolean(alreadyPaused) }
  }
  await ctx.session.hook("compaction", async event => {
    const current = await state(event)
    if (current) compacted.set(event.sessionID, current)
  })
  await ctx.session.hook("context", async event => {
    if (!(await state(event))?.paused) return
    for (const name of Object.keys(event.tools)) delete event.tools[name]
    event.system.push({
      type: "text",
      text: "Orchestration paused: the lead was interrupted. Report the pause and any outstanding work. Wait for the user to resume.",
    })
  })
}

export default {
  id,
  async setup(ctx) {
    const skill = await bundledSkill()
    await ctx.skill.transform(editor => {
      if (!editor.get(id)) editor.add({ ...skill })
    })

    const commands = (await ctx.command.list()).data
    if (commands.some(command => command.name === "orchestrate")) return
    await guardInterruptions(ctx)
    await ctx.command.transform(editor => {
      editor.add({
        name: "orchestrate",
        description: "Hand off the agreed task to the current conversation",
        async execute({ sessionID, prompt, delivery }) {
          await ctx.permission.assert({ sessionID, action: "skill", resources: [id] })
          const active = (await ctx.skill.list()).data.find(item => item.id === id)
          if (!active || Object.keys(skill).some(key => active[key] !== skill[key])) {
            throw new Error(`Skill ${id} is missing or differs from the bundled definition`)
          }

          const skills = [...(prompt.skills ?? [])]
          if (!skills.some(item => item.id === id)) skills.push({ id })
          const text = prompt.text ? `${prompt.text}\n\n${handoff}` : handoff
          const metadata = { ...prompt.metadata, [id]: true }
          await ctx.session.prompt({ ...prompt, sessionID, delivery, skills, text, metadata })
        },
      })
    })
  },
}
