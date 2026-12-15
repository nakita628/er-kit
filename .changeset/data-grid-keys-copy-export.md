---
"er-data-react": minor
---

`DataGrid` takes its page away as `ResultTable` does (copy as TSV, CSV or JSON, download CSV or JSON; `fileName`, `onExported`), copies one cell (a button beside the pencil, and ⌘C / Ctrl+C on a focused cell), moves to the search on `/`, starts an edit on Enter on a focused cell, and remembers the columns folded away under `storageKey` (or hands them to the host: `hiddenColumns` / `onHiddenColumnsChange`).
