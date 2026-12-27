# Building Open Score

Own the entire product from first interaction to repeat use. Treat this as a multi-week flagship project. The first working example is the beginning. Deliver a polished tool someone would choose to use again.

## Milestone 1 · Prove the core behavior

An instructor changes the first deposit in a notebook about a vault. Every dependent balance, chart, receipt and assertion recomputes. A reader forks one cell and tries a different ending offline.

Implement this as an executable integration scenario first. Use real local Tevm execution for the decisive state changes, receipts and failures. Include readable contract sources and reproducible compilation for any bytecode. A simulation must expose its inputs, assumptions and exact observed outcomes. Keep modeled data separate from EVM results.

## Milestone 2 · Make the whole workflow usable

Make a typed block editor for fixture deployment, calls, expectations, time, Markdown and plots. Run a dependency graph against isolated Tevm clients. Implement invalidation, branch comparison, autosave, export and a headless grading CLI. Use a constrained data format so opening a notebook cannot execute arbitrary host code.

A typeset lab journal with marginal results, draggable cells, inline errors and printable reports. Ship a shareable notebook with all required state.

Support first run, meaningful edits, a repeat visit, reset, cancellation, empty data and recovery. Keep a useful sample one click away. Give the project a distinct visual identity. Include keyboard navigation, readable focus, touch layouts, screen-reader labels, clear failure messages and reduced motion. Test the principal interaction at phone and desktop widths. Remove dead controls.

## Milestone 3 · Make it trustworthy

Prove incremental results match a fresh run. Cover cycles, stale cells, thrown calls, malformed imports, cancellation and independent forks. Include three authored notebooks with executable exercises and accessible charts.

Write independent expected results, negative cases, integration tests and a real browser journey. Check isolation between users and runs. Set size and execution limits on imports and background work. Use local synthetic fixtures and integer units. Never handle live funds or require secrets. Measure cold start and the largest sample. Report the environment, workload, timing and specific limitations.

## Milestone 4 · Ship responsibly

Provide pinned dependencies, reproducible builds, a CI-ready command, architecture notes, an illustrated walkthrough, troubleshooting, cleanup and a changelog. Audit dependencies before release, document remaining issues, and avoid unsupported safety claims. Maintain versioned data, an upgrade fixture and a recovery procedure as soon as state persists. Test clean installation and state migration against the exact candidate. Keep failed runs visible and correct the cause of any flaky test. Record measured evidence and remaining gaps. Keep release status accurate until independent pre-release and post-release onboarding and upgrade checks have passed.
