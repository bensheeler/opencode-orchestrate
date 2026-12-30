# opencode-orchestrate

**Discuss the problem. Agree on a direction. Type `/orchestrate`.**

Hand an agreed task to the current OpenCode V2 conversation. The same agent
keeps the context, plans the work, delegates independent parts when useful,
and checks the combined result. It can do the work itself, too.

## Try it locally

This is an unpublished preview. In a project where you want to try it, add
the **directory** of this checkout to `plugins` in `opencode.json` or
`opencode.jsonc`. Keep any existing entries.

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["/absolute/path/to/opencode-orchestrate"]
}
```

Start OpenCode in that project. No build, npm install, additional service
or agent configuration is required. Use an agent with the permissions the
task needs. For example, in a scratch project with Python installed:

```text
You: How could we clean up a list of labels? Discuss options only.
     [Discuss the trade-offs.]
You: Let's trim and lowercase, drop blanks, and keep the first occurrence
     of each label. Preserve order. Add clean.py and unittest coverage.
     No CSV support, dependencies or Git operations. Wait for my signal.
You: /orchestrate
```

In the terminal, select the command with Enter, then press Enter to submit.
You can add a constraint before submitting, e.g. `/orchestrate keep it local`.
Ordinary messages, including quoted commands, don't trigger the plugin.
To uninstall, remove the plugin entry and save. OpenCode reloads the project
configuration automatically. Earlier messages stay in the conversation.

## What to expect

- The lead makes reversible choices and asks about missing decisions that
  would change the result. It reports milestones, evidence and remaining gaps.
- It uses existing agent profiles and their configured or inherited models.
  Describe a preference in the conversation, such as “work solo” or “use our
  read-only reviewer.” There's no required team, provider or Superpowers setup.
- For longer tasks, look for a checkpoint in approved scratch space or
  `.orchestrate/<run>/progress.md` if allowed. Keep local notes out of Git.
  After an interruption, confirm workers have stopped. If context has been
  compacted, the original instructions may be gone. In the same conversation,
  use `/orchestrate continue from the checkpoint and rerun the checks` to attach
  them again. Supply the record's path if needed. Look for **fresh** evidence.
- The command checks the `opencode-orchestrate` skill permission. It doesn't
  grant tool access, switch agents or set a persistent mode. Use host permissions
  to enforce limits, including on workers. Workers can share the checkout.

**Limits:** The plugin delivers instructions. Planning, safe delegation,
checkpoints and verification depend on the model. The handoff stays in
conversation history. There is no automatic recovery or group stop button;
a worker result can wake an interrupted lead. Check active jobs before
reusing a workspace. Avoid another command or skill with the same name.

### Skill only

To use the [Markdown skill](skills/opencode-orchestrate/SKILL.md) on its own,
copy its directory to `.opencode/skills/opencode-orchestrate/` **instead of**
enabling the plugin. Select `@opencode-orchestrate` in the prompt and ask it
to orchestrate the agreed work. This gives you the instructions without the
slash command.

## Development

Use Node.js 24 and npm. No dependency installation is necessary.

```sh
npm test
npm run test:opencode
npm pack --dry-run
```

`test:opencode` needs `opencode` on `PATH` or `OPENCODE_BIN` set to its
absolute path. It installs the packed plugin offline and uses a private
server, fresh HOME/XDG directories and a loopback recording provider. It
needs no model account. Set `SUPERPOWERS_DIR` to a trusted local package
directory to include Superpowers in the test.

Use a trusted temporary directory outside a project with no inherited OpenCode
configuration or managed overrides. The test checks `TMPDIR`, then
`XDG_RUNTIME_DIR`, then the OS default. If Unix only offers shared `/tmp`,
use a private directory:

```sh
scratch=$(mktemp -d)
TMPDIR="$scratch" npm run test:opencode
rmdir "$scratch"
```

Tested on OpenCode 2.6.7 and 2.7.0 on Linux. See the [test results](docs/evaluation/results.md)
for the distinction between host tests and live runs.

[Design](docs/architecture.md) · [Superpowers audit](docs/superpowers.md) ·
[Scenarios](docs/evaluation/scenarios.md) · [Journal](docs/journal.md) ·
[Release checklist](docs/release.md) · [MIT license](LICENSE)
