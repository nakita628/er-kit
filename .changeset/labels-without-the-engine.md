---
"er-chart-react": minor
"er-studio-react": patch
---

`fieldTypeLabel` and `fieldDetail` are written in TypeScript and exported from `er-chart-react/labels`, which does not import er-chart: a page that lists fields and draws no diagram no longer loads the WebAssembly module for a label.
