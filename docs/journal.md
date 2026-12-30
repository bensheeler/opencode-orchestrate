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
