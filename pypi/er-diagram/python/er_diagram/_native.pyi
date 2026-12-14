from collections.abc import Sequence

from er_diagram._types import (
    Box,
    DiagramInput,
    DiagramSchema,
    LaidWire,
    Point,
    SchemaRelation,
    WireEnds,
    WireStyle,
)

def auto_layout(schema: DiagramSchema) -> dict[str, Point]:
    """Where each block goes when nobody has placed it."""

def render_svg(input: DiagramInput) -> str:
    """The ER diagram as a standalone SVG document; laid out automatically without positions."""

def render_png(input: DiagramInput, scale: float = 2.0) -> bytes:
    """The ER diagram as PNG bytes, at twice its size unless another scale is given."""

def svg_to_png(svg: str, scale: float = 2.0) -> bytes:
    """Rasterise an SVG document, at twice its size unless another scale is given."""

def with_raster_fonts(svg: str) -> str:
    """A drawing with the font stacks a rasteriser without per-glyph fallback needs."""

def layout_wires(
    wires: Sequence[WireEnds], cards: Sequence[Box], style: WireStyle | None = None
) -> list[LaidWire]:
    """Every wire laid out and captioned: along the grid and round the cards, or as curves."""

def polyline_path(points: Sequence[Point]) -> str:
    """The SVG path through the points, with a rounded corner wherever it turns."""

def edge_caption(relation: SchemaRelation) -> list[str]:
    """What an edge says about itself, a line at a time."""

def text_units(text: str) -> int:
    """A label's width in units of the Latin advance; CJK counts as two."""

def truncate_label(text: str, max_width: float, advance: float) -> str:
    """A label cut to the width it may take, ending in an ellipsis."""
