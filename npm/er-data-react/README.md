# er-data-react

Data views for a database as React components: the rows of a SELECT (`ResultTable`), and the grid
and forms that edit a table (`DataGrid`). It does not depend on the ER diagram.

Styled with Tailwind CSS v4 and HeroUI v3. Add one line to the stylesheet where they are set up.

```css
@import "tailwindcss";
@import "@heroui/react/styles";
@import "er-data-react/tailwind.css";
```

```tsx
import { DataGrid, ResultTable } from "er-data-react";

<ResultTable columns={["id", "email"]} rows={rows} theme="dark" fileName="users" />;

<DataGrid
  table="users"
  fields={fields} // [{ name, input: "text" | "number" | "integer" | "boolean" | "enum", isRequired, isId, ... }]
  rows={page} // the current page's rows, fetched by the host
  total={total}
  skip={skip}
  pageSize={100}
  onPage={setSkip}
  search={search}
  onSearchChange={setSearch}
  onInsert={(values) => api.insert(values)} // may return a Promise; the views wait for it
  onUpdate={(key, values) => api.update(key, values)} // only the columns that changed
  onDelete={(keys) => api.delete(keys)}
  storageKey="studio:columns:users" // remembers the columns folded away
  fileName="users" // what the page is downloaded as
/>;
```

- Responsive by its own width, not the screen's: on a narrow container (below 28rem — a phone,
  or a side panel on a wide screen) rows become cards that fold shut, and a row is edited in a
  form.
- `ResultTable` filters as you type, sorts by a column, picks columns, and copies or downloads
  what is on screen (TSV, CSV, JSON).
- `DataGrid` edits a cell in place, adds a row in a form, and deletes the selected rows after a
  confirmation. What is sent is decided by pure functions (`planCell`, `planForm`): a value that
  can be seen to be wrong is not sent, and neither is one that did not change.
- `DataGrid` copies or downloads the page on screen as `ResultTable` does (`fileName`), and
  copies one cell with the button beside its pencil.
- `DataGrid` by the keyboard: `/` goes to the search, Enter on a focused cell edits it, ⌘C /
  Ctrl+C copies it (the text an edit would start from).
- The columns folded away in `DataGrid` are remembered under `storageKey`, or kept by the host
  with `hiddenColumns` / `onHiddenColumnsChange`.
- The pure parts and the row helpers are exported too.

## Layout of the source

```
src/types.ts                  what the views are told of a table's columns, and a row's values
src/components/ui             pure components with one job each: a cell's input, a menu, the pager
src/components                pure components put together from those: the grid, the cards, the form
src/features/data-grid        `DataGrid`, and the keys it is driven with
src/features/result-table     `ResultTable`
src/features/editing          the edits under way, and the run they are sent in
src/features/columns          the columns folded away, as the browser remembers them
src/features/export           the rows as a file or on the clipboard
src/features/responsive       the hook that measures a view's width
src/features/clipboard        writing to the clipboard
src/features/storage          what a view remembers in the browser
src/utils                     logic, one job a file: a cell's text, a row's key, sorting, filtering,
                              CSV / TSV / JSON, what an edit comes to, paging, where a search matched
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

## License

Distributed under the MIT License. See [LICENSE](https://github.com/nakita628/er-kit/blob/main/npm/er-data-react/LICENSE) for more information.
