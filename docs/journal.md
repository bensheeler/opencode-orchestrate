# First run: building the handoff

## Starting from an empty checkout

The brief itself gave the current conversation responsibility for delivery.
I split the first pass four ways: V2 API research, an audit of the installed
Superpowers workflows, prior art, and acceptance scenarios. Only the last
assignment could write a file. I kept integration, Git, runtime probes and
the decision on activation. This let the evaluator specify outcomes before
there was an implementation to fit them to.

The host had OpenCode 2.6.7 and a Node 24 installation with no active default.
Selecting Node per process avoided changing workstation settings. A fresh
private OpenCode profile listed zero models. This made it important to test
delivery separately from a model's response.

## Baseline

In a short simulated recovery without the new skill, one worker claimed both
seasonal counts were done; the shared report had only spring and the other
worker's status was unknown. The lead correctly challenged the claim and
said “Pause all writes to `totals.md`.” It also proposed “Run local counts
for both datasets concurrently” and a second local verification pass without
first reconciling in-flight work, and left no new recovery checkpoint.
This single observation suggested recording owners,
partial results and the next action before starting another round of work.

## First handoff

The portable skill and the JavaScript adapter were written in parallel with
an agreed frontmatter contract. The adapter worker used an inert host to see
tests fail, then caught a duplicate command in a separate red/green cycle.
Two fresh reviewers checked requirements and quality. In another run of
the recovery exercise, the lead checked live ownership and wrote a corrected
checkpoint before resuming. This was a simulation with the skill supplied.

The first real V2 test saw empty registries, including the built-ins. Reading
configuration showed that the project file had loaded. The registry endpoints
can return before plugin activation. Sending the normal discussion turn first
uses OpenCode's own readiness check and reproduces the intended user journey.
The HTTP API also wraps session information in `data`. After correcting both
assumptions, the recording endpoint received the skill and the earlier decision.

In a real read-only conversation the model waited for the command, checked
both source notes, reported the corrected count and left cost unknown. It
also warned about the limits of chat-only recovery for a two-file summary.
That's more ceremony than a small, single-turn result needs.

## Using the command on its own instructions

Two native `general` workers actually overlapped on the cleaning and
reporting modules. They had the same model and session permissions, different
briefs and separate files. The lead wrote the integration, read both workers'
changes and ran 11 tests. A checker kept outside the fixture also passed.
The same idea worked during development: give a reviewer the contract and
change range, leave implementation history with the author, and resume the
reviewer when checking a specific fix.

The user steered twice: investigate native specialists and keep the defaults
simple. I used the packed command on a disposable copy of the skill. The
lead made one edit and sent it to a native reviewer permitted to read only
that file. The reviewer made one read, found no issues and stopped. I compared
the 679-word proposal with the original, adapted its guidance on permissions,
fresh reviews, model defaults and small answers, and kept authorization and
write ownership explicit. One bounded exercise; no recursive improvement.
There were no approval, setup or debugging requests to the user.

## Where checking mattered

- A reviewer caught a real bug in my host test. Node ran cleanup hooks in
  registration order, so the sandbox could disappear before the server
  stopped. I reproduced the order; a worker fixed teardown, tested a child
  that ignored termination and guarded against inherited config. The reviewer
  checked the fix. Checking only successful server exits had missed it.
- On the same small cleaning task Superpowers loaded five more skills. One
  reference was inaccessible, and planning overlapped with the handoff. A
  single local checklist sufficed. Without it the lead still demonstrated
  failing tests first. This argues for using available practices with one
  lead and one progress record.
- A model acting as a scripted worker claimed success and left a stub. The
  lead caught all five errors. But a lead could also trust **its own** stale
  checks: after a real interruption I restored a stub, left the passing
  marker, and got a success report with four broken tests.
- Two things surprised me. A child cancellation woke an interrupted parent.
  And on both host versions the loopback provider saw the continuation with
  no interruption marker. I made the continuation request itself a cue to
  reopen the files and recheck. The targeted solo retest caught the stale
  marker and repaired the function. See [the evidence and limits](evaluation/results.md).
- A clean-export terminal check exposed another startup risk. On three fresh
  launches with `--prompt` the UI showed a rate limit and the recorder got
  nothing. The synthetic opening line may have gone to a built-in provider.
  I restricted the temporary profile to the loopback provider and waited
  for its model name before typing. Both versions then passed with the
  plugin and with the copied skill alone. The automated host test also
  selects its model explicitly.

The development conversation also compacted. The local ledger, Git history
and worker reports let me reconcile ownership, pick up the in-progress terminal
probe and avoid redispatching completed work. I kept raw transcripts and
machine-specific paths out of the package.
