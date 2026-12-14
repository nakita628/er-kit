"""The addon against the same fixtures the Rust core is held to.

What crosses into Python has to be what the TypeScript tools drew.
"""

from __future__ import annotations

import json
import os
import re
from pathlib import Path
from typing import Any, cast

import pytest

import erchart

FIXTURES = Path(
    os.environ.get(
        "ERCHART_FIXTURES",
        Path(__file__).parents[3] / "shared" / "rust-erchart" / "tests" / "fixtures",
    )
)
# The fixtures are the reference tools' own JSON, read as it is.
CASES: list[dict[str, Any]] = [
    json.loads(path.read_text(encoding="utf-8")) for path in sorted(FIXTURES.glob("case-*.json"))
]
LABELS: list[dict[str, Any]] = json.loads((FIXTURES / "labels.json").read_text(encoding="utf-8"))
PNG_SIGNATURE = bytes([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A])

cases = pytest.mark.parametrize("case", CASES, ids=[f"case-{case['seed']}" for case in CASES])


def diagram(schema: dict[str, Any], **placed: object) -> erchart.DiagramInput:
    """A fixture's schema with where it sits and its theme: the JSON as the tools wrote it."""
    return cast("erchart.DiagramInput", {**schema, **placed})


def first_drawn() -> dict[str, Any]:
    return next(case for case in CASES if case["schema"]["models"])


def test_there_are_fixtures() -> None:
    assert CASES


@cases
def test_auto_layout_places_the_blocks_where_dagre_does(case: dict[str, Any]) -> None:
    assert erchart.auto_layout(case["schema"]) == case["positions"]


@cases
def test_render_svg_draws_what_the_typescript_tools_draw(case: dict[str, Any]) -> None:
    schema = case["schema"]
    assert erchart.render_svg(diagram(schema, positions=case["positions"])) == case["svgLight"]
    dark = erchart.render_svg(diagram(schema, positions=case["positions"], theme="dark"))
    assert dark == case["svgDark"]
    assert erchart.render_svg(diagram(schema, positions=case["scattered"])) == case["svgScattered"]


@cases
def test_render_svg_lays_a_drawing_out_without_positions(case: dict[str, Any]) -> None:
    assert erchart.render_svg(case["schema"]) == case["svgLight"]


@cases
def test_layout_wires_routes_and_captions_the_same(case: dict[str, Any]) -> None:
    assert erchart.layout_wires(case["wires"]["wires"], case["wires"]["cards"]) == case["laid"]


def test_a_curved_wire_comes_with_its_own_path() -> None:
    wire = {"source": {"x": 0, "y": 0}, "target": {"x": 240, "y": 100}}
    [laid] = erchart.layout_wires([wire], [], "curved")  # type: ignore[list-item]
    assert laid.get("path") == "M0 0L20 0C120 0 120 100 220 100L240 100"
    assert "path" not in erchart.layout_wires([wire], [])[0]  # type: ignore[list-item]


def test_a_wire_style_it_does_not_know_is_refused() -> None:
    with pytest.raises(ValueError, match="wire style"):
        erchart.layout_wires([], [], "wavy")  # type: ignore[arg-type]


@cases
def test_edge_caption_and_polyline_path_read_the_same(case: dict[str, Any]) -> None:
    captions = [erchart.edge_caption(relation) for relation in case["schema"]["relations"]]
    assert captions == case["captions"]
    paths = [
        erchart.polyline_path(
            [wire["source"], {"x": wire["target"]["x"], "y": wire["source"]["y"]}, wire["target"]]
        )
        for wire in case["wires"]["wires"]
    ]
    assert paths == case["paths"]


@pytest.mark.parametrize("label", LABELS, ids=[str(index) for index in range(len(LABELS))])
def test_labels_are_measured_and_cut_the_same(label: dict[str, Any]) -> None:
    assert erchart.text_units(label["text"]) == label["units"]
    cut = erchart.truncate_label(label["text"], label["maxWidth"], label["advance"])
    assert cut == label["cut"]


def svg_width(svg: str) -> int:
    match = re.search(r'width="(\d+)"', svg)
    assert match is not None
    return int(match.group(1))


def test_render_png_makes_a_png_at_twice_the_size() -> None:
    drawn = first_drawn()
    png = erchart.render_png(drawn["schema"])
    assert png[:8] == PNG_SIGNATURE
    assert int.from_bytes(png[16:20], "big") == svg_width(drawn["svgLight"]) * 2


def test_svg_to_png_rasterises_at_the_scale_it_is_given() -> None:
    drawn = first_drawn()
    png = erchart.svg_to_png(erchart.with_raster_fonts(drawn["svgLight"]), 1)
    assert png[:8] == PNG_SIGNATURE
    assert int.from_bytes(png[16:20], "big") == svg_width(drawn["svgLight"])


def test_svg_to_png_refuses_what_is_not_svg() -> None:
    with pytest.raises(ValueError, match="could not be read"):
        erchart.svg_to_png("not a drawing")


def test_a_schema_that_is_not_one_is_refused() -> None:
    with pytest.raises(ValueError, match="name"):
        erchart.render_svg({"models": [{"fields": []}], "relations": []})  # type: ignore[typeddict-item]


def model(name: str) -> erchart.SchemaModel:
    return {"name": name, "fields": [{"name": "id", "kind": "scalar", "type": "Int"}]}


def end(name: str) -> erchart.RelationEnd:
    return {"model": name, "field": "id", "cardinality": "one"}


def related(origin: erchart.RelationOrigin) -> str:
    return erchart.render_svg(
        {
            "models": [model("a"), model("b")],
            "relations": [{"origin": origin, "from": end("a"), "to": end("b")}],
        }
    )


def test_either_tool_s_word_for_an_unbacked_relation_is_read() -> None:
    dashed = 'stroke-dasharray="5 4"'
    assert dashed not in related("inferred")
    assert dashed in related("relations")
    assert related("annotated") == related("relations")
    assert related("declared") == related("relations")
