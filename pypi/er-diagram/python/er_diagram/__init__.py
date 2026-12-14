"""ER diagram layout, wire routing and SVG/PNG rendering, in Rust.

Every function is pure: it reads the dicts and lists it is given and returns new ones. The shapes
are the JSON every er-kit binding reads, camelCase keys included, typed in :mod:`er_diagram._types`.
"""

from er_diagram._native import (
    auto_layout,
    edge_caption,
    layout_wires,
    polyline_path,
    render_png,
    render_svg,
    svg_to_png,
    text_units,
    truncate_label,
    with_raster_fonts,
)
from er_diagram._types import (
    Box,
    Cardinality,
    DiagramIndex,
    DiagramInput,
    DiagramSchema,
    DiagramTheme,
    LaidWire,
    LayoutPositions,
    Point,
    RelationEnd,
    RelationOrigin,
    SchemaEnum,
    SchemaEnumValue,
    SchemaField,
    SchemaModel,
    SchemaRelation,
    WireEnds,
    WireStyle,
)

__all__ = [
    "Box",
    "Cardinality",
    "DiagramIndex",
    "DiagramInput",
    "DiagramSchema",
    "DiagramTheme",
    "LaidWire",
    "LayoutPositions",
    "Point",
    "RelationEnd",
    "RelationOrigin",
    "SchemaEnum",
    "SchemaEnumValue",
    "SchemaField",
    "SchemaModel",
    "SchemaRelation",
    "WireEnds",
    "WireStyle",
    "auto_layout",
    "edge_caption",
    "layout_wires",
    "polyline_path",
    "render_png",
    "render_svg",
    "svg_to_png",
    "text_units",
    "truncate_label",
    "with_raster_fonts",
]
