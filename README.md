# er-kit

ER diagram tooling for every language, from one Rust core.

## Packages

| Package                                    | What it is                                                          |
| ------------------------------------------ | ------------------------------------------------------------------- |
| [`er-chart`](./npm/er-chart)               | Layout, wire routing and SVG/PNG rendering, for Node.js and browser |
| [`er-chart`](./pypi/er-chart) (PyPI)       | The same, for Python                                                |
| [`er-chart-react`](./npm/er-chart-react)   | The diagram as React components                                     |
| [`er-sql`](./npm/er-sql)                   | A SQL analyzer for an ER schema, with no dependencies               |
| [`er-sql-react`](./npm/er-sql-react)       | The SQL views as React components                                   |
| [`er-data-react`](./npm/er-data-react)     | The data views as React components                                  |
| [`er-studio-react`](./npm/er-studio-react) | The parts of a Studio's screen as React components                  |

## Usage

```js
import { renderSvg } from "er-chart";

const svg = renderSvg({ models, relations, enums });
```

```python
import er_chart

svg = er_chart.render_svg({"models": models, "relations": relations})
```

Wires are smooth curves by default; `wireStyle: "orthogonal"` runs them along the grid.

```js
const svg = renderSvg({ models, relations, enums, wireStyle: "orthogonal" });
```

Each package's README has the rest.

## License

Distributed under the MIT License. See [LICENSE](https://github.com/nakita628/er-kit?tab=MIT-1-ov-file) for more information.
