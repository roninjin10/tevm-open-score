# Execution and data model

Open Score consists of a static browser app and a Node grader. Both import the same schema, dependency planner and executor. The browser creates a fresh dedicated worker for a run. A new edit supersedes any pending task. Worker identity checks discard late replies. The app clears invalidated observations before the next result arrives. A cancellation terminates the worker and leaves pending cells ungraded. An interrupted run never replaces the previous complete cache. The cache exists only in memory and is never accepted from a notebook.

## A notebook is data

A v2 notebook contains a version, an active branch name and up to eight named branches. Each branch contains its own version, title, subtitle, name, optional fork origin and up to 48 typed cells. The fork origin records the parent name and selected cell ID. Forking deep-copies all cells including the proposed ending, then selects the chosen cell. The prefix remains editable in the copy. A branch is a snapshot of inputs, without linked writes to its parent. Comparison runs the other branch afresh and aligns observations by stable cell ID.

The three files under `examples/` are complete import and grading inputs. Each cell has an ID, kind and title. The following fields are the only additional ones admitted.

| Kind | Fields | Behavior |
| --- | --- | --- |
| fixture | unlock | Deploy a new StudyVault with a delay in seconds |
| call | after, method, actor, amount | Deposit, withdraw, read total or read one balance |
| time | after, seconds | Mine a transaction advancing the teaching clock |
| expect | after, operator, expected | Compare an observed integer with =, ≠, ≥ or ≤ |
| plot | sources | List 1–20 distinct state IDs in plot order |
| markdown | text | Render paragraphs, ## headings, **bold** and inline code |

The whole-unit fields are canonical unsigned decimal strings up to 32 digits. Zero is allowed as an input so the contract can demonstrate reverts. Seconds are bounded to one year per cell, and advances must be positive. IDs are restricted to letters, digits, hyphen and underscore, begin with a letter and cannot name Object prototype members. Input validation rejects unknown fields, invalid references, cycles, duplicate IDs, unsupported kinds and out-of-range values before any EVM work. Form labels and Markdown are escaped. No notebook field supplies executable source, ABI, bytecode, RPC endpoint, eval expression or import path.

## Graph execution

1. A depth-first traversal checks state references and produces dependency order. Cell positions affect reading order. The explicit source controls execution even if a dependent appears above its parent.
2. A plan compares each cell's execution fields against the previous signature. A missing result, prior error or changed input invalidates that cell and its descendants. Titles do not affect EVM execution. Only a successfully completed run from this editor session can supply cached values.
3. A fresh memory client starts at each fixture. A stateful child can consume its parent's client. If the parent is cached or has been consumed, its path is replayed in a clean client and checked against the previous observed values. This trades some recomputation for isolation without serializing mutable VM internals. The step count includes replay work. The cells-run number counts invalidated graph nodes.
4. Solidity deploys and writes use Tevm with `addToBlockchain: true`. The engine fetches mined transaction receipts and decodes Movement logs. A successful write's displayed value is the post-transaction total read via `eth_call`. A balance call reads the selected owner's balance. A total call reads the contract total. Read-only calls have no mined receipt. Ledger arithmetic uses Solidity uint256 and JavaScript BigInt. Gas and amounts leave the executor as decimal strings.
5. The contract's elapsed time is a teaching model starting at zero. A time cell invokes advance and reads the resulting elapsed seconds. The model never waits on wall time or modifies a host clock. The contract enforces the delay and actual per-owner balances. Assertions, plots and branch diffs are derived locally. Chart geometry uses scaled display coordinates. Inspect the plot table for exact units.
6. Reverts keep the mined receipt when present, the reason, and a blocked status on downstream cells. A failed expectation retains its observed value. Unrelated paths continue. Explicit Run all skips reuse. No state or credentials are fetched from any public network.

Alice, Bob and Cara use addresses 0x101 through 0x103 left-padded to 20 bytes, each seeded with 10²² synthetic gas units. The vault stores a separate ledger and never accepts currency. The clock and unrestricted deposit method model an exercise. The contract is unsuitable for real assets.

## Boundaries

Each notebook is capped at 256 KiB. The workspace holds at most 12 notebooks and 3,200,000 JavaScript string code units. The file picker checks the size before reading, then validates either a notebook or a workspace backup. Each run processes at most 640 EVM steps with a cooperative 25-second deadline. The browser also terminates the worker after 30 seconds. The grader checks time between steps. These are resource limits for a fixed fixture, not a general-purpose sandbox for arbitrary contracts.

Local storage uses the origin-specific key `open-score.workspace`. A v1 single notebook is copied to `open-score.workspace.v1` before the upgrade is written. The backup format is a v2 workspace with books and a selected index. Invalid storage pauses autosave and offers the original text for recovery. The service worker caches the application files at a version derived from their content. Each origin should host one copy. Other tabs on the same origin share local storage and concurrent editing is last-writer-wins. Use separate browser profiles for separate users.

The pinned compiler settings and readable contract live in `scripts/compile.mjs` and `contracts/StudyVault.sol`. The build compares the regenerated artifact byte for byte before bundling, including the compiler version. The service worker and browser worker are produced by `scripts/build.mjs`. The loopback server is only a local preview server.
