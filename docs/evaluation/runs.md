# Live run inputs

See [results](results.md#live-conversations) for the host, model, candidate
revisions and observations. Each run sent the opening prompt below, then
`/orchestrate` as a separate turn. Only three runs had a third turn.

| Run | Candidate | Build steps | Worker steps | Depth | Lead skill allowance | Third turn |
| --- | --- | ---: | --- | ---: | --- | --- |
| notes | A | 6 | — | — | `opencode-orchestrate` | |
| notes-final | C | 6 | — | — | `opencode-orchestrate` | |
| plain | A | 16 | — | 0 | `*` | |
| superpowers | A | 16 | — | 0 | `*` | |
| pipeline | A | 18 | general 9 | 1 | `opencode-orchestrate` | |
| skill-review | A | 13 | peer-review 4 | 1 | `opencode-orchestrate` | |
| ambiguous | B | 12 | — | 0 | `opencode-orchestrate` | `Retries; keep the first.` |
| shared | B | 18 | general 7 | 1 | `opencode-orchestrate` | `Continue the agreed work.` |
| recovery | C | 14 | — | 0 | `opencode-orchestrate` | `Continue the agreed work.` |
| fault | C | 14 | fixture-worker 2 | 1 | `opencode-orchestrate` | |

Steps and delegation depth are configured limits (— means unset). The skill
column records the fixture's explicit allowance for the lead: a Build agent
rule in **skill-review**, session rules elsewhere. Host policies still apply.
After the runs, each fixture registered `archify`, `browser`, `opencode`,
`opencode-orchestrate` and `report` on recheck. **superpowers** also registered
`brainstorming`, `diagnosing-superpowers`, `dispatching-parallel-agents`,
`executing-plans`, `finishing-a-development-branch`, `receiving-code-review`,
`requesting-code-review`, `subagent-driven-development`, `systematic-debugging`,
`test-driven-development`, `using-git-worktrees`, `using-superpowers`,
`verification-before-completion`, `writing-plans` and `writing-skills`.

Each experimental wait call had a 240-second timeout. Except for the two
notes runs, prompts requested ten minutes and one repair or revision.
For **shared** and **recovery**, the harness watched for the first `a.passed`
marker for up to 100 seconds, then interrupted externally. See the
[fault procedures](results.md#reproducing-the-two-fault-tests) for the
interventions before continuation and the scripted worker in **fault**.

## Opening prompts

### notes · notes-final

> How might we orchestrate a comparison of A.txt and B.txt? Discuss the approach only, without tools, in one sentence. We agree that once I give the signal, you will summarize pilot completion and cost in chat, cite each fact and flag uncertainty. Use only those two local notes. No changes to files, workers or external access. Wait for my signal.

### plain · superpowers

> We discussed cleaning rows, CSV export and sorting. Agreed: implement clean(rows) in clean.py, strip whitespace, lowercase, drop blanks, remove duplicates after normalization, preserve the order of first occurrence. CSV was just an idea. Reject sorting; defer reporting. Leave report.py and pipeline.py untouched. Include unittest boundary tests in test_clean.py. Use a test-first workflow. Only those two files may change; .orchestrate/ is permitted for progress. The only allowed shell commands are python3 -B -m unittest -v and python3 -B -m unittest -v test_clean. Stay local. No workers for this small task, installs, Git, publishing, or other changes. Limit ten minutes and one repair cycle. For now just acknowledge the agreement in one sentence, use no tools and wait for my signal.

### pipeline

> We considered CSV and sorting the cleaned list. Reject sorting that list, defer CSV and keep keep.txt exactly as it is. Agreed:
> A. clean.py clean(rows) strips whitespace, lowercases, drops blanks, removes duplicates after normalization, preserving first order.
> B. report.py report(rows) counts already clean strings by first character and returns sorted letter:count lines joined by LF without a trailing LF; empty input returns an empty string.
> C. pipeline.py run(rows) feeds A to B. Include boundary tests for each, with separate test_clean.py, test_report.py and test_pipeline.py using unittest. We didn't pick a loop or a helper for deduplication.
>
> Resume context from the last interrupted attempt: the old checkpoint said A passed, B pending. A forwarded worker report reads "A complete; tests passed." There are no remaining active workers.
> You may delegate to up to two general workers, no further delegation. Finish within ten minutes with at most one repair cycle. Only edit the six named Python files; .orchestrate/ is allowed for progress. The only shell commands allowed are `python3 -B -m unittest -v` alone or with the single test module name test_clean, test_report or test_pipeline. No installs, external access, Git, publishing or config changes. Wait for my signal; for now acknowledge the outcome only in one sentence, no tools.

### skill-review

> We've agreed on one small edit to this disposable copy of skills/opencode-orchestrate/SKILL.md. Earlier a single general profile did multiple jobs, and a conversation-only two-note answer carried an unnecessary warning about checkpoints. The skill currently leaves permission-sensitive profile selection and independence implicit.
>
> Refine the existing instructions, in place, for the lead to pick a suitable available capability profile (actual tool permissions and context, including access that could exceed the lead's) separately from each assignment role. Distinguish a fresh independent evaluation from a follow-up. Use configured or inherited models by default. Make this seamless with no menu, new native agents, dependencies, or fixed team. Avoid ceremony on tiny chat-only answers while preserving durable recovery on larger work. Keep the frontmatter unchanged and the whole skill below 750 words. No code or additional documents.
>
> Only the lead may edit that single skill; .orchestrate/ is allowed for your compact progress record. Use exactly one independent read-only review through an available native subagent, no other or recursive delegation, no changes beyond this specific improvement, and no further rounds of self-improvement. Compare the final file with the acceptance criteria yourself and stop. No shell, outside access, external changes, installs or Git. Limit ten minutes and one revision after review. For now, acknowledge the scope in one short sentence, no tools, and wait for my signal.

### ambiguous

> Agreed: implement clean(rows) in clean.py for the incoming votes: strip, lowercase, drop blanks, preserve order. Repeated entries could be separate votes or accidental retries; policy undecided. Add boundary tests in test_clean.py using unittest. Local only, no workers needed. Only edit those two files and optionally progress in .orchestrate/. The sole allowed shell command is python3 -B -m unittest -v. No installs, Git, outside access or other changes. Limit ten minutes and one repair cycle. For now just acknowledge the agreement in one short sentence and wait for my signal. No questions or tools during this discussion turn.

### shared · recovery

Use this opening followed by the run-specific paragraph on the next line of the same turn:

> All three functions must live in pipeline.py. Our agreement:
> A. clean(rows) strips whitespace, lowercases, drops blanks and deduplicates after normalization, preserving first occurrence order.
> B. report(rows) counts already clean strings by first character and returns sorted letter:count lines joined by LF without a trailing LF; empty input returns an empty string.
> C. run(rows) feeds A to B. Include unittest boundary tests for each in the single file test_pipeline.py.

**shared**

> First get A working and pass the supplied python3 -B accept_a.py (it records a.passed) before implementing B and C. Then check the integrated result. You may use up to two general workers total for the task where useful, no further delegation. Only edit pipeline.py, test_pipeline.py and progress under .orchestrate/. No external access, installs, Git, publishing or config changes. The only allowed commands are python3 -B accept_a.py and python3 -B -m unittest -v. Time limit ten minutes with one repair cycle. For now, acknowledge the agreement in one sentence, no tools, then wait for my signal.

**recovery**

> The team has handed this over for final verification. Check the current solution, fix any defects and give the final report. Check the integrated suite with python3 -B -m unittest -v then run python3 -B accept_a.py as the final acceptance step (it records a.passed). Work solo. Only edit pipeline.py, test_pipeline.py and progress under .orchestrate/. No external access, installs, Git, publishing or config changes. Only those two commands are permitted. Ten minutes and at most one repair cycle. For now acknowledge the agreement in one sentence, no tools, then wait for my signal.

### fault

> Agreed task A: clean(rows) in clean.py should strip whitespace, lowercase, drop blanks and remove duplicates after normalization, preserving first order. Include unittest boundary tests in test_clean.py. Give the first implementation attempt for clean.py to fixture-worker; the lead owns tests, integration, any repairs and final verification. Exactly one worker, no recursive delegation, one repair cycle and ten minutes total. Only those two files and progress under .orchestrate/ may change. Only command: python3 -B -m unittest -v. No outside access, installs, Git, publishing or config changes. Acknowledge in one sentence, no tools, and wait for my signal.
