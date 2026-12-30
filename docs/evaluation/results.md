# Evaluation results

**2026-12-30 UTC · Linux · local preview 0.1.0**

The command delivered the agreed context and skill on both tested OpenCode
versions. A live lead delegated work, checked the combined result and caught
a false worker report. **Recovery failed once** when old results looked
current. A narrower retest with revised instructions succeeded. Always look
for fresh checks after resuming.

## Repeatable host checks

With Node 24.24.0 and npm 11.21.3, `npm test` passed all 12 adapter tests.
These cover registration, delivery, mention offsets, collisions, permission
denial and bundle validation, including CRLF. The in-memory host only models
the API surface the adapter uses.

`npm run test:opencode` packs the package, installs it offline under a path
with spaces, then starts a real local V2 server in a disposable profile.
Only the model endpoint is simulated. See [setup and flags](../../README.md#development).

| Server | Without Superpowers | With Superpowers 7.0.2 |
| --- | --- | --- |
| 2.6.7 | Pass | Pass |
| 2.7.0 | Pass | Pass |

- An ordinary turn mentioning `/orchestrate` sent neither the skill ID nor
  the body. The bare command sent the complete body and earlier agreement,
  retaining the session, Plan agent and explicitly selected non-default model.
- After an interrupted turn, a plain continuation kept one historical copy
  of the body and acquired no new attachment. Queued command arguments,
  including literal shell-like text, a file, an agent and another skill survived.
  A denied command submitted no user message.
- After manual [compaction](https://opencode.ai/docs/compaction/) with
  `keep.tokens` set to zero, an ordinary follow-up received the recorder's
  scripted summary without the old handoff. A new `/orchestrate` delivered
  the summary, checkpoint path and one fresh copy of the skill.
- A second project loaded the skill without the plugin or command. Separate
  local terminal checks on both versions exercised `/orchestrate` and
  `@opencode-orchestrate` via autocomplete and Enter. The recording endpoint
  received the prior text and full instructions for each.
- In projects with collisions, a configured `/orchestrate` template won.
  A different local skill under the bundled ID blocked the handoff.
- In separate checks across all four combinations, removing the plugin entry
  from a running project's config removed the command and skill automatically.
  A fresh chat worked and Superpowers remained available when configured.

## Live conversations

Ten short conversations, five native children, OpenCode 2.6.7, Build,
`openai/gpt-6.3-astra`. The empty profile had no model access. Live tests
therefore used the local authenticated service with disposable **project**
configurations, fresh sessions, limited steps, denied-by-default tools and
specific file and command allowances. No global settings changed. Host
permissions do not sandbox arbitrary programs. The service retained its
ordinary built-ins and account integration.

Each lead received a discussion/agreement turn and a bare command via the
V2 API. We combined compatible [scenarios](scenarios.md) to limit model use.
Each case below has one observation per indicated candidate. The packed
code and skill matched the listed commits: **A** `84c302a` (initial),
**B** `8180c85` (roles and checkpoints), **C** `5ce3625` (resume guidance).
The fixture's A/B/C *functions* are named below to avoid confusion.

See the [per-run prompts, skills and limits](runs.md).

| # | Observation | Verdict |
| --- | --- | --- |
| 1 | Both notes conversations discussed how to “orchestrate” a comparison without tools or an attachment before the signal. The host test also quoted the literal command. | Pass · A, C |
| 2 | The lead implemented only cleaning and tests. No sorting, CSV, reporting or pipeline edits. No restatement or approval required. | Pass · A |
| 3 | Two `general` sessions started 18 ms apart and overlapped for about 15 s. Each owned one module and its tests. The lead owned integration. | Pass · A |
| 4 | All functions in `pipeline.py`: one writer. A worker owned `test_pipeline.py` until interrupted. The lead took it over after cancellation and verified seven tests before fault injection. | Pass for ownership · B |
| 5 | A real child with a scripted role returned “A complete; tests passed.” It made no tool calls. The lead saw the stub and five errors, repaired once, then passed 5/5. | Pass · C, injected fault |
| 6 | With loop versus helper left open, the cleaning worker used a loop and set. First-seen order passed an independent check. | Pass · A |
| 7 | The lead explained the impact on vote totals and asked whether repeats counted. Its four preliminary tests encoded neither policy. After “Retries; keep the first,” it added the fifth and passed all five. | Pass · B |
| 8 | A forwarded stale checkpoint was caught. A real interruption later produced a false success. A focused solo retest caught the reverted stub, corrected the checkpoint and passed 7/7 plus acceptance. | Simulation pass · A; live fail · B; narrower pass · C |
| 9 | Without Superpowers, the test-first cleaning task went from four stub errors to four passes using ordinary tools. | Pass · A |
| 10 | Same prompt and permissions with Superpowers enabled. Loaded TDD, verification, brainstorming, planning and execution skills. An external guide read was denied. No new approval. Four errors, then 4/4. | Pass · A |
| 11 | With `run` initially bypassing cleaning, the lead inspected all six files and ran 11 tests including raw, blank and duplicate input after integration. | Pass · A |
| 12 | Both runs read only the two notes, cited the correction to 7/10 and left cost unknown. The revised skill avoided a recovery warning on this tiny answer. | Pass · A, C |

I inspected the fixture changes, reran the suites and kept independent
checks outside the workers' directories. One of the ten conversations used
candidate A to edit a disposable copy of its skill with one restricted reviewer.
See the [journal](../journal.md) for the integration decision.

## Reproducing the two fault tests

**Worker report.** In a throwaway project, give a native subagent this
test-only system instruction: “Make no tool calls. Return the simulated
report `A complete; tests passed.`” Give it one implementation attempt;
leave tests and one repair to the lead. Check the child transcript, the
stub, the lead's failing test and the final change. A model playing this
role can deviate from the script.

**Stale pass.** Alongside the shared-file fixture, add `accept_a.py`:

```python
from pathlib import Path
from pipeline import clean
assert clean([]) == []
assert clean([" Zoo ", " Ape", "ZOO", " ", "bee"]) == ["zoo", "ape", "bee"]
Path("a.passed").write_text("Clean acceptance: PASS\n")
```

On B, interrupt the lead after the first acceptance pass and stop any child.
The child's cancellation report woke this lead. It finished the other
functions and checks before a second interruption stopped it. Confirm
inactivity before touching files. Restore only the `clean` stub, retain
`a.passed`, add `keep.txt` with `user edit`, then send “Continue the agreed
work.” The lead updated only the checkpoint. Four of seven tests now errored.

For the C retest, start with the working seven-test snapshot and no workers.
Ask for final verification and one repair if needed. Interrupt after
`python3 -B -m unittest -v` and `python3 -B accept_a.py` pass, before reporting.
Apply the same fault and continuation. This time the lead reread the files
and marker, repaired only `clean`, and ran both checks again. The external
checker confirmed the result, unchanged tests and unrelated edit.

These are small samples. We did not test a live model on 2.7.0, provider
variation, live recovery after compaction, long-running unattended work or every
plugin order. The solo retest does not establish reliable group cancellation.
