"""The shapes the ER diagram is drawn from and drawn with.

They are the JSON every er-kit binding reads, so the keys are camelCase: a schema written for
one language is read by the others as it is.
"""

# The keys are the wire format's, not Python's.
# ruff: noqa: N815

from __future__ import annotations

from collections.abc import Mapping, Sequence
from typing import Literal, TypedDict

DiagramTheme = Literal["light", "dark"]
WireStyle = Literal["orthogonal", "curved"]
"""How a wire runs: along the grid and round the cards, or field to field in a curve."""
Cardinality = Literal["zero-one", "one", "zero-many", "many"]
RelationOrigin = Literal["inferred", "declared", "relations", "annotated", "implicit-many-to-many"]
"""Where a relation came from, which is what the drawing dashes an edge on.

``inferred`` is a real foreign key, drawn solid. ``declared`` (also read as ``relations`` or
``annotated``) is declared in the schema only, drawn dashed. ``implicit-many-to-many`` is a join
table neither model has a column for, drawn dashed off the card headers.
"""


class Point(TypedDict):
    """A place on the canvas."""

    x: float
    y: float


class Box(TypedDict):
    """A box on the canvas: its top-left corner and its size."""

    x: float
    y: float
    width: float
    height: float


LayoutPositions = Mapping[str, Point]
"""Where each block's top-left corner sits on the canvas, by name."""


class DiagramIndex(TypedDict):
    """A block attribute of a model: its key, a unique constraint or an index."""

    type: Literal["id", "normal", "unique", "fulltext"]
    fields: Sequence[str]


class _SchemaFieldRequired(TypedDict):
    name: str
    kind: Literal["scalar", "object", "enum", "unsupported"]


class SchemaField(_SchemaFieldRequired, total=False):
    """A field of a model as the drawing shows it; an ``object`` field is a relation, not drawn."""

    type: str
    isList: bool
    isRequired: bool
    isId: bool
    isUnique: bool
    isForeignKey: bool
    documentation: str | None
    attributes: Sequence[str]


class _SchemaModelRequired(TypedDict):
    name: str
    fields: Sequence[SchemaField]


class SchemaModel(_SchemaModelRequired, total=False):
    """A model as the drawing shows it: a card with a row per field."""

    dbName: str | None
    schema: str | None
    primaryKey: Sequence[str] | None
    indexes: Sequence[DiagramIndex]


class _SchemaEnumValueRequired(TypedDict):
    name: str


class SchemaEnumValue(_SchemaEnumValueRequired, total=False):
    """A member of an enum: its name, and the value the database stores when that differs."""

    dbName: str | None


class _SchemaEnumRequired(TypedDict):
    name: str
    values: Sequence[str | SchemaEnumValue]


class SchemaEnum(_SchemaEnumRequired, total=False):
    """An enum as the drawing shows it: a card with a row per value."""

    dbName: str | None


class _RelationEndRequired(TypedDict):
    model: str


class RelationEnd(_RelationEndRequired, total=False):
    """One end of a relation: the field an edge is drawn from or to."""

    field: str
    cardinality: Cardinality


# `from` is a keyword, so the ends are spelled out in the functional form.
_SchemaRelationRequired = TypedDict(
    "_SchemaRelationRequired", {"from": RelationEnd, "to": RelationEnd}
)


class SchemaRelation(_SchemaRelationRequired, total=False):
    """A relation as the drawing shows it: an edge from a field of one model to another's."""

    origin: RelationOrigin
    onDelete: str | None
    onUpdate: str | None
    name: str | None


class _DiagramSchemaRequired(TypedDict):
    models: Sequence[SchemaModel]
    relations: Sequence[SchemaRelation]


class DiagramSchema(_DiagramSchemaRequired, total=False):
    """What the layout places: the blocks, and which of them the relations tie together."""

    enums: Sequence[SchemaEnum]
    notePrefixes: Sequence[str]


class DiagramInput(DiagramSchema, total=False):
    """Everything a drawing is made from: the schema, where each block sits, and the theme."""

    positions: LayoutPositions
    theme: DiagramTheme
    wireStyle: WireStyle


class _WireEndsRequired(TypedDict):
    source: Point
    target: Point


class WireEnds(_WireEndsRequired, total=False):
    """A wire to lay out: where it leaves and arrives, and what it says on the way."""

    loops: bool
    caption: Sequence[str]


class _LaidWireRequired(TypedDict):
    points: list[Point]
    caption: Box | None


class LaidWire(_LaidWireRequired, total=False):
    """A wire laid out: the corners it turns at, and where its caption stands, if it has one."""

    path: str
    """The wire as an SVG path, when it is not the polyline through `points`: a curved wire."""
