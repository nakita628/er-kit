# er-chart

ER diagram layout, wire routing and SVG/PNG rendering, in Rust, for Node.js and the browser. It
draws the same diagram [drizzler] and [hekireki] do, byte for byte.

## Use from Node.js

```js
const { renderSvg, renderPng, autoLayout, layoutWires } = require("er-chart");

const svg = renderSvg({ models, relations, enums }); // laid out automatically
const png = renderPng({ models, relations, enums, theme: "dark" });
const positions = autoLayout({ models, relations, enums }); // { [name]: { x, y } }
```

The input is the shape both tools already build (`DiagramInput` in `npm/er-chart/index.d.ts`).
A relation's `origin` reads either tool's word for a relation no foreign key backs (`relations`,
`annotated`), and the notes under a field are read by prefix (`notePrefixes`), Drizzle's and
Prisma's both by default.

## Wire style

`wireStyle` says how the wires between the cards run.

```js
const svg = renderSvg({ models, relations, enums, wireStyle: "curved" });
```

| `wireStyle`              | How a wire runs                                                                               |
| ------------------------ | --------------------------------------------------------------------------------------------- |
| `"orthogonal"` (default) | Along the grid, turning at right angles, round the cards and apart from the other wires       |
| `"curved"`               | A smooth curve from field to field. Nothing is routed round, so it may cross a card or a wire |

`renderPng` takes the same, and `layoutWires` takes it as its third argument.

## Use in the browser

```js
import { renderSvg, autoLayout, layoutWires } from "er-chart";
```

The same package, and the same functions but for the PNG, which a browser makes of the SVG
itself. Outside Node.js the import resolves to the WebAssembly build of the core (`er-chart/wasm`
names it outright), which carries its module inside the JavaScript: nothing to fetch, and no
bundler plugin to set up. It is loaded with a top-level `await`, so it needs ES2022 modules.

```sh
pnpm --filter er-chart build:wasm     # or: bazel build //npm/er-chart:wasm_module
```

## License

Distributed under the MIT License. See [LICENSE](https://github.com/nakita628/er-kit/blob/main/npm/er-chart/LICENSE) for more information.

[drizzler]: https://github.com/nakita628/drizzler
[hekireki]: https://github.com/nakita628/hekireki
