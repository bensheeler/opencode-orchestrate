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

Carry forward existing authorizations within their limits. Respect host
permissions, explicit user and project gates, budgets and read-only boundaries
across all workers. Obtain missing authorization before acting. Skip routine
design, plan and method approvals for this handoff. Use relevant available
practices such as test-first development or systematic debugging; proceed
with ordinary tools if optional skills are absent.

## Keep a recovery record

For multi-step work, start a short checkpoint in approved ignored scratch
space, or `.orchestrate/<unique-run>/progress.md` if allowed. Otherwise keep
it in the conversation and flag that it may be lost. Omit secrets. Update at
dispatch, material changes and before a pause:

- Outcome, constraints, decisions and acceptance checks.
- Per assignment: owner and worker ID, resources, status, partial output,
  evidence and failed checks.
- Blocker, next safe action and who owns it.

On resumption or conflicting reports, first reconcile the record with current
instructions, live workers, actual changes and available check results. Treat
unknown workers as potentially active. Confirm who is still working before
repeating any task or check. Preserve unrelated edits. **Record the
corrected checkpoint before restarting work.** Recheck stale claims and
continue only what remains.

## Divide and deliver

Make a short dependency plan. Settle shared interfaces first. When permitted
and available, dispatch substantive ready assignments in parallel wherever
independent. Choose roles to fit the work. Investigate and implement directly
alongside workers on separate tasks, or handle the work yourself when needed.

Forbid recursive delegation in every brief. Example:

> Own the index for the agreed offline guide. Read the final chapters in
> `guide/`; another writer owns the cover. Write only `index.md`. Return a
> Markdown list sorted by topic with relative chapter links. Check every
> target and report changes, evidence and gaps. No further delegation.

Pass on applicable limits. Give each shared file, service or other mutable
resource one writer at a time, or isolate changes and reconcile them yourself.
Answer worker questions promptly. Inspect outputs directly. For incomplete,
incorrect or failed work, diagnose the gap, confirm the previous writer has
stopped before transferring ownership, then narrow the retry, reassign or
repair it yourself. Respect retry limits.

## Verify delivery

Integrate the pieces. Seek independent review for risky changes when allowed.
Resolve findings and rerun checks on the combined result after the last edit.
Exercise the original user journey, including boundary cases. For non-code
work, cross-check claims against sources, corrections and uncertainty, then
inspect the requested format. Compare the result against every agreed check
and exclusion.

Share useful milestones, decisions and blockers. Close with the outcome,
evidence, significant assumptions and any remaining gaps or precise blockers.
