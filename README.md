# er-kit

ER diagram tooling for every language, from one Rust core.

## Packages

| Package                                      | What it is                                                          |
| -------------------------------------------- | ------------------------------------------------------------------- |
| [`er-diagram`](./npm/er-diagram)             | Layout, wire routing and SVG/PNG rendering, for Node.js and browser |
| [`er-diagram`](./pypi/er-diagram) (PyPI)     | The same, for Python                                                |
| [`er-diagram-react`](./npm/er-diagram-react) | The diagram as React components                                     |
| [`er-sql`](./npm/er-sql)                     | A SQL analyzer for an ER schema, with no dependencies               |
| [`er-sql-react`](./npm/er-sql-react)         | The SQL views as React components                                   |
| [`er-data-react`](./npm/er-data-react)       | The data views as React components                                  |
| [`er-studio-react`](./npm/er-studio-react)   | The parts of a Studio's screen as React components                  |

## Usage

```js
import { renderSvg } from "er-diagram";

const svg = renderSvg({ models, relations, enums });
```

```python
import er_diagram

svg = er_diagram.render_svg({"models": models, "relations": relations})
```

Each package's README has the rest.

## License

Distributed under the MIT License. See [LICENSE](https://github.com/nakita628/er-kit?tab=MIT-1-ov-file) for more information.
