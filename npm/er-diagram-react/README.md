# er-diagram-react

The ER diagram as React components: an interactive canvas on [React Flow], laid out and routed
by [er-diagram], and a collapsible list for narrow screens. It is the Studio canvas of drizzler,
hekireki and djangoer.

Styled with Tailwind CSS v4 and HeroUI v3. Add one line to the stylesheet where they are set up;
React Flow's stylesheet comes with it.

```css
@import "tailwindcss";
@import "@heroui/react/styles";
@import "er-diagram-react/tailwind.css";
```

```tsx
import { SchemaCanvas } from "er-diagram-react";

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

- The layout, the wires and their captions are er-diagram's, so the canvas, the downloaded SVG/PNG
  and what a generator writes with er-diagram agree. In a browser er-diagram is its WebAssembly build;
  it loads with a top-level `await`, so the bundle has to target ES2022 or later.
- Pure components: everything but `SchemaCanvas` (cards, edges, toolbar, icons) renders from its
  props alone. State is kept in `SchemaCanvas` and `src/hooks/`.
- `toolbar={(actions) => <MyToolbar {...actions} />}` replaces the default toolbar (PNG, SVG, Auto
  layout); `toolbar={null}` hides it.
- `positions` is read when the schema's structure changes. To load the layout of another schema,
  re-mount the canvas with a `key`.
- `wireStyle` says how the wires run: `"orthogonal"` (the default) along the grid and round the
  cards, `"curved"` from field to field in a smooth curve. The downloads are drawn the same way.
  A curved wire is not routed round anything, so it may cross a card or another wire.
- `palette={{ node: "#0f766e" }}` overrides any of `PALETTES`' colours on the canvas. The
  downloaded SVG/PNG are drawn by er-diagram in the theme's own colours: it does not take a palette
  yet.
- On a narrow canvas (below 28rem) the default is a list of collapsible model cards; `view`
  pins one of the two.
- Also: `touched` (the tables and columns a SQL statement uses), `focus` / `selected`, `minimap`
  / `controls`.
- Requires React 19.2 or later (`useEffectEvent`).

## Layout of the source

```
src/core.ts        er-diagram as the canvas reads it, with what is asked per field kept
src/schema.ts      the shapes a canvas is handed
src/lib            pure functions: the graph, the geometry, the class names
src/components     pure components
src/hooks          state, effects and React Flow's store
src/browser        the DOM: drawing a PNG
src/theme, src/ui  the palettes and the small parts the views share (internal)
```

[React Flow]: https://reactflow.dev
[er-diagram]: ../er-diagram

## License

Distributed under the MIT License. See [LICENSE](https://github.com/nakita628/er-kit/blob/main/npm/er-diagram-react/LICENSE) for more information.
