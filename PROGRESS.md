# Open Score · development candidate 0.1.0

The implementation is present in the Cloudflare workspace. This is an unreleased development candidate. No public deployment, external transaction, credential, CI workflow or release operation was performed.

## What changed

- Wrote StudyVault and the instructor-and-reader integration scenario first. The starter smoke test remains intact. Vault writes and clock advances mine on Tevm. The inspector distinguishes transaction receipts, decoded Movement events and eth_call observations.
- Added constrained v2 data, explicit dependencies, stale propagation, isolated replay, cancellation, comparison, six typed editors, draggable and keyboard positioning, undo/redo, a printable report, JSON transfers and CLI grading.
- Added three authored exercises with accessible plots, local autosave, offline caching, a v1 migration fixture, backup and recovery. The [walkthrough](README.md) uses Chromium captures from this project. See [architecture](docs/ARCHITECTURE.md) for limits and assumptions.

## Failures and corrections

1. A Cloudflare job returned no checkpoint. Retried the contract and scenario write. A subsequent compilation assumed an empty scripts directory would persist. Created the directory alongside the script. The first browser bundle lacked Node buffer and events shims, so they were added explicitly.
2. The initial audit reported three moderate findings through glob and minimatch. An attempted glob pin was unavailable from the registry. Queried the published versions and updated both overrides. A repeat audit found zero known issues. The installer still emits deprecation warnings for @types/minimatch and @effect/schema.
3. The first complete browser journey hit a detached Add Markdown menu item when scrolling. Changed the anchored menu to follow its trigger on scroll and reattach it across result renders. The next desktop journey completed all six editors.
4. The next phone test completed edit, comparison and reload, then its selector found the hidden close button first. Targeted the visible toolbar opener with a touch tap. Both failed journeys were retained here as evidence, without adding automatic retries or increasing their timeouts.

## What the checks establish

The expected deposit path is 1,000 → 1,500 → 1,250. Changing the first deposit to 1,500 produces 1,750 and a failing expectation. A fork withdrawing 750 finishes at 1,250, leaving the original at 1,750. The suite checks incremental versus fresh observations including receipt fields above the safe Number range. Time 3,599 returns a mined Vault locked revert. At 3,600 the balance after withdrawal is 250. The two-owner example checks balances 900, 350 and a combined 1,250. Separate clients, branches and browser contexts are exercised.

## Remaining limits and next work

- No independent pre-release or post-release onboarding, upgrade, accessibility or security review has occurred. Keep release status open. Next, an independent reviewer should install on a fresh profile, complete the documented experiment, upgrade a saved v1 fixture and recover a backup. Repeat onboarding and upgrade against any later authorized release.
- Automated browser coverage is Chromium in the provided Linux sandbox, including a simulated touch viewport. Check physical phones, other browsers and assistive technologies separately. PDF generation is checked programmatically. Printer pagination still merits physical review.
- Only the fixed StudyVault and its synthetic teaching clock are modeled. Fork snapshots copy all inputs. Replaying deep graphs can approach the step or time limits. Results are not persisted. CLI checks are based on the notebook’s own declared expectations. Concurrent tabs can overwrite one another. Store backups outside the browser before clearing site data.
- The measurements below are single runs on a shared sandbox without throughput guarantees. Cold navigation means a fresh browser context on loopback through the first complete eight-cell result. The largest provided study has 13 cells. Its click-to-results interval includes worker startup and UI work. The smaller run time is measured within the engine. Neither includes installing dependencies.

## Clean candidate check

The commands below were run in the isolated Cloudflare Linux project. No additional credentials were supplied.

```sh
npm ci --ignore-scripts --no-fund --no-audit
npm run compile
npm run verify
npm audit
npm run grade -- examples/time-locked-vault.json
```

Environment: Linux x86_64, Node v24.22.2, npm 11.19.1.
Recompiling the checked-in contract reproduced the artifact byte for byte.

Verification passed. Selected output follows.

```text
✔ isolated Tevm clients execute bytecode and keep independent state (2331.705809ms)
✔ exact decimal arithmetic, mined events, stale propagation and fresh parity (2206.600368ms)
✔ logical clock and reverted receipts block only their descendants (1802.038521ms)
✔ independent users and forked states never borrow a sibling balance (1593.399012ms)
✔ mutation fan-out, invalid withdrawal and explicit graph order (899.300987ms)
✔ cancellation never yields a partial grade, retry has clean state (1104.672853ms)
✔ headless grader handles a branch, failing expectation and invalid input (3666.957179ms)
✔ instructor changes a deposit and a reader forks a new ending (2310.47243ms)
✔ malformed and executable imports fail closed (8.063959ms)
✔ versioned samples are reproducible and migration retains original (2.359119ms)
ℹ tests 10
ℹ suites 0
ℹ pass 10
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 18563.441067
  dist/app.js            48.1kb
  dist/worker.js            1.8mb ⚠️
Chromium 156.0.8078.4
1440px · navigation to completed results 1972 ms
Edited deposit, saw stale descendants and recomputed receipt, forked, compared, restored both branches
Largest sample 13 cells · click to results 1326 ms Ran in 542 ms
13 cells run
Print PDF bytes 318933
Desktop offline reload, transfer, errors, cancel/retry, keyboard reorder, time lock, six editors, reset passed
390px · navigation to completed results 885 ms
Edited deposit, saw stale descendants and recomputed receipt, forked, compared, restored both branches
1100px · navigation to completed results 890 ms
1280px · navigation to completed results 923 ms
Phone, migration, recovery and context isolation passed · no page errors or external requests
```

found 0 vulnerabilities

The standalone time-locked notebook grade exited 0 with one passing expectation.
