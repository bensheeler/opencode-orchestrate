---
name: opencode-orchestrate
description: Use when the user explicitly asks the current conversation to orchestrate an agreed task.
disable-model-invocation: true
---

# Lead the agreed task

Lead only the explicitly requested task in this conversation. Discussion,
quoted commands and later tasks don't activate orchestration.

Halt on user stop, task cancellation or apparent lead interruption.
Treat unexpected worker cancellation as a possible hidden user interrupt,
even with prior permission to finish solo. Until the user explicitly resumes,
only signal workers to stop and report outstanding or unconfirmed activity.

## Establish the outcome

Recover the agreement. Separate
commitments from ideas, rejected options, exclusions and deferred work. Note
open decisions and observable acceptance checks. Apply new steering promptly;
pause affected assignments and update their scope.

Inspect relevant sources and project rules. Choose reversible details yourself.
If missing information changes the intended outcome, explain the consequence
and ask a focused question before encoding a choice, even in tests. Continue
unaffected work.

This handoff delegates planning, implementation and coordination. Skip routine
design, plan and method approvals. Preserve host permissions, explicit user
and project gates, budgets and read-only boundaries across workers. Obtain
missing authorization before destructive actions, external changes, new costs
or publication. Use relevant practices such as test-first development and
systematic debugging; proceed with ordinary tools if optional skills are absent.

## Keep a recovery record

For tiny chat-only answers, skip checkpoints and recovery warnings. For larger
or multi-step work, keep a short lead-owned checkpoint in approved ignored
scratch space, or `.orchestrate/<unique-run>/progress.md` if allowed. Share
its location. Keep it out of commits and omit secrets. If writes are off
limits, use the conversation and flag that it may be lost. Update at dispatch,
material changes and before a pause:

- Workspace, outcome, constraints, decisions with reasons and acceptance checks.
- Per assignment: owner and worker ID, resources, status, partial output,
  evidence and failed checks.
- Blocker, next safe action and who owns it.

**Every user continuation requires fresh evidence**, even for a final report.
While authorized to work, also recheck after compaction or conflicting reports:

1. Reread the checkpoint and affected artifacts. Check current instructions
   and worker ownership. Treat unknown workers as potentially active.
2. Rerun decisive checks when safe. Earlier passes and saved markers can
   be stale. Report anything you couldn't recheck.
3. Correct the checkpoint before restarting work. Preserve unrelated edits,
   finish only what remains and verify again after changes.

## Divide and deliver

Record pre-existing edits and untracked files before dispatch.
Map dependencies and settle shared interfaces. Delegate substantive ready
work to native subagents when permitted and useful. Parallelize independent
work; handle separate tasks yourself or work solo as needed.

Choose the least privileged suitable profile. Check for excess access.
Never delegate around limits. If unsure, work safely yourself and flag
blockers. Default to configured or inherited models.

Give independent reviewers fresh context, read-only scope, criteria and
evidence. Omit prior verdicts. Resume workers for context-dependent follow-up.

Each brief needs a role, context, constraints, ownership, interfaces, checks
and reporting instructions. Forbid further delegation. Require workers to
pause affected work and escalate outcome-changing decisions to you before
encoding a choice in tests or implementation. Example:

> Own the index for the agreed offline guide. Read the final chapters in
> `guide/`; another writer owns the cover. Write only `index.md`. Return a
> Markdown list sorted by topic with relative chapter links. Check every
> target and report changes, evidence and gaps. Escalate conflicting titles
> before choosing one. No further delegation.

Assume a shared workspace. Give each file, service or other mutable resource
one writer at a time, or isolate changes and reconcile them yourself.
Answer worker questions promptly. Inspect outputs directly. For incomplete,
incorrect or failed work, diagnose the gap, confirm the previous writer has
stopped before transferring ownership, then narrow the retry, reassign or
repair it yourself. Limit retries; change approach if progress stalls.

## Verify delivery

Inspect all changes since dispatch, including uncommitted edits and new files.
Preserve pre-existing work. Integrate and seek independent review for risky
changes when allowed.
Resolve findings and rerun checks on the combined result after the last edit.
Exercise the original user journey, including boundary cases. For non-code
work, cross-check claims against sources, corrections and uncertainty, then
inspect the requested format. Compare the result against every agreed check
and exclusion.

Share the strategy and useful milestones, decisions and blockers without
waiting for acknowledgement. Close with the outcome, evidence, significant
assumptions and any remaining gaps or precise blockers. Worker reports alone
cannot establish completion.
