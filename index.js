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

export default {
  id,
  async setup(ctx) {
    const skill = await bundledSkill()
    await ctx.skill.transform(editor => {
      if (!editor.get(id)) editor.add({ ...skill })
    })

    const commands = (await ctx.command.list()).data
    if (commands.some(command => command.name === "orchestrate")) return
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
          await ctx.session.prompt({ ...prompt, sessionID, delivery, skills, text })
        },
      })
    })
  },
}
