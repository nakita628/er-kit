# er-sql-react

The SQL views as React components, on [er-sql]'s analysis:

- `SqlEditor` — a CodeMirror editor that completes the schema's tables and columns, shows what a
  name is on hover, and underlines what the analysis found wrong;
- `FlowView` — a statement's data flow as a graph (React Flow);
- `ColumnsView`, `TypeView` — the result columns with their lineage, and the row type inferred;
- `ParamsPanel` — a field per parameter;
- `PlanView` — a query plan, as `er-sql`'s `planOf` reads it.

Styled with Tailwind CSS v4 and HeroUI v3. Add one line to the stylesheet where they are set up;
React Flow's stylesheet comes with it.

```css
@import "tailwindcss";
@import "@heroui/react/styles";
@import "er-sql-react/tailwind.css";
```

```tsx
import { analyze } from "er-sql";
import { FlowView, SqlEditor } from "er-sql-react";
```

`PlanView` answers to its own width: where a step's detail and numbers do not fit beside its
name, they go on lines of their own under it.

`SqlEditor` and `FlowView` keep the state; every other component is pure. It does not depend on
the ER diagram: `er-chart-react` and this package stand side by side.

## Layout of the source

```
src/types.ts                  a value as a driver takes it, and a table as the editor knows it
src/components/ui             pure components with one job each: a flow node, the columns, the plan
src/features/editor           `SqlEditor`, and its CodeMirror extensions
src/features/flow             `FlowView`, and the hook that lays its graph out
src/utils                     logic, one job a file: what the editor completes and what a position
                              names, the flow's graph and layout, what to bind, the inferred types
src/utils/theme               the palettes, as CSS custom properties
```

The dependencies run one way: `features` → `components` → `components/ui`, and each of them →
`utils`. A component and a util are pure: no state, no effect, nothing asked of the browser. A
feature keeps those, and hands what they come to on as props and arguments. `vp lint` holds a file
to the part it is in (`vite.config.ts`).

Another folder is imported by its alias, `@/utils/…` (`paths` in `tsconfig.json`), and only a file's
own folder by `./`. `pnpm build` writes each alias out as a relative path in `dist`, and a package
that depends on this one reads its types from there: `pnpm build:react` at the root builds them,
and `pnpm lint` runs it first.

[er-sql]: ../er-sql

## License

Distributed under the MIT License. See [LICENSE](https://github.com/nakita628/er-kit/blob/main/npm/er-sql-react/LICENSE) for more information.
