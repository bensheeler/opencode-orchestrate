# Design and decisions

The user has already discussed what to build. `/orchestrate` hands execution
to the current conversation for that objective. A new primary session would
lose decisions, exclusions and context. Even the current session can lose
detail after compaction, so the lead needs a recoverable record.

## One command, one skill

1. OpenCode loads the package's default server export. `setup` reads the
   bundled `skills/opencode-orchestrate/SKILL.md` relative to the module,
   registers a hidden skill and adds the `orchestrate` command. There is no
   session hook, automatic trigger, custom agent or prompt on startup.
2. The command checks the session's `skill` permission and the selected
   definition. It submits a user prompt with a structured skill attachment
   to the invoking session. Preserve delivery, arguments, mentions, files,
   agents and other skills. Keep the current agent, model and restrictions.
3. OpenCode supplies the Markdown body. The lead uses native tools, including
   background subagents where permitted. It owns integration and acceptance.
   A read-only agent stays read-only. The plugin creates no workers by itself.
4. The workflow ends with that assignment or a stop request. Like other
   messages, the handoff remains in session history. There is no toggle,
   polling loop, background service or automatic resumption.

**Control boundary.** Registration, opt-in routing and the permission check
are code. Interpreting discussion, choosing workers, honoring exclusions,
writing checkpoints, handling interruptions, reviewing, testing and stopping
are instructions. They depend on the agent and its available tools. There is
no model-independent guarantee of execution or isolation. Treat plugins
installed in the same process as trusted code.

**Persistence.** For work spanning multiple operations, the lead keeps
a small, run-specific Markdown log in approved project scratch space. Keep
only recoverable facts, including the objective, constraints, acceptance
checks, current owners and evidence. Reconcile actual changes, live workers
and failed checks before resuming. For chat-only or read-only tasks, checkpoint
in the conversation and disclose any durability gap. This works outside Git
and avoids adding a new privileged file-writing API.

**Collisions.** Prefer an existing command visible at setup. Preserve an
existing skill ID and reject invocation if the active definition is missing
or differs from the bundle. V2's command editor only has `add`; ordering and
reloads can change the winner. There is no atomic reservation or protection
against another plugin rewriting prompts. Avoid duplicate registrations.

## Alternatives considered

- A Markdown command with a literal skill mention is cheap, but a stored
  template cannot be relied on to create an attachment. Duplicating the
  instructions or asking a model to load them adds drift or a second decision.
  V2 also supports shell blocks in templates. A command callback treats
  argument text as data and keeps the skill useful on its own.
- A keyword hook examines unrelated messages, including quotations, and
  would need rules for turning the workflow off. A dedicated agent or
  scheduler would add lifecycle and context management for little benefit.
- The server plugin is plain ESM JavaScript. The V2 Promise SDK's `define`
  helper returns the supplied object unchanged. OpenCode validates the
  export; use the same shape without an SDK runtime dependency or build step.
  This choice calls for real host tests on upgrades.

## Evidence and prior art

- OpenCode V2: [packaging](https://opencode.ai/docs/build/plugins/),
  [server commands, skills and permissions](https://opencode.ai/docs/build/plugins/server/),
  [commands](https://opencode.ai/docs/commands/), [skill visibility](https://opencode.ai/docs/skills/),
  [agent selection](https://opencode.ai/docs/agents/) and
  [permission rules](https://opencode.ai/docs/permissions/).
  Trace: [command invocation](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/session/command.ts),
  [skill resolution on prompt materialization](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/session/prompt.ts),
  [plugin definition](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/plugin/src/promise/plugin.ts).
  The materialization path resolves attachments directly. Check `skill`
  explicitly on command use; leave all subsequent tool approvals to the host.
- [Superpowers](https://github.com/obra/superpowers): recovery records,
  task ownership and evidence-driven review. See the [compatibility audit](superpowers.md).
- [Oh My OpenAgent's Ultrawork](https://github.com/code-yeongyu/oh-my-openagent/blob/171316f396f9b6a37d197dfb9f31e94be0199229/packages/prompts-core/prompts/ultrawork/default.md):
  observable acceptance and continuity are useful; keyword activation and
  compulsory specialist roles would change the experience.
- [Existing orchestration skill and loader](https://github.com/Enderknght159/opencode-orchestrate-skill/tree/db033ed7c36dd75a7a1544859e1390d7072844e2):
  separate ownership and concise briefs; a prompt-scanning loader is avoidable
  on current V2. Let the lead inspect work directly.
- [ppries workflow](https://gist.github.com/ppries/f07fd6316bbd45807dd7a1896555b05b/f68c78530bbdbbad676a8244b23200248aaadb4d):
  explicit verification and failure reporting; omit tracker, publishing and
  branch assumptions.
- [Anthropic's workflow patterns](https://www.anthropic.com/engineering/building-effective-agents):
  select workers dynamically and seek additional evaluation where specific
  checks can improve the result. Avoid unbounded reviews and retries.

These sources informed design. The implementation and skill are independently
written. No third-party workflow, script or prompt ships with the package.
