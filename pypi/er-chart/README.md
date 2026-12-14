# er-chart

ER diagram layout, wire routing and SVG/PNG rendering, in Rust.

```python
import er_chart

schema = {
    "models": [
        {
            "name": "user",
            "dbName": "users",
            "fields": [{"name": "id", "kind": "scalar", "type": "Int", "isId": True}],
        }
    ],
    "relations": [],
}

svg = er_chart.render_svg(schema)  # laid out automatically
png = er_chart.render_png({**schema, "theme": "dark"})  # bytes
positions = er_chart.auto_layout(schema)  # {"user": {"x": 40.0, "y": 40.0}}
```

The input is the same shape every er-kit binding reads — the JSON a schema tool already
produces, camelCase keys included — so one schema file serves Python and Node.js alike. The
types are in `er_chart._types`.

## Wire style

`wireStyle` says how the wires between the cards run. The key is camelCase, as in the rest of the
input.

```python
svg = er_chart.render_svg({**schema, "wireStyle": "curved"})
```

| `wireStyle`              | How a wire runs                                                                               |
| ------------------------ | --------------------------------------------------------------------------------------------- |
| `"orthogonal"` (default) | Along the grid, turning at right angles, round the cards and apart from the other wires       |
| `"curved"`               | A smooth curve from field to field. Nothing is routed round, so it may cross a card or a wire |

`render_png` takes the same, and `layout_wires` takes it as its third argument.

## License

Distributed under the MIT License. See [LICENSE](https://github.com/nakita628/er-kit/blob/main/pypi/er-chart/LICENSE) for more information.
