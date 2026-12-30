# Superpowers compatibility audit

Before implementation, we inspected the installed [Superpowers](https://github.com/obra/superpowers)
package (`package.json`: `superpowers` 7.0.2; `RELEASE-NOTES.md`: v7.0.2).
The findings below come from those files. The [upstream skills](https://github.com/obra/superpowers/tree/main/skills)
may change. Paths are relative to the package root.

## What the installed workflows do

- Brainstorming allows an opt-out. Writing plans still requests plan approval
  even when the user already chose an execution method. Both execution
  workflows then expect continuous progress.
- Parallel dispatch encourages concurrent independent fixes. Subagent-driven
  development (SDD) forbids concurrent implementers. It assigns one reviewer
  to check both requirements and quality per task, then reviews the branch.
  Inline execution relies on task tests and a final review.
- SDD records progress by plan path and worktree. Concurrent runs of one plan
  can share files. Resume relies on completion entries; inline `task-done`
  logs test output but adds no failed attempt to the ledger. The finish
  instructions remove the workspace after a clean review.

## Decisions for `/orchestrate`

For settled scope, `/orchestrate` delegates process decisions to the lead:
planning depth, execution method, sequencing and review. Explicit user gates,
project constraints and host permissions remain binding. The command does
not rewrite other skills or require Superpowers. This table records intended
responsibilities; the live comparison below covers a small subset.

Each row refers to `skills/<name>/SKILL.md`. **Provide** means supply an
independent workflow; **inherit** means honor applicable local practice.

| Skill | Disposition | Practical decision |
|---|---|---|
| `brainstorming` | Adapt | Recover settled choices; surface material scope gaps. |
| `writing-plans` | Provide | Map acceptance checks, dependencies, interfaces and owners. |
| `subagent-driven-development` | Provide | Own dispatch, review, retries and recovery. |
| `dispatching-parallel-agents` | Adapt | Run independent work together; serialize shared writes and resources. |
| `executing-plans` | Provide | Use the same checkpoints and acceptance criteria inline. |
| `test-driven-development` | Inherit | Preserve required test-first evidence for behavior changes. |
| `systematic-debugging` | Inherit | Reproduce failures and reassess the cause before retrying. |
| `requesting-code-review` | Provide | Review the actual change range and integrated result. |
| `receiving-code-review` | Adapt | Check findings against evidence and record disagreements. |
| `verification-before-completion` | Provide | Verify each claim against the delivered state. |
| `using-git-worktrees` | Adapt | Respect existing isolation and ownership; never bypass a denial. |
| `finishing-a-development-branch` | Omit | Leave merge, publication and cleanup to separate authorization. |
| `using-superpowers` | Omit | Keep activation explicit and limited to the assignment. |

Give workers only the relevant constraints, interfaces, write scope and
checks. Keep delegation with the lead and reviews read-only. Check the full
change since dispatch, including uncommitted work. Record commands, outcomes
and gaps. Recheck fixes and run integrated checks before claiming success.

Keep a run-specific ledger in approved scratch space, or disclose the limits
of conversation-only checkpoints. Record owners, attempts, decisions and
evidence. After interruption or a missing report, reconcile active workers
and actual changes before reassigning work. Supply missing context or narrow
the task. Exhausted retries leave unresolved blockers visible and dependent
work on hold.

## What happened with both installed

In [cases 9 and 10](evaluation/results.md), the same test-first handoff
finished with four tests passing both ways. With Superpowers 7.0.2, the
lead loaded five additional skills, including planning workflows. It kept
the already agreed scope, used one checkpoint and finished without asking
for another approval. The host denied an external read of a testing guide;
the lead used the available instructions and continued. Without Superpowers
it used ordinary file tools and the same test commands.

This leaves some real overlap. For example, a project can explicitly require
plan approval or serialized changes, and another plugin can inject instructions
on every turn. This plugin cannot arbitrate those requirements in code. For
this project's development, the user explicitly waived repeated approvals and
authorized parallel implementation.

## Supporting sources and license

Under `skills/subagent-driven-development/`: `implementer-prompt.md`,
`task-reviewer-prompt.md`, `re-review-prompt.md`, `references/` (preflight,
batching, handling-reports, cannot-verify, fix-loop, resuming, final-review)
and `scripts/` (sdd-repo, sdd-workspace, task-brief, review-package).
Also consulted `skills/brainstorming/builder-check-prompt.md`,
`skills/requesting-code-review/code-reviewer.md`, `skills/executing-plans/scripts/`,
`skills/test-driven-development/writing-good-tests.md`, the debugging guides,
`skills/using-superpowers/references/` and `.opencode/plugins/superpowers.js`.

Superpowers uses the [MIT license](https://github.com/obra/superpowers/blob/main/LICENSE)
(installed `LICENSE`, copyright 2025 Jesse Vincent). Write original prompts
and helpers. Include the copyright and permission notice with any copies or
substantial portions of the upstream software or documentation.
