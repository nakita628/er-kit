# er-diagram

ER diagram layout, wire routing and SVG/PNG rendering, in Rust, for Node.js and the browser. It
draws the same diagram [drizzler] and [hekireki] do, byte for byte.

## Use from Node.js

```js
const { renderSvg, renderPng, autoLayout, layoutWires } = require("er-diagram");

const svg = renderSvg({ models, relations, enums }); // laid out automatically
const png = renderPng({ models, relations, enums, theme: "dark" });
const positions = autoLayout({ models, relations, enums }); // { [name]: { x, y } }
```

`wireStyle` says how the wires run (`layoutWires` takes the same as its third argument):
`"orthogonal"`, the default, along the grid and round the cards; `"curved"`, from field to field
in a smooth curve.

The input is the shape both tools already build (`DiagramInput` in `npm/er-diagram/index.d.ts`).
A relation's `origin` reads either tool's word for a relation no foreign key backs (`relations`,
`annotated`), and the notes under a field are read by prefix (`notePrefixes`), Drizzle's and
Prisma's both by default.

## Use in the browser

```js
import { renderSvg, autoLayout, layoutWires } from "er-diagram";
```

The same package, and the same functions but for the PNG, which a browser makes of the SVG
itself. Outside Node.js the import resolves to the WebAssembly build of the core (`er-diagram/wasm`
names it outright), which carries its module inside the JavaScript: nothing to fetch, and no
bundler plugin to set up. It is loaded with a top-level `await`, so it needs ES2022 modules.

```sh
pnpm --filter er-diagram build:wasm     # or: bazel build //npm/er-diagram:wasm_module
```

## License

Distributed under the MIT License. See [LICENSE](https://github.com/nakita628/er-kit/blob/main/npm/er-diagram/LICENSE) for more information.

[drizzler]: https://github.com/nakita628/drizzler
[hekireki]: https://github.com/nakita628/hekireki
