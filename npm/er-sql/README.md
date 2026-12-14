# er-sql

A SQL analyzer for an ER schema, written by hand (no parser library): from the SQL text and the
schema alone, with no database, it gives each statement's

- result columns, with their types and nullability,
- the tables and columns it touches,
- parameters,
- data flow,
- mistakes, as diagnostics,

and reads the `EXPLAIN` output of SQLite, PostgreSQL and MySQL into one tree (`explainStatement`,
`planOf`). Pure TypeScript with no dependencies: it runs on a server, in a browser or in a worker.

```ts
import { analyze } from "er-sql";

const { statements } = analyze("SELECT id, email FROM users WHERE id = ?", schema);
```

It is the analyzer hekireki and drizzler each kept a copy of.

## License

Distributed under the MIT License. See [LICENSE](https://github.com/nakita628/er-kit/blob/main/npm/er-sql/LICENSE) for more information.
