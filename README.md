# Open Score

Open Score is a local lab notebook for Ethereum state. Edit a deposit, follow the mined receipts, and fork the experiment to try a different outcome. The browser and command-line grader execute the same Solidity fixture with `@tevm/memory-client`.

**Development candidate, unreleased.** Use synthetic values only. No wallet, account login, keys, RPC endpoint or live assets are involved.

![Open Score with the vault study and its balance chart](docs/vault.png)

## Change a claim and test it

1. Run the example notebook and open the first deposit receipt.
2. Change the deposit from 1,000 to 1,500 and rerun the affected cells.
3. Compare the resulting 1,750 with the original check for 1,250. Fork before editing the conclusion.

Choose **Find** or press **Ctrl+K** or **⌘K** for the field guide. Search for a control on the current screen and use the arrow keys and Enter to focus it. Focusing a control leaves the decision to activate it with you. Escape closes the guide.

## Run locally

Use Node 24 and npm 11. Install from the committed lockfile. Dependencies are the only part of this setup that requires the registry.

```sh
npm ci --ignore-scripts --no-fund --no-audit
npm run build
npm start
```

Open [127.0.0.1:4173](http://127.0.0.1:4173). On first load let the sample finish and allow the service worker to install. An active service worker on loopback caches the application for offline reload. All execution happens inside this browser, including when offline. Use the same origin and port on later visits. Your browser profile owns the library.

## Your first experiment

1. **Read the baseline.** Vault mechanics opens automatically. The contract records deposits of 1,000 and 500, then a withdrawal of 250. An eth_call reads 1,250. Click Receipt on the initial deposit to see the actual transaction hash, gas, block number and decoded Movement event.
2. **Change the premise.** Replace 1000 in Initial deposit with 1500. Dependent results clear during recomputation. The chart shows 1,500, 2,000 and 1,750 after the starting point. The expectation still tests for 1,250, so the failure is informative.
3. **Fork at a decision.** Open the three-dot menu on Withdraw funds and choose Fork from here. Give the copy a name and create it. Change the withdrawal to 750. The copied study now passes. Click Compare to check it against main.

![Comparison of different withdrawals on two branches](docs/compare.png)

4. **Share the exercise.** Use Export → Notebook JSON. All inputs, notes, expectations and branches travel together. A reader with this build can use Import notebook to rerun that file. The file contains no runtime clients, trusted grades or private keys. Print report opens the browser print dialog.
5. **Return later.** A reload restores the selected notebook and branch and runs them afresh. The branch menu switches endings. Sample library always opens a new copy. Use Export → Workspace backup for all notebooks.

<details>
<summary>Phone layout and navigation</summary>

![Mobile view of the editable ledger](docs/phone.png)

The upper-left button opens the library and outline. Use Results beside the cell count to reach the chart. Tap the six-dot handle to choose a position without dragging. A cell title opens its full form, including the input state. Tap the chart arrow for the exact values table.
</details>

## Compose a study

Choose + next to Notebooks. Start with a fixture or Markdown. Add a call and select a source, account and method. Every fixture creates a separate vault. Deposit and withdraw mine transactions. Balance reads one owner and total reads all owners. Time advances a contract-based teaching clock. Expectation compares a selected value with a whole-number target. Plot collects selected cell observations. Text supports short headings, bold and inline code.

Drag by a handle or press Alt + ↑ or ↓ on a focused cell. Reordering keeps explicit dependencies intact. A source label appears when a cell refers to a state other than its immediate predecessor. Use ↑ and ↓ between focused cells, Enter to edit, Ctrl or ⌘ + Enter for a fresh run, and Esc to cancel. Undo and redo apply to cell edits during the current branch visit. Removing a source asks before removing dependent cells.

| Notebook | Exercise | Starting observations |
| --- | --- | --- |
| [Vault mechanics](examples/vault-mechanics.json) | Restore the original total after changing a deposit | 1,250 units |
| [Time-locked vault](examples/time-locked-vault.json) | Find the first successful withdrawal time | After 3,600 seconds, 250 remain |
| [Shared balances](examples/shared-balances.json) | Switch the withdrawing actor and recalculate both balances | Alice 900, Bob 350, total 1,250 |

## Grade without a browser

```sh
npm run grade -- examples/vault-mechanics.json
node scripts/grade.mjs examples/shared-balances.json main
```

The optional second argument selects a named branch. Otherwise the active branch is evaluated. The Node command writes JSON to standard output. Exit 0 means every cell succeeded and at least one expectation passed. Exit 1 means a failed, blocked or missing check or a failed call. Exit 2 means malformed input, an unknown branch or an execution limit. Grades check the submitted expectations. For assessment, keep an independent copy of the intended targets and compare them before accepting a grade. Never accept a notebook's own assertions as evidence that an exercise was unchanged.

## Build and verify

```sh
npm run compile
npm test
npm run build
npm run verify
npm audit
```

Compilation uses the pinned solc-js package and [StudyVault source](contracts/StudyVault.sol). A normal build verifies the checked-in artifact automatically. The original [smoke test](test/baseline.test.mjs) remains part of npm test. Verification runs the tests, builds the static site and starts a temporary loopback server for Chromium. It requires the Chromium runtime for Playwright 1.64.1, provided in the Cloudflare test image. On another authorized Linux test environment with no browser cache, install that browser with `npx playwright install chromium` before verifying. Documentation captures can be regenerated from a build with `CAPTURE=1 node scripts/browser.mjs`.

See [architecture and limits](docs/ARCHITECTURE.md), [progress and evidence](PROGRESS.md), [changelog](CHANGELOG.md) and the [original brief](BUILD.md).

## Troubleshooting and cleanup

- **A check fails after an edit.** Inspect the displayed actual and expected integers. Reverted calls show their reason and downstream cells are blocked. Check the selected actor, source state, clock and amount. Run all starts a new execution without the incremental cache.
- **A notebook will not open.** Use JSON exported by this version or the [v1 example](fixtures/upgrade-v1.json). Reject unknown fields, negative or fractional values, cyclic references and files over 256 KiB per notebook. Workspace backups use a separate size limit. An ordinary import adds a notebook. Restoring a workspace backup replaces the library after confirmation.
- **Local state is damaged.** Download the original from the recovery dialog before choosing fresh samples. Repair a copy or restore a known-good export through Import notebook. If migration succeeds, the original v1 string is retained under `open-score.workspace.v1`. If storage is disabled or full, export before closing the tab. Concurrent tabs can overwrite changes.
- **The engine does not load.** Check that the page is served over loopback from a completed build. Restore the pinned manifests together and rerun the clean install. Reopen with the local server available. For a stale offline cache, export your work and unregister the service worker for this origin in browser site settings before refreshing.
- **Clean up.** Stop the server with Ctrl+C. Remove generated `dist` and `node_modules` with `rm -rf dist node_modules` inside this project. Help & shortcuts → Reset workspace restores samples after confirmation. To remove saved state, backup keys and offline caches completely, clear site data for this dedicated local origin after exporting anything needed.
