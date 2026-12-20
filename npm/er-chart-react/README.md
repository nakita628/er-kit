# er-chart-react

The ER diagram as React components: an interactive canvas on [React Flow], laid out and routed
by [er-chart], and a collapsible list for narrow screens. It is the Studio canvas of drizzler,
hekireki and djangoer.

Styled with Tailwind CSS v4 and HeroUI v3. Add one line to the stylesheet where they are set up;
React Flow's stylesheet comes with it.

```css
@import "tailwindcss";
@import "@heroui/react/styles";
@import "er-chart-react/tailwind.css";
```

```tsx
import { SchemaCanvas } from "er-chart-react";

<div style={{ height: 600 }}>
  <SchemaCanvas
    schema={schema} // { models, relations: [{ id, ...relation }], enums }
    positions={saved} // stored positions; a block without one is laid out automatically
    onPositionsChange={save} // called after a drag or Auto layout
    theme="dark"
    onOpenNode={({ kind, name }) => navigate(`/${kind}s/${name}`)} // an open button on each card
  />
</div>;
```

- The layout, the wires and their captions are er-chart's, so the canvas, the downloaded SVG/PNG
  and what a generator writes with er-chart agree. In a browser er-chart is its WebAssembly build;
  it loads with a top-level `await`, so the bundle has to target ES2022 or later.
- Pure components: everything but `SchemaCanvas` (cards, edges, toolbar, icons) renders from its
  props alone. State is kept in `SchemaCanvas` and the hooks under `src/features/`.
- `toolbar={(actions) => <MyToolbar {...actions} />}` replaces the default toolbar (PNG, SVG, Auto
  layout); `toolbar={null}` hides it.
- `positions` is read when the schema's structure changes. To load the layout of another schema,
  re-mount the canvas with a `key`.
- `palette={{ node: "#0f766e" }}` overrides any of `PALETTES`' colours on the canvas. The
  downloaded SVG/PNG are drawn by er-chart in the theme's own colours: it does not take a palette
  yet.
- On a narrow canvas (below 28rem) the default is a list of collapsible model cards; `view`
  pins one of the two.
- Also: `touched` (the tables and columns a SQL statement uses), `focus` / `selected`, `minimap`
  / `controls`.
- Requires React 19.2 or later (`useEffectEvent`).

## Labels without the engine

`fieldTypeLabel` and `fieldDetail` are plain string functions. A page that lists fields and draws
no diagram imports them from `er-chart-react/labels`, which does not load er-chart (in a browser,
its WebAssembly module).

```ts
import { fieldDetail, fieldTypeLabel } from "er-chart-react/labels";

fieldTypeLabel({ type: "String", isList: false, isRequired: false }); // "String?"
```

## Wire style

`wireStyle` says how the wires between the cards run. The downloaded SVG and PNG are drawn the
same way.

```tsx
<SchemaCanvas schema={schema} wireStyle="orthogonal" />
```

| `wireStyle`          | How a wire runs                                                                               |
| -------------------- | --------------------------------------------------------------------------------------------- |
| `"curved"` (default) | A smooth curve from field to field. Nothing is routed round, so it may cross a card or a wire |
| `"orthogonal"`       | Along the grid, turning at right angles, round the cards and apart from the other wires       |

## Layout of the source

```
src/schema.ts                 the shapes a canvas is handed
src/types.ts                  the schema as the canvas draws it, React Flow's nodes and edges
src/components/ui             pure components with one job each: a card's header, an edge, a toolbar
src/components                pure components put together from those: a model's card, the list
src/features/schema-canvas    `SchemaCanvas`, and which of its two views is shown
src/features/diagram          React Flow's canvas: the graph, the wires' geometry, the fit and focus
src/features/list             what a card of the list says of its relations
src/features/engine           er-chart as the canvas reads it, with what is asked per model kept
src/features/labels           a field's type label and detail line, without er-chart
src/features/export           the diagram as an SVG or a PNG file, and the download
src/features/theme            the palettes, as CSS custom properties
src/features/responsive       the width a view turns narrow at, and the hook that measures it
src/features/styles           the class names and measures a card and an edge are drawn with
```

A feature holds its state, its effects and its pure functions, and uses the components. A
component keeps no state: what it reads from a feature is a pure function or a type, never a hook.

[React Flow]: https://reactflow.dev
[er-chart]: ../er-chart

## License

Distributed under the MIT License. See [LICENSE](https://github.com/nakita628/er-kit/blob/main/npm/er-chart-react/LICENSE) for more information.
