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

## License

Distributed under the MIT License. See [LICENSE](https://github.com/nakita628/er-kit/blob/main/npm/er-data-react/LICENSE) for more information.
