# er-studio-react

The parts of a schema Studio's screen as React components — what the studios of drizzler,
hekireki and djangoer share: the shell and its sidebar, split panes, the command palette, the
fields table, the details panel, the documentation views, the problem list, the schema's error
line and the query page's result pane.

Styled with Tailwind CSS v4 and HeroUI v3. Add one line to the stylesheet where they are set up
(and `er-data-react`'s, for the result pane's table).

```css
@import "tailwindcss";
@import "@heroui/react/styles";
@import "er-data-react/tailwind.css";
@import "er-studio-react/tailwind.css";
```

```tsx
import { DetailsPanel, FieldsTable, SidebarFrame, SplitPane, StudioShell } from "er-studio-react";

<StudioShell
  storageKey="studio:sidebar"
  bar={<strong>{title}</strong>}
  sidebar={({ hide }) => <SidebarFrame onHide={hide} {...sidebar} />}
>
  <SplitPane
    direction="row"
    storageKey="studio:details"
    defaultRatio={0.62}
    label="Resize the details"
    first={<FieldsTable {...fields} />}
    second={<DetailsPanel {...details} />}
  />
</StudioShell>;
```

## Responsive

Every part answers to its own width, not the window's, so a studio in a side panel of a wide
window is narrow too.

| Part          | Narrow below | What changes                                                        |
| ------------- | ------------ | ------------------------------------------------------------------- |
| `StudioShell` | 48rem        | The sidebar becomes a drawer over the page, opened from a top bar   |
| `SplitPane`   | 40rem        | A row of two panes is stacked, the second under the first           |
| `ErrorBand`   | 48rem        | The note beside the error is left out, and the padding is tightened |
| `FieldsTable` | 42rem        | Attributes and documentation go under the field's name, not beside  |
| `ResultPane`  | 28rem        | The rows become cards (`er-data-react`'s `ResultTable`)             |

- The drawer starts shut, and shuts again when a link in it is followed, when the page behind
  it is pressed, and on Escape. Folding the sidebar away on a wide screen is remembered.
- A stacked `SplitPane` shares the height evenly until dragged, and remembers that share apart
  from the side-by-side one. `stackBelow={0}` never stacks.
- The widths are exported (`SHELL_NARROW_WIDTH`, `SPLIT_STACK_WIDTH`), with `useWidth` and the
  pure `ShellLayout` for a host that keeps the state itself.

Links are the host's, through a `LinkRenderer`, so no router is assumed. The shells
(`StudioShell`, `SplitPane`, `CopyButton`, the schema's error line) keep the state; every
component under them is pure.

## Layout of the source

```
src/types.ts                    where a link leads, a field as the studios show it, a query's run
src/components/ui               pure components with one job each: a code block, a mark, a layout
src/components                  pure components put together from those: the panels, the result pane
src/features/shell              `StudioShell`
src/features/split              `SplitPane`: the share of two panes, dragged and remembered
src/features/command-palette    `CommandPalette`: its chord, and a schema's entries
src/features/fields             `FieldsTable`
src/features/docs               `DocsView`
src/features/schema-error       the schema's error line
src/features/clipboard          `CopyButton`, and writing to the clipboard
src/features/search             a value settled after typing
src/features/theme              light or dark: chosen, remembered, and put on the page
src/features/responsive         the hook that measures a part's width
src/features/storage            what the studio remembers in the browser
src/utils                       logic, one job a file: a model's relations, the fields a search keeps,
                                a run's table and the words for it, code cut into tokens, the
                                palette's ranking, the docs' anchors, the class names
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

Distributed under the MIT License. See [LICENSE](https://github.com/nakita628/er-kit/blob/main/npm/er-studio-react/LICENSE) for more information.
