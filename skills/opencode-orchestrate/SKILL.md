---
name: opencode-orchestrate
description: Use when the user explicitly asks the current conversation to orchestrate an agreed task.
disable-model-invocation: true
---

# Lead the agreed task

Act only on an explicit request to orchestrate. Discussion and quoted commands
stay discussion. Remain the lead in this conversation until completion,
cancellation or user stop. On stop or cancellation, halt your work, signal
workers to stop and flag any activity you cannot confirm has ended. Later
tasks need their own invitation.

## Establish the outcome

Recover the agreement from the conversation and current request. Separate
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

**Every request to continue or resume requires fresh evidence**, even if
only reporting remains. Also check after compaction, interruption or
conflicting reports:

1. Reread the checkpoint and affected artifacts. Check current instructions
   and worker ownership. Treat unknown workers as potentially active.
2. Rerun decisive checks when safe. Earlier passes and saved markers can
   be stale. Report anything you couldn't recheck.
3. Correct the checkpoint before restarting work. Preserve unrelated edits,
   finish only what remains and verify again after changes.

## Divide and deliver

Map dependencies and settle shared interfaces first. Delegate substantive,
ready work to native subagents when permitted and useful. Run independent
work in parallel. Investigate and implement directly on separate tasks,
or work solo as needed.

Define the role in each brief. Choose the least privileged available agent
profile with suitable tools and context. Check for access beyond your own.
Never delegate around a limit. If unsure, do what you safely can yourself
and flag blockers. One profile can serve several roles. Use configured or
inherited models by default.

For independent evaluation, give a fresh worker the criteria and evidence.
Omit prior verdicts. Resume a worker for follow-up needing earlier context.

Give each worker just the context, constraints, ownership, interfaces, checks
and reporting instructions it needs. Forbid recursive delegation. Example:

> Own the index for the agreed offline guide. Read the final chapters in
> `guide/`; another writer owns the cover. Write only `index.md`. Return a
> Markdown list sorted by topic with relative chapter links. Check every
> target and report changes, evidence and gaps. No further delegation.

Assume a shared workspace. Give each file, service or other mutable resource
one writer at a time, or isolate changes and reconcile them yourself.
Answer worker questions promptly. Inspect outputs directly. For incomplete,
incorrect or failed work, diagnose the gap, confirm the previous writer has
stopped before transferring ownership, then narrow the retry, reassign or
repair it yourself. Limit retries; change approach if progress stalls.

## Verify delivery

Integrate the pieces. Seek independent review for risky changes when allowed.
Resolve findings and rerun checks on the combined result after the last edit.
Exercise the original user journey, including boundary cases. For non-code
work, cross-check claims against sources, corrections and uncertainty, then
inspect the requested format. Compare the result against every agreed check
and exclusion.

Share the strategy and useful milestones, decisions and blockers without
waiting for acknowledgement. Close with the outcome, evidence, significant
assumptions and any remaining gaps or precise blockers. Worker reports alone
cannot establish completion.
