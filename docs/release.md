# Before publishing

The [GitHub repository](https://github.com/bensheeler/opencode-orchestrate)
hosts the preview. The intended npm package is `opencode-orchestrate`.

1. Review the branch, MIT copyright, Git attribution and package metadata.
   Decide which commit and version to release. Check the GitHub owner and
   npm name again: an earlier registry lookup returned 404, which reserves
   nothing. Confirm publish access and account security.
2. On the intended OpenCode releases, run `npm test` and
   `npm run test:opencode` with and without Superpowers. Repeat a small live
   handoff in a disposable project. Interrupt a lead with an active worker.
   Check for work after cancellation and before user resumption separately
   from stale evidence after resumption. See [scenarios](evaluation/scenarios.md)
   and [results](evaluation/results.md).
3. Replace the preview wording in the README with the tested package version
   and links for the release. Run `npm pack --dry-run --json`. Expect only
   the manifest, README, license, `index.js` and the skill. Check the actual
   archive locally. Exclude local ledgers, evaluations and credentials.
4. **With the maintainer's explicit authorization**, push the reviewed
   history and version tag to the existing repository, and publish the
   verified tarball to npm. Record the version, tested hosts and known
   limitations in release notes.
5. Verify a clean install with the [standard plugin configuration](https://opencode.ai/docs/plugins/):
   `"plugins": ["opencode-orchestrate@<version>"]` with the released version
   substituted. Confirm discovery, ordinary chat, the handoff and uninstall.
