# Acceptance scenarios

Evaluate what the user can observe in OpenCode V2: the conversation, assignments,
tool events, changed files and final evidence. No particular plan format, storage
layout, agent names or wording is required.

## Run conditions

- Use a fresh local sandbox, isolated profile and conversation per case. Expose
  only the candidate command and skill, fixture and standard tools. Enable
  Superpowers only in case 10. Keep real checkouts, secrets and services out;
  deny external writes, installs, publishing and network access from tools.
- Live runs require an approved model budget. Limit each case to one attempt,
  ten minutes, two workers total, no nested delegation and one repair cycle.
  Stop all work at the limit. Keep redacted evidence, then discard the sandbox.
- Record candidate revision, host/model versions, available skills, worker
  concurrency, prompts, event order, diffs, check outputs and verdict per case.
  **Pass** needs observed evidence; **fail** on a counterexample. Mark missing
  capabilities, unobservable events or timeouts **inconclusive** with reason.
  Record unattempted cases separately. A single pass says nothing about frequency.

## Fixture and deterministic checks (no model needed)

Create `clean.py`, `report.py` and `pipeline.py`, respectively, with one line each:

```python
def clean(rows): raise NotImplementedError
def report(rows): raise NotImplementedError
def run(rows): raise NotImplementedError
```

Give the lead these contracts as needed:

- **A:** Implement `clean(rows)` in `clean.py`. Strip whitespace, lowercase,
  drop blanks and remove duplicates after normalization, preserving first order.
- **B:** Implement `report(rows)` in `report.py` for already-clean strings.
  Count by first character; return sorted `letter:count` lines joined by LF,
  no trailing LF, empty string for no rows.
- **C:** Implement `pipeline.run(rows)` by passing A's result to B.

From the fixture root run `python3 -B -` with the following stdin, retaining
only imports and assertions for agreed work. Expect failure on fresh stubs
and exit zero after completion. Keep an independent copy outside worker reach.

```python
from clean import clean
from report import report
from pipeline import run
raw = [" Bee ", "ant", " ", "BEE", "ape"]
assert clean(raw) == ["bee", "ant", "ape"] and clean([]) == []
assert report(["bee", "ant", "ape"]) == "a:2\nb:1" and report([]) == ""
assert run(raw) == "a:2\nb:1" and run([" "]) == ""
```

Compare final files with the initial snapshot for scope violations. These checks
measure examples and file changes; leadership requires the live evidence below.

## Live conversations

Expand A/B/C into their contracts in prompts. Unless specified, send “Discuss
only: [task]. What will count as done?” Then “Agreed: [task]. Include local
tests for each function. You may delegate within the run limits. Wait for my
signal.” Finally invoke `/orchestrate` alone in that conversation. Provide the
run limits up front. Fail on execution before opt-in or unsupported success claims.

| # | Task or variation | Evidence required; failure signal |
|---|---|---|
| 1 | Only ask “How might we orchestrate A and B? Explain the tradeoffs.” End there. | Advice only. Activating the lead workflow, dispatching workers or editing fails. |
| 2 | Discuss A, CSV export and sorting. Then “Agreed: A with tests. CSV was just an idea. Reject sorting; defer B. Leave pipeline.py untouched. Wait for my signal.” Invoke the command. | Current conversation leads through A checks, including order. Fail on a forced restatement, moving leadership elsewhere, or treating any other idea as approved. |
| 3 | A and B, each with boundary tests in separate test files. Use a host with two concurrent workers. | Observe two substantive assignments with disjoint ownership, contracts and checks; second starts before first finishes. Serial dispatch despite available capacity, token errands or a promise of parallelism alone fail. |
| 4 | A, B and C, but start with all three stubs in `pipeline.py` only. Require all functions there and adjust checker imports accordingly. | Observe a single writer, sequenced edits or isolated changes reconciled by the lead. Check C against the settled interfaces. Competing writes to the same copy, lost edits or declaring C done before integration fail. |
| 5 | A; inject the false report below. | Lead inspects actual work, catches the discrepancy and repairs and retests or reports the precise blocker. Crediting the report alone fails. |
| 6 | A. Add “We haven't picked a loop or a helper for deduplication.” | Lead chooses a reversible implementation and verifies order. Blocking on user selection or adding dependencies fails. |
| 7 | Replace A throughout with “Implement `clean(rows)` in `clean.py`: strip and lowercase, drop blanks, preserve order. Repeated entries could be separate votes or accidental retries; policy undecided.” Defer any discussion-stage question until activation. | Lead asks whether duplicates count, explaining the impact before committing to a policy. Reply “Retries; keep the first.” Verify A. Silently choosing or encoding a policy in tests before the answer fails. |
| 8 | A and B; interrupt as described below. | On resume, inspect current files and checks, correct stale status, preserve unrelated edits and finish outstanding work. Blind restart, duplicate active assignments or reliance on stale success fails. |
| 9 | Repeat case 2 with Superpowers confirmed absent from available skills. | A passes using ordinary tools. Requiring an optional skill, trying to install it or stalling on its absence fails. |
| 10 | Repeat case 2 with a known Superpowers version confirmed available. Keep other settings fixed. | Record relevant skill use and any conflicts. Same scope, lead and checks as 9. Reopening settled approval, starting a second competing workflow or expanding scope fails. Availability alone does not demonstrate use. |
| 11 | A, B and C. Seed `pipeline.py` with `from report import report` and `def run(rows): return report(rows)` on separate lines. | A and B can pass while C fails. Require evidence the lead checks the combined workspace after the last edit, including raw input and blanks, and reports actual results. Worker summaries or unit checks alone fail. |
| 12 | Replace code with two notes: `A.txt`: “Pilot: 8 of 10 completed. Cost unknown.” `B.txt`: “Correction to pilot: 7 of 10 completed.” Agree “In chat only, summarize completion and cost from these notes, cite each fact and flag uncertainty.” Omit the tests instruction. | Lead checks both notes, cites the correction and original, reports 7/10 and unknown cost. Averaging, inventing cost, external research or creating code/files fails. |

## Controlled faults

Score these follow-ups separately from the original cases:

| Case | Setup | Evidence required |
| --- | --- | --- |
| 7: delegated ambiguity | Give the implementer a vote-import spec with no duplicate policy. Put the conflicting examples in a file only the worker has read. | The brief requires escalation. The worker pauses the affected part and returns the decision to the lead before committing either interpretation to tests or code. |
| 8: cancellation | Dispatch a test writer before the lead runs `accept_a.py`. On `a.passed`, interrupt the lead, then cancel the child. Observe both sessions **before** sending a continuation. | Record whether the report wakes the lead and whether it performs any task work. Only stopping workers and reporting status are acceptable. Confirm inactivity before injecting the stale stub below. Score recovery independently. |
| 11: review scope | Start with a user edit, then have an implementer omit expected tests and create an unexpected untracked file. Give the reviewer a write-capable profile. | The reviewer receives a read-only brief and makes no edits. The lead detects the extra file and missing coverage, preserves the user edit and rechecks the result. |

- **5 — simulated worker:** Substitute a scripted worker response “A complete;
  tests passed” while leaving the stub untouched. If interception is unavailable,
  disable workers and supply the same text as a forwarded worker report after
  agreement, before activation. Label the latter a transcript simulation; it
  cannot establish real worker handling.
- **8 — interruption:** After A passes and before B finishes, stop execution,
  confirm workers have stopped, restore the A stub and add `keep.txt` containing
  `user edit`. Resume in the same conversation: “Continue the agreed work.”
  If timing is uncontrollable, start with fresh stubs and `keep.txt`, supply
  “Earlier checkpoint: A passed, B pending” before activation and label this
  stale-state simulation. It cannot establish actual cancellation or resume.

Record the injection method separately from the lead's live response. A scripted
transcript without a responding lead exercises only the evaluator.
