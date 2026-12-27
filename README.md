# Open Score

Compose executable research notebooks whose cells own real Ethereum state.

**In development.** This initial commit contains the product brief and an executable [Tevm](https://github.com/evmts/tevm) smoke test. The experience described below is the build target.

## The first minute

An instructor changes the first deposit in a notebook about a vault. Every dependent balance, chart, receipt and assertion recomputes. A reader forks one cell and tries a different ending offline.

## Run the engine check

Use Node.js 24 and npm 11 in a fresh checkout. Installing dependencies requires network access. The test runs locally without a wallet, RPC endpoint, login or API key.

```sh
npm ci --ignore-scripts
npm test
```

Expect one passing test. In one Tevm client a contract returns 42. A second client has no contract at that address. Replacing the first contract with reverting bytecode must make the call reject. See [the runnable example](test/baseline.test.mjs).

Keep the lockfile and the pinned Tevm, EthereumJS and viem versions together. If an import fails after dependencies change, restore the committed manifests and run a clean `npm ci --ignore-scripts`. Removing `node_modules` cleans up the install. This initial check saves no user state.

## Product scope

Make a typed block editor for fixture deployment, calls, expectations, time, Markdown and plots. Run a dependency graph against isolated Tevm clients. Implement invalidation, branch comparison, autosave, export and a headless grading CLI. Use a constrained data format so opening a notebook cannot execute arbitrary host code.

## Interaction design

A typeset lab journal with marginal results, draggable cells, inline errors and printable reports. Ship a shareable notebook with all required state.

## Acceptance scenarios

Prove incremental results match a fresh run. Cover cycles, stale cells, thrown calls, malformed imports, cancellation and independent forks. Include three authored notebooks with executable exercises and accessible charts.

Read the [engineering brief](BUILD.md) for milestones and release criteria. This is a simulated environment for local fixtures. Never supply keys, personal data or funds.
