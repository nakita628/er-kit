//! The ER diagram as one SVG document: the cards, the wires between them with the crow's-foot
//! symbols at their ends, and the captions on the wires, on the dotted canvas.
use std::collections::HashMap;

use crate::caption_text::edge_caption;
use crate::card::{
    anchor_y, has_field, place_enums, place_nodes, render_enum, render_node, PlacedNode,
};
use crate::constants::{
    palette, Palette, EDGE_LABEL_FONT_SIZE, EDGE_LABEL_LINE_HEIGHT, EDGE_LABEL_PADDING,
    EDGE_OFFSET, GRID, NODE_HEADER_HEIGHT,
};
use crate::geometry::{around, grow, spanning};
use crate::layout::{layout_blocks, note_prefixes};
use crate::num::{write_number as raw, write_rounded as n};
use crate::path::write_polyline_path;
use crate::text::{write_escaped, BASELINE, FONT_MONO};
use crate::types::{
    Cardinality, DiagramInput, LaidWire, Point, Positions, Rect, Relation, RelationOrigin, WireEnds,
};
use crate::wires::layout_wires_as;

// A relation is drawn solid, and dashed where nothing in the database backs it; an enum link is
// finer, dotted and quieter, so it never reads as a relation.
const EDGE_WIDTH: f64 = 1.4;
const EDGE_DASH: &str = "5 4";
const ENUM_LINK_WIDTH: f64 = 1.2;
const ENUM_LINK_DASH: &str = "2 4";
const ENUM_LINK_OPACITY: f64 = 0.75;
const CAPTION_RADIUS: f64 = 3.0;
const CAPTION_BORDER: f64 = 0.8;

const DOT_RADIUS: f64 = 0.7;
const PADDING: f64 = GRID * 2.0;
// The shadow a card casts on the canvas: a pixel down, a pixel soft, barely there.
const SHADOW_DY: f64 = 1.0;
const SHADOW_BLUR: f64 = 1.0;
const SHADOW_OPACITY: f64 = 0.08;
// IE (crow's foot) notation: the inner symbol is the maximum (a bar for one, the foot for many),
// the outer one the minimum (a bar for mandatory, a circle for optional). The origin sits where
// the edge meets the node, the symbols run back along the edge from there.
const CROW_FOOT: &str = "M0 -8 L-12 0 L0 8 M-12 0 L0 0";
const MAX_ONE_BAR: &str = "M-6 -6 L-6 6";
const MIN_ONE_BAR: &str = "M-15 -6 L-15 6";
// The ring for an optional end, centred a pixel past the bar a mandatory one draws.
const MIN_ZERO_CENTER: f64 = -16.0;
const MIN_ZERO_RADIUS: f64 = 3.2;

/// One end of an edge in IE notation, drawn towards the node the end touches.
fn render_cardinality(
    out: &mut String,
    cardinality: Cardinality,
    point: Point,
    flip: bool,
    palette: &Palette,
) {
    let (max, optional) = match cardinality {
        Cardinality::One => (MAX_ONE_BAR, false),
        Cardinality::ZeroOne => (MAX_ONE_BAR, true),
        Cardinality::Many => (CROW_FOOT, false),
        Cardinality::ZeroMany => (CROW_FOOT, true),
    };
    out.push_str("<g transform=\"translate(");
    n(out, point.x);
    out.push(' ');
    n(out, point.y);
    out.push(')');
    if flip {
        out.push_str(" scale(-1 1)");
    }
    out.push_str("\" fill=\"none\" stroke=\"");
    out.push_str(palette.edge);
    out.push_str("\" stroke-width=\"");
    raw(out, EDGE_WIDTH);
    out.push_str("\"><path d=\"");
    out.push_str(max);
    out.push_str("\"/>");
    if optional {
        out.push_str("<circle cx=\"");
        raw(out, MIN_ZERO_CENTER);
        out.push_str("\" cy=\"0\" r=\"");
        raw(out, MIN_ZERO_RADIUS);
        out.push_str("\" fill=\"");
        out.push_str(palette.surface);
        out.push_str("\"/>");
    } else {
        out.push_str("<path d=\"");
        out.push_str(MIN_ONE_BAR);
        out.push_str("\"/>");
    }
    out.push_str("</g>");
}

/// A relation with both of its models on the canvas.
struct Edge<'a> {
    relation: &'a Relation,
    /// Whether it comes back into the card it left: its target then sits on the right of its node.
    loops: bool,
}

/// Where a relation leaves its model and where it comes into the other, or back into its own.
fn edge_ends(
    relation: &Relation,
    nodes: &[PlacedNode<'_>],
    by_name: &HashMap<&str, usize>,
) -> Option<(bool, Point, Point)> {
    let from = &nodes[*by_name.get(relation.from.model.as_str())?];
    let to = &nodes[*by_name.get(relation.to.model.as_str())?];
    // An implicit many-to-many has no column at either end to meet, so both of its ends hang off
    // the card header rather than off a field row — as does any relation naming a field the card
    // does not list.
    let use_header = relation.origin == RelationOrigin::ImplicitManyToMany
        || !has_field(from, &relation.from.field)
        || !has_field(to, &relation.to.field);
    let loops = relation.from.model == relation.to.model;
    let source = Point::new(
        from.rect.x + from.rect.width,
        anchor_y(from, (!use_header).then_some(relation.from.field.as_str())),
    );
    let target = Point::new(
        if loops { to.rect.x + to.rect.width } else { to.rect.x },
        anchor_y(to, (!use_header).then_some(relation.to.field.as_str())),
    );
    Some((loops, source, target))
}

fn render_edge(out: &mut String, edge: &Edge<'_>, laid: &LaidWire, palette: &Palette) -> bool {
    let (Some(&source), Some(&target)) = (laid.points.first(), laid.points.last()) else {
        return false;
    };
    out.push_str("<g class=\"relation-edge\"><path d=\"");
    write_wire_path(out, laid);
    out.push_str("\" fill=\"none\" stroke=\"");
    out.push_str(palette.edge);
    out.push_str("\" stroke-width=\"");
    raw(out, EDGE_WIDTH);
    out.push('"');
    // Dashed is "no foreign key backs this", not "many to many" — see `RelationOrigin`.
    if edge.relation.origin != RelationOrigin::Inferred {
        out.push_str(" stroke-dasharray=\"");
        out.push_str(EDGE_DASH);
        out.push('"');
    }
    out.push_str("/>");
    render_cardinality(out, edge.relation.from.cardinality, source, true, palette);
    render_cardinality(out, edge.relation.to.cardinality, target, edge.loops, palette);
    out.push_str("</g>");
    true
}

/// A wire's own path where it has one (a curve), the polyline through its points where not.
fn write_wire_path(out: &mut String, laid: &LaidWire) {
    match &laid.path {
        Some(path) => out.push_str(path),
        None => write_polyline_path(out, &laid.points),
    }
}

fn render_enum_link(out: &mut String, laid: &LaidWire, palette: &Palette) {
    out.push_str("<g class=\"enum-edge\"><path d=\"");
    write_wire_path(out, laid);
    out.push_str("\" fill=\"none\" stroke=\"");
    out.push_str(palette.enumeration);
    out.push_str("\" stroke-width=\"");
    raw(out, ENUM_LINK_WIDTH);
    out.push_str("\" stroke-dasharray=\"");
    out.push_str(ENUM_LINK_DASH);
    out.push_str("\" opacity=\"");
    raw(out, ENUM_LINK_OPACITY);
    out.push_str("\"/></g>");
}

fn rect_attributes(out: &mut String, rect: &Rect) {
    out.push_str("<rect x=\"");
    n(out, rect.x);
    out.push_str("\" y=\"");
    n(out, rect.y);
    out.push_str("\" width=\"");
    n(out, rect.width);
    out.push_str("\" height=\"");
    n(out, rect.height);
    out.push('"');
}

// The relation leads, in the plain colour; what it does to a row follows in the quiet one.
fn render_caption(out: &mut String, caption: &[String], rect: &Rect, palette: &Palette) {
    let center = rect.x + rect.width / 2.0;
    out.push_str("<g class=\"relation-label\">");
    rect_attributes(out, rect);
    out.push_str(" rx=\"");
    raw(out, CAPTION_RADIUS);
    out.push_str("\" fill=\"");
    out.push_str(palette.surface);
    out.push_str("\" stroke=\"");
    out.push_str(palette.line_strong);
    out.push_str("\" stroke-width=\"");
    raw(out, CAPTION_BORDER);
    out.push_str("\"/>");
    for (index, line) in caption.iter().enumerate() {
        let baseline = rect.y
            + EDGE_LABEL_PADDING / 2.0
            + (index as f64 + 1.0 / 2.0) * EDGE_LABEL_LINE_HEIGHT
            + EDGE_LABEL_FONT_SIZE * BASELINE;
        out.push_str("<text x=\"");
        n(out, center);
        out.push_str("\" y=\"");
        n(out, baseline);
        out.push_str("\" font-family=\"");
        out.push_str(FONT_MONO);
        out.push_str("\" font-size=\"");
        raw(out, EDGE_LABEL_FONT_SIZE);
        out.push_str("\" text-anchor=\"middle\" fill=\"");
        out.push_str(if index == 0 { palette.muted } else { palette.faint });
        out.push_str("\">");
        write_escaped(out, line);
        out.push_str("</text>");
    }
    out.push_str("</g>");
}

/// Draws the ER diagram: one card per model with its scalar fields, one per enum, and a wire per
/// relation in crow's-foot notation with its caption on it. The result is a standalone SVG
/// document with the canvas behind it. A drawing with no positions is laid out automatically.
#[must_use]
pub fn render_svg(input: &DiagramInput) -> String {
    let prefixes = note_prefixes(input.note_prefixes.as_deref());
    let laid_out: Positions;
    let positions = if let Some(positions) = &input.positions {
        positions
    } else {
        laid_out = layout_blocks(&input.models, &input.relations, &input.enums, &prefixes);
        &laid_out
    };
    let palette = palette(input.theme);
    let nodes = place_nodes(&input.models, positions, &prefixes);
    let enums = place_enums(&input.enums, positions);
    let by_name: HashMap<&str, usize> =
        nodes.iter().enumerate().map(|(index, node)| (node.model.name.as_str(), index)).collect();
    let cards: Vec<Rect> =
        nodes.iter().map(|node| node.rect).chain(enums.iter().map(|card| card.rect)).collect();
    let mut edges: Vec<Edge<'_>> = Vec::with_capacity(input.relations.len());
    let mut wires: Vec<WireEnds> = Vec::with_capacity(input.relations.len());
    for relation in &input.relations {
        if let Some((loops, source, target)) = edge_ends(relation, &nodes, &by_name) {
            edges.push(Edge { relation, loops });
            wires.push(WireEnds { source, target, loops, caption: edge_caption(relation) });
        }
    }
    // The enum links are laid out with the relations: a dotted wire on top of a solid one reads as
    // neither, and a caption has to stay off both. Each runs from an enum-typed field to the first
    // card of that name.
    let mut enum_cards: HashMap<&str, &Rect> = HashMap::with_capacity(enums.len());
    for card in &enums {
        enum_cards.entry(card.value.name.as_str()).or_insert(&card.rect);
    }
    if !enum_cards.is_empty() {
        for node in &nodes {
            for row in &node.fields {
                let Some(card) = enum_cards.get(row.field.type_name.as_str()) else { continue };
                if row.field.kind == "enum" {
                    wires.push(WireEnds {
                        source: Point::new(
                            node.rect.x + node.rect.width,
                            anchor_y(node, Some(&row.field.name)),
                        ),
                        target: Point::new(card.x, card.y + NODE_HEADER_HEIGHT / 2.0),
                        loops: false,
                        caption: Vec::new(),
                    });
                }
            }
        }
    }
    let wired = layout_wires_as(&wires, &cards, input.wire_style);
    // The captions are laid out before the drawing is sized, so none of them falls outside it. The
    // end symbols reach back along the edge, so a corner of a wire takes a stub's room around it.
    let origin = [spanning(Point::default(), Point::default())];
    let content = around(
        (if cards.is_empty() { &origin[..] } else { &cards[..] })
            .iter()
            .copied()
            .chain(wired.iter().flat_map(|laid| {
                laid.points.iter().map(|point| grow(spanning(*point, *point), EDGE_OFFSET))
            }))
            .chain(wired.iter().filter_map(|laid| laid.caption)),
        PADDING,
    );
    // The canvas starts and ends on the grid, as every block on it does.
    let left = (content.x / GRID).floor() * GRID;
    let top = (content.y / GRID).floor() * GRID;
    let bounds = Rect {
        x: left,
        y: top,
        width: ((content.x + content.width) / GRID).ceil() * GRID - left,
        height: ((content.y + content.height) / GRID).ceil() * GRID - top,
    };
    let rows: usize =
        nodes.iter().map(|node| node.fields.len() + node.constraints.len() + 2).sum::<usize>()
            + enums.iter().map(|card| card.value.values.len() + 2).sum::<usize>();
    let mut out = String::with_capacity(1024 + rows * 420 + wired.len() * 640);
    out.push_str("<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"");
    n(&mut out, bounds.width);
    out.push_str("\" height=\"");
    n(&mut out, bounds.height);
    out.push_str("\" viewBox=\"");
    n(&mut out, bounds.x);
    out.push(' ');
    n(&mut out, bounds.y);
    out.push(' ');
    n(&mut out, bounds.width);
    out.push(' ');
    n(&mut out, bounds.height);
    out.push_str("\">\n<defs>\n<pattern id=\"dots\" x=\"");
    raw(&mut out, -DOT_RADIUS);
    out.push_str("\" y=\"");
    raw(&mut out, -DOT_RADIUS);
    out.push_str("\" width=\"");
    raw(&mut out, GRID);
    out.push_str("\" height=\"");
    raw(&mut out, GRID);
    out.push_str("\" patternUnits=\"userSpaceOnUse\"><circle cx=\"");
    raw(&mut out, DOT_RADIUS);
    out.push_str("\" cy=\"");
    raw(&mut out, DOT_RADIUS);
    out.push_str("\" r=\"");
    raw(&mut out, DOT_RADIUS);
    out.push_str("\" fill=\"");
    out.push_str(palette.dots);
    out.push_str("\"/></pattern>\n<filter id=\"node-shadow\" x=\"-5%\" y=\"-5%\" width=\"110%\" height=\"115%\"><feDropShadow dx=\"0\" dy=\"");
    raw(&mut out, SHADOW_DY);
    out.push_str("\" stdDeviation=\"");
    raw(&mut out, SHADOW_BLUR);
    out.push_str("\" flood-color=\"#000000\" flood-opacity=\"");
    raw(&mut out, SHADOW_OPACITY);
    out.push_str("\"/></filter>\n</defs>\n");
    rect_attributes(&mut out, &bounds);
    out.push_str(" fill=\"");
    out.push_str(palette.canvas);
    out.push_str("\"/>\n");
    rect_attributes(&mut out, &bounds);
    out.push_str(" fill=\"url(#dots)\"/>\n");
    for laid in &wired[edges.len()..] {
        render_enum_link(&mut out, laid, palette);
        out.push('\n');
    }
    for (edge, laid) in edges.iter().zip(&wired) {
        if render_edge(&mut out, edge, laid, palette) {
            out.push('\n');
        }
    }
    for (index, node) in nodes.iter().enumerate() {
        render_node(&mut out, node, index, palette);
        out.push('\n');
    }
    for (index, card) in enums.iter().enumerate() {
        render_enum(&mut out, card, index, palette);
        out.push('\n');
    }
    // The captions go on top of the models: a label is worth more than the pixels it covers.
    for (wire, laid) in wires.iter().zip(&wired) {
        if let Some(rect) = &laid.caption {
            render_caption(&mut out, &wire.caption, rect, palette);
            out.push('\n');
        }
    }
    out.push_str("</svg>");
    out
}
