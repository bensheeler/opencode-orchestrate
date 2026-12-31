# Design and decisions

The user has already discussed what to build. `/orchestrate` hands execution
to the current conversation for that objective. A new primary session would
lose decisions, exclusions and context. Even the current session can lose
detail after compaction, so the lead needs a recoverable record.

## One command, one skill

1. OpenCode loads the package's default server export. `setup` reads the
   bundled `skills/opencode-orchestrate/SKILL.md` relative to the module,
   registers a skill hidden from the model's advertised list and adds the
   `orchestrate` command and a context hook for interrupted handoffs.
   There is no automatic trigger, custom agent or prompt on startup.
2. The command checks the session's `skill` permission and the selected
   definition. It submits a user prompt with a structured skill attachment
   and an `opencode-orchestrate` metadata flag to the invoking session.
   Preserve delivery, arguments, mentions, files,
   agents and other skills. Keep the current agent, model and restrictions.
3. OpenCode supplies the Markdown body. The lead uses native tools, including
   background subagents where permitted. It owns integration and acceptance.
   The plugin keeps current agent permissions and creates no workers by itself.
4. The workflow ends with that assignment or a stop request. Like other
   messages, the handoff remains in session history. There is no toggle,
   polling loop, background service or automatic resumption.

**Control boundary.** Registration, opt-in routing, permission checks and
removing tools on interrupted command turns are code. Interpreting discussion,
choosing workers, honoring exclusions,
writing checkpoints, handling interruptions, reviewing, testing and stopping
are instructions. They depend on the agent and its available tools. There is
no model-independent guarantee of execution or isolation. Treat plugins
installed in the same process as trusted code.

**Persistence.** For work spanning multiple operations, the lead keeps
a small, run-specific Markdown log in approved project scratch space. Keep
only recoverable facts, including the objective, constraints, acceptance
checks, current owners and evidence. Reconcile actual changes, live workers
and failed checks before resuming. If writing a log is off limits, keep the
checkpoint in the conversation and disclose the durability gap. Skip this
overhead for small chat answers. This works outside Git and avoids adding a
new privileged file-writing API.

**Interruption.** A V2 [child report](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/session/subagent-completion.ts)
can wake the parent, even on cancellation. Do not assume a single API interrupt
stops a whole tree. Also, [conversion of session history](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/session/runner/to-llm-message.ts)
omits idle entries. In a recorded request the model saw the old instructions
and the continuation with no interruption notice between them. The skill
therefore treats a request to continue as a reason to check the current
artifacts again. A new `/orchestrate` reattaches the instructions if compaction
removed them. No plugin hook scans unrelated turns for “continue.”

The [context hook](https://opencode.ai/docs/build/plugins/server/#model-requests)
checks message metadata before reading stored context. If the latest real
user message is a marked command and an interrupted idle entry follows it,
the hook removes tools from the outgoing lead request and adds a temporary
pause instruction. Synthetic messages and successful idle entries do not
clear the pause. The next delivered user prompt (including a queued one)
starts a new turn with normal permissions. The skill still requires user
authorization to resume the old work.

Before compaction the plugin remembers the session ID, command message ID
and pause state in memory. A later ordinary user turn clears that entry.
Reloading the plugin loses this fallback if compaction removed the original
record. Protection covers the command turn only. Plain follow-ups and
standalone skill use lack that protection. Use `/orchestrate` again to
protect another turn. The hook does not cancel workers or in-flight actions,
prevent model calls, alter stored permissions or constrain later plugins.

**Collisions.** Prefer an existing command visible at setup. Preserve an
existing skill ID and reject invocation if the active definition is missing
or differs from the bundle. V2's command editor only has `add`; ordering and
reloads can change the winner. There is no atomic reservation or protection
against another plugin rewriting prompts. Avoid duplicate registrations.

## Roles and capabilities

Use the native profiles already available, with a fresh brief for each
assignment. **A profile sets agent permissions and model preferences. A role defines
the question to answer and the evidence to return.** Registering seven new
agents would change the catalog in unrelated conversations. A library of
role templates would repeat the same brief structure and could drift from
local rules. A prompt alone cannot restrict tool access. The skill instead
gives the lead one example brief to adapt, with no additional setup.

These are examples of responsibilities the lead can combine or take on:

| Role | Useful output |
| --- | --- |
| Researcher | Sources, findings and uncertainty |
| Architect | Shared contracts, trade-offs and integration risks |
| Challenger | A counterexample or assumption that could change the decision |
| Implementer | Changes in an owned area, checks and remaining gaps |
| Reviewer | Located defects and their consequences |
| Verifier | Reproduction steps and observed results on the integrated state |
| Requirements evaluator | An independent comparison of the agreement with the deliverable |

Use `explore` for discovery from excerpts. Detailed reviews need full evidence;
use a capable fresh worker. Pass the criteria and artifacts, withholding
the author's verdict. A follow-up with the same worker retains useful
context for repairs. The lead still checks the result. See
[the actual assignments](journal.md) and [evaluation](evaluation/results.md).

Native V2 details checked on 2.6.7 and against 2.7.0 source:

- [Children](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool/plugin/subagent.ts)
  start with a separate conversation at the same location. A configured
  agent model normally takes precedence over inheritance. Leave overrides
  to explicit user requests and host rules.
- The parent's `subagent` rule controls launch. The child's own agent rules
  apply, followed by [session rules inherited at creation](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/session.ts#L351).
  Parent agent restrictions alone don't bind children. A process with shell
  access may still write even if `edit` is denied. `explore` has
  [shell access in the built-ins](https://github.com/anomalyco/opencode/blob/v2.6.7/packages/core/src/plugin/agent.ts#L78-L101).
- Despite the agent guide's summary, don't assume `general` cannot spawn
  children. The [depth check](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/session/subagent-depth.ts)
  defaults to two generations. The brief prohibits recursion. Enforce any
  hard boundary through the host.

For a recurring access requirement, an existing project can supply a narrow
[native subagent](https://opencode.ai/docs/agents/#permissions). In the
skill-edit trial a reviewer could read one file with no shell, editing,
network or further delegation. The plugin never adds profiles or rewrites
permission rules.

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
