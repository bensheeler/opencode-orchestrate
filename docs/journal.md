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
This is a single observation, not a benchmark. It suggests recording owners,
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
