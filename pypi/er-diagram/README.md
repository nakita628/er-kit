# er-diagram

ER diagram layout, wire routing and SVG/PNG rendering, in Rust.

```python
import er_diagram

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

svg = er_diagram.render_svg(schema)  # laid out automatically
png = er_diagram.render_png({**schema, "theme": "dark"})  # bytes
positions = er_diagram.auto_layout(schema)  # {"user": {"x": 40.0, "y": 40.0}}
```

The input is the same shape every er-kit binding reads — the JSON a schema tool already
produces, camelCase keys included — so one schema file serves Python and Node.js alike. The
types are in `er_diagram._types`.

## License

Distributed under the MIT License. See [LICENSE](https://github.com/nakita628/er-kit/blob/main/pypi/er-diagram/LICENSE) for more information.
