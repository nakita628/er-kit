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
src/components/ui             pure components with one job each: a flow node, the columns, the plan
src/features/editor           `SqlEditor`: what it knows of the schema, its CodeMirror extensions
src/features/flow             `FlowView`: the graph as React Flow draws it, and where each node sits
src/features/params           the parameter fields, and what to bind for what was typed
src/features/types            the inferred types as TypeScript reads them
src/features/theme            the palettes, as CSS custom properties
src/features/styles           the class names the views share
```

A feature holds its state, its effects and its pure functions, and uses the components. A
component keeps no state: what it reads from a feature is a pure function or a type, never a hook.

[er-sql]: ../er-sql

## License

Distributed under the MIT License. See [LICENSE](https://github.com/nakita628/er-kit/blob/main/npm/er-sql-react/LICENSE) for more information.
