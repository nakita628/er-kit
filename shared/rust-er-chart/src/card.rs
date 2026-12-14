//! A block of the drawing: the card of a model, with a row per field and its block attributes under
//! them, and the card of an enum, with a row per member.
use std::collections::HashSet;

use crate::constants::{
    Palette, ENUM_WIDTH, MONO_ADVANCE, NODE_CONSTRAINT_HEIGHT, NODE_HEADER_HEIGHT, NODE_PADDING,
    NODE_ROW_HEIGHT, NODE_WIDTH,
};
use crate::layout::{
    diagram_constraints, diagram_fields, enum_height, field_detail, row_height, unique_columns,
};
use crate::num::{write_number as raw, write_rounded as n};
use crate::text::{
    mono_width, sans_width, text_units, truncate_label, write_escaped, BASELINE, FONT_MONO,
    FONT_SANS, MONO_BOLD_ADVANCE, SANS_ADVANCE,
};
use crate::types::{Enum, Field, Index, IndexType, Model, Point, Positions, Rect};

// The type of a card: the name in its header; a field's or member's name; its type, which the
// table name, a stored enum value and the `enum` pill share; the faint line under a field; and
// the columns of a block attribute.
const HEADER_FONT_SIZE: f64 = 13.0;
const NAME_FONT_SIZE: f64 = 12.0;
const TYPE_FONT_SIZE: f64 = 11.0;
const DETAIL_FONT_SIZE: f64 = 10.5;
const CONSTRAINT_FONT_SIZE: f64 = 10.5;
// How far below the top of a field row its faint second line is centred.
const DETAIL_CENTER: f64 = 26.0;
// The share of a row a field's type may take before it is cut, and a member's stored value: what
// each leaves is the name's.
const TYPE_SHARE: f64 = 0.6;
const STORED_SHARE: f64 = 0.5;

const NODE_RADIUS: f64 = 8.0;
const HEADER_PADDING_X: f64 = 10.0;
// The room between the name in a header, the table name after it and the pill at its end.
const HEADER_GAP: f64 = 8.0;
// The table name after a model's name is quieter than the name, as the pill behind `enum` is.
const TABLE_NAME_OPACITY: f64 = 0.6;
const PILL_HEIGHT: f64 = 16.0;
const PILL_TINT: f64 = 0.15;
const ROW_GAP: f64 = 6.0;
const ICON_SIZE: f64 = 11.0;
// The field icons are drawn on a grid of this many units, with a stroke of that grid's own, and
// scaled down to ICON_SIZE.
const ICON_GRID: f64 = 24.0;
const ICON_STROKE: f64 = 2.0;
const BADGE_HEIGHT: f64 = 12.0;
const BADGE_FONT_SIZE: f64 = 8.5;
const BADGE_PADDING_X: f64 = 4.0;
const BADGE_RADIUS: f64 = 3.0;
const BADGE_TINT: f64 = 0.14;
// The line between a card's fields and its block attributes.
const DIVIDER_WIDTH: f64 = 1.0;

// The two field icons of the model node, on a 24-unit grid.
const KEY_ICON: &str = r#"<circle cx="7.5" cy="15.5" r="4.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>"#;
const LINK_ICON: &str = r#"<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>"#;

/// A row of a model's card: the field, and the faint line under it, measured once.
#[derive(Debug)]
pub struct PlacedField<'a> {
    pub field: &'a Field,
    pub detail: String,
}

impl PlacedField<'_> {
    fn height(&self) -> f64 {
        row_height(&self.detail)
    }
}

/// The card of a model where it sits: the rows it shows, and the block attributes under them.
#[derive(Debug)]
pub struct PlacedNode<'a> {
    pub rect: Rect,
    pub model: &'a Model,
    pub fields: Vec<PlacedField<'a>>,
    pub constraints: Vec<&'a Index>,
}

/// The card of an enum where it sits.
#[derive(Debug)]
pub struct PlacedEnum<'a> {
    pub rect: Rect,
    pub value: &'a Enum,
}

/// A field's type as a card shows it: `[]` for a list, `?` when nullable.
#[must_use]
pub fn field_type_label(field: &Field) -> String {
    let mut label = String::with_capacity(field.type_name.len() + 2);
    label.push_str(&field.type_name);
    if field.is_list {
        label.push_str("[]");
    } else if !field.is_required {
        label.push('?');
    }
    label
}

fn position_of(positions: &Positions, name: &str) -> Point {
    positions.get(name).copied().unwrap_or_default()
}

/// Each model's card at its laid-out position, with its size.
#[must_use]
pub fn place_nodes<'a>(
    models: &'a [Model],
    positions: &Positions,
    note_prefixes: &[&str],
) -> Vec<PlacedNode<'a>> {
    models
        .iter()
        .map(|model| {
            let position = position_of(positions, &model.name);
            let fields: Vec<PlacedField<'_>> = diagram_fields(model)
                .map(|field| PlacedField { field, detail: field_detail(field, note_prefixes) })
                .collect();
            let constraints = diagram_constraints(model);
            let height = NODE_HEADER_HEIGHT
                + NODE_PADDING
                + fields.iter().map(PlacedField::height).sum::<f64>()
                + NODE_PADDING
                + if constraints.is_empty() {
                    0.0
                } else {
                    constraints.len() as f64 * NODE_CONSTRAINT_HEIGHT + NODE_PADDING
                };
            PlacedNode {
                rect: Rect { x: position.x, y: position.y, width: NODE_WIDTH, height },
                model,
                fields,
                constraints,
            }
        })
        .collect()
}

/// Each enum's card at its laid-out position, with its size.
#[must_use]
pub fn place_enums<'a>(values: &'a [Enum], positions: &Positions) -> Vec<PlacedEnum<'a>> {
    values
        .iter()
        .map(|value| {
            let position = position_of(positions, &value.name);
            PlacedEnum {
                rect: Rect {
                    x: position.x,
                    y: position.y,
                    width: ENUM_WIDTH,
                    height: enum_height(value),
                },
                value,
            }
        })
        .collect()
}

/// Where the field rows of a card start.
fn fields_top(card: &Rect) -> f64 {
    card.y + NODE_HEADER_HEIGHT + NODE_PADDING
}

/// The vertical centre of a field name, or of the header when the field is not shown.
#[must_use]
pub fn anchor_y(node: &PlacedNode<'_>, field: Option<&str>) -> f64 {
    let index = field.and_then(|name| node.fields.iter().position(|row| row.field.name == name));
    let Some(index) = index else {
        return node.rect.y + NODE_HEADER_HEIGHT / 2.0;
    };
    let above = node.fields[..index].iter().fold(0.0, |sum, row| sum + row.height());
    fields_top(&node.rect) + above + NODE_ROW_HEIGHT / 2.0
}

/// Whether a card lists the field.
#[must_use]
pub fn has_field(node: &PlacedNode<'_>, field: &str) -> bool {
    node.fields.iter().any(|row| row.field.name == field)
}

fn text_open(out: &mut String, x: f64, y: f64, font: &str, size: f64) {
    out.push_str("<text x=\"");
    n(out, x);
    out.push_str("\" y=\"");
    n(out, y);
    out.push_str("\" font-family=\"");
    out.push_str(font);
    out.push_str("\" font-size=\"");
    raw(out, size);
    out.push('"');
}

fn attr(out: &mut String, name: &str, value: &str) {
    out.push(' ');
    out.push_str(name);
    out.push_str("=\"");
    out.push_str(value);
    out.push('"');
}

fn text_close(out: &mut String, text: &str) {
    out.push('>');
    write_escaped(out, text);
    out.push_str("</text>");
}

fn rect_open(out: &mut String, rect: &Rect) {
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

fn render_icon(out: &mut String, icon: &str, color: &str, x: f64, y: f64, size: f64) {
    out.push_str("<g transform=\"translate(");
    n(out, x);
    out.push(' ');
    n(out, y);
    out.push_str(") scale(");
    n(out, size / ICON_GRID);
    out.push_str(")\" fill=\"none\" stroke=\"");
    out.push_str(color);
    out.push_str("\" stroke-width=\"");
    raw(out, ICON_STROKE);
    out.push_str("\" stroke-linecap=\"round\" stroke-linejoin=\"round\">");
    out.push_str(icon);
    out.push_str("</g>");
}

fn badge_width(label: &str) -> f64 {
    sans_width(label, BADGE_FONT_SIZE) + BADGE_PADDING_X * 2.0
}

/// A small rounded chip with a word in it, tinted with the colour of what it marks.
fn render_badge(out: &mut String, label: &str, x: f64, center_y: f64, color: &str) -> f64 {
    let width = badge_width(label);
    out.push_str("<rect x=\"");
    n(out, x);
    out.push_str("\" y=\"");
    n(out, center_y - BADGE_HEIGHT / 2.0);
    out.push_str("\" width=\"");
    n(out, width);
    out.push_str("\" height=\"");
    raw(out, BADGE_HEIGHT);
    out.push_str("\" rx=\"");
    raw(out, BADGE_RADIUS);
    out.push_str("\" fill=\"");
    out.push_str(color);
    out.push_str("\" fill-opacity=\"");
    raw(out, BADGE_TINT);
    out.push_str("\"/>");
    text_open(
        out,
        x + width / 2.0,
        center_y + BADGE_FONT_SIZE * BASELINE,
        FONT_SANS,
        BADGE_FONT_SIZE,
    );
    attr(out, "font-weight", "600");
    attr(out, "text-anchor", "middle");
    attr(out, "fill", color);
    text_close(out, label);
    width
}

struct Keys<'a> {
    primary_key: HashSet<&'a str>,
    unique: HashSet<&'a str>,
}

fn render_row(
    out: &mut String,
    node: &PlacedNode<'_>,
    row: &PlacedField<'_>,
    top: f64,
    keys: &Keys<'_>,
    palette: &Palette,
) {
    let field = row.field;
    let left = node.rect.x + HEADER_PADDING_X;
    let right = node.rect.x + node.rect.width - HEADER_PADDING_X;
    let center_y = top + NODE_ROW_HEIGHT / 2.0;
    let is_key = field.is_id || keys.primary_key.contains(field.name.as_str());
    // The type is drawn from the right edge inwards, so without a bound of its own a long one runs
    // out of the card and off the drawing. Six tenths of the row leaves the name something to sit in.
    let label = field_type_label(field);
    let type_label =
        truncate_label(&label, (right - left) * TYPE_SHARE, TYPE_FONT_SIZE * MONO_ADVANCE);
    let type_width = mono_width(&type_label, TYPE_FONT_SIZE);
    // The `UK` a field carries: covered by a unique constraint, and not already wearing the key.
    let badge = (keys.unique.contains(field.name.as_str()) && !is_key).then_some("UK");
    let badge_room = badge.map_or(0.0, |badge| badge_width(badge) + ROW_GAP);
    let name_left = left + ICON_SIZE + ROW_GAP;
    let name = truncate_label(
        &field.name,
        right - name_left - ROW_GAP - type_width - badge_room,
        NAME_FONT_SIZE * MONO_ADVANCE,
    );
    if is_key {
        render_icon(out, KEY_ICON, palette.key, left, center_y - ICON_SIZE / 2.0, ICON_SIZE);
    } else if field.is_foreign_key {
        render_icon(out, LINK_ICON, palette.accent, left, center_y - ICON_SIZE / 2.0, ICON_SIZE);
    }
    if let Some(badge) = badge {
        render_badge(
            out,
            badge,
            right - type_width - ROW_GAP - badge_width(badge),
            center_y,
            palette.unique,
        );
    }
    text_open(out, name_left, center_y + NAME_FONT_SIZE * BASELINE, FONT_MONO, NAME_FONT_SIZE);
    attr(out, "fill", palette.ink);
    text_close(out, &name);
    text_open(out, right, center_y + TYPE_FONT_SIZE * BASELINE, FONT_MONO, TYPE_FONT_SIZE);
    attr(out, "text-anchor", "end");
    attr(out, "fill", if field.kind == "enum" { palette.enumeration } else { palette.muted });
    text_close(out, &type_label);
    if !row.detail.is_empty() {
        text_open(
            out,
            name_left,
            top + DETAIL_CENTER + DETAIL_FONT_SIZE * BASELINE,
            FONT_SANS,
            DETAIL_FONT_SIZE,
        );
        attr(out, "fill", palette.faint);
        text_close(
            out,
            &truncate_label(&row.detail, right - name_left, DETAIL_FONT_SIZE * SANS_ADVANCE),
        );
    }
}

/// One block attribute of a model: what it is, and the columns it covers.
fn render_constraint(
    out: &mut String,
    node: &PlacedNode<'_>,
    constraint: &Index,
    top: f64,
    palette: &Palette,
) {
    // What a block attribute is called in the drawing, and the colour it is tinted with.
    let (label, color) = match constraint.kind {
        IndexType::Id => ("KEY", palette.key),
        IndexType::Unique => ("UNIQUE", palette.unique),
        IndexType::Normal => ("INDEX", palette.muted),
        IndexType::Fulltext => ("FULLTEXT", palette.muted),
    };
    let left = node.rect.x + HEADER_PADDING_X;
    let right = node.rect.x + node.rect.width - HEADER_PADDING_X;
    let center_y = top + NODE_CONSTRAINT_HEIGHT / 2.0;
    let width = render_badge(out, label, left, center_y, color);
    let columns_left = left + width + ROW_GAP;
    let joined = constraint.fields.join(", ");
    let columns =
        truncate_label(&joined, right - columns_left, CONSTRAINT_FONT_SIZE * MONO_ADVANCE);
    text_open(
        out,
        columns_left,
        center_y + CONSTRAINT_FONT_SIZE * BASELINE,
        FONT_MONO,
        CONSTRAINT_FONT_SIZE,
    );
    attr(out, "fill", palette.muted);
    text_close(out, &columns);
}

/// The card behind a block: the rounded surface, its dark header band and the header text.
fn render_card(
    out: &mut String,
    card: &Rect,
    id: (&str, usize),
    name: &str,
    db_name: Option<&str>,
    pill: Option<&str>,
    palette: &Palette,
) {
    // A pill's ends are round, so it is padded by a radius at either end: its height in all.
    let pill_width = pill.map_or(0.0, |pill| sans_width(pill, TYPE_FONT_SIZE) + PILL_HEIGHT);
    let pill_x = card.x + card.width - HEADER_PADDING_X - pill_width;
    let name_left = card.x + HEADER_PADDING_X;
    // Cut to the room before the pill, so a long name stays inside the header.
    let name =
        truncate_label(name, pill_x - HEADER_GAP - name_left, HEADER_FONT_SIZE * MONO_BOLD_ADVANCE);
    let name_width = text_units(&name) as f64 * HEADER_FONT_SIZE * MONO_BOLD_ADVANCE;
    let db_name_left = name_left + name_width + HEADER_GAP;
    // A table named nothing has no name to show, however little room is left for one.
    let db_name = db_name.filter(|db_name| !db_name.is_empty()).map(|db_name| {
        truncate_label(db_name, pill_x - HEADER_GAP - db_name_left, TYPE_FONT_SIZE * MONO_ADVANCE)
    });
    let header_center = card.y + NODE_HEADER_HEIGHT / 2.0;
    let write_id = |out: &mut String| {
        out.push_str(id.0);
        raw(out, id.1 as f64);
    };
    out.push_str("<clipPath id=\"");
    write_id(out);
    out.push_str("\">");
    rect_open(out, card);
    out.push_str(" rx=\"");
    raw(out, NODE_RADIUS);
    out.push_str("\"/></clipPath>");
    rect_open(out, card);
    out.push_str(" rx=\"");
    raw(out, NODE_RADIUS);
    out.push('"');
    attr(out, "fill", palette.surface);
    attr(out, "stroke", palette.line_strong);
    out.push_str(" filter=\"url(#node-shadow)\"/>");
    out.push_str("<rect x=\"");
    n(out, card.x);
    out.push_str("\" y=\"");
    n(out, card.y);
    out.push_str("\" width=\"");
    n(out, card.width);
    out.push_str("\" height=\"");
    raw(out, NODE_HEADER_HEIGHT);
    out.push('"');
    attr(out, "fill", palette.node);
    out.push_str(" clip-path=\"url(#");
    write_id(out);
    out.push_str(")\"/>");
    // One text run, so the table name follows the model name at its real width whatever font is used.
    text_open(
        out,
        name_left,
        header_center + HEADER_FONT_SIZE * BASELINE,
        FONT_MONO,
        HEADER_FONT_SIZE,
    );
    attr(out, "font-weight", "700");
    attr(out, "fill", palette.node_text);
    out.push('>');
    write_escaped(out, &name);
    if let Some(db_name) = db_name.filter(|db_name| !db_name.is_empty()) {
        out.push_str("<tspan dx=\"");
        raw(out, HEADER_GAP);
        out.push_str("\" font-size=\"");
        raw(out, TYPE_FONT_SIZE);
        out.push_str("\" font-weight=\"400\" opacity=\"");
        raw(out, TABLE_NAME_OPACITY);
        out.push_str("\">");
        write_escaped(out, &db_name);
        out.push_str("</tspan>");
    }
    out.push_str("</text>");
    if let Some(pill) = pill {
        out.push_str("<rect x=\"");
        n(out, pill_x);
        out.push_str("\" y=\"");
        n(out, header_center - PILL_HEIGHT / 2.0);
        out.push_str("\" width=\"");
        n(out, pill_width);
        out.push_str("\" height=\"");
        raw(out, PILL_HEIGHT);
        out.push_str("\" rx=\"");
        raw(out, PILL_HEIGHT / 2.0);
        out.push('"');
        attr(out, "fill", palette.surface);
        out.push_str(" opacity=\"");
        raw(out, PILL_TINT);
        out.push_str("\"/>");
        text_open(
            out,
            pill_x + pill_width / 2.0,
            header_center + TYPE_FONT_SIZE * BASELINE,
            FONT_SANS,
            TYPE_FONT_SIZE,
        );
        attr(out, "text-anchor", "middle");
        attr(out, "fill", palette.node_text);
        text_close(out, pill);
    }
}

/// Writes the SVG of a model's card: header, field rows with keys and notes, and constraints.
pub fn render_node(out: &mut String, node: &PlacedNode<'_>, index: usize, palette: &Palette) {
    let model = node.model;
    // What every row of the card reads: the key columns, gathered once rather than per row.
    let keys = Keys {
        primary_key: model.primary_key.iter().map(String::as_str).collect(),
        unique: unique_columns(model),
    };
    out.push_str("<g class=\"model-node\">");
    // A table in a schema of its own is named with it: `auth.users`.
    let qualified = model
        .schema
        .as_deref()
        .map(|schema| format!("{schema}.{}", model.db_name.as_deref().unwrap_or(&model.name)));
    render_card(
        out,
        &node.rect,
        ("node-clip-", index),
        &model.name,
        qualified.as_deref().or(model.db_name.as_deref()),
        None,
        palette,
    );
    let mut top = fields_top(&node.rect);
    for row in &node.fields {
        render_row(out, node, row, top, &keys, palette);
        top += row.height();
    }
    if !node.constraints.is_empty() {
        out.push_str("<path d=\"M");
        n(out, node.rect.x);
        out.push(' ');
        n(out, top + NODE_PADDING);
        out.push('H');
        n(out, node.rect.x + node.rect.width);
        out.push('"');
        attr(out, "stroke", palette.line_strong);
        out.push_str(" stroke-width=\"");
        raw(out, DIVIDER_WIDTH);
        out.push_str("\"/>");
        for (position, constraint) in node.constraints.iter().enumerate() {
            render_constraint(
                out,
                node,
                constraint,
                top + NODE_PADDING + position as f64 * NODE_CONSTRAINT_HEIGHT,
                palette,
            );
        }
    }
    out.push_str("</g>");
}

/// Writes an enum card: its members, with the value the database stores when that differs.
pub fn render_enum(out: &mut String, card: &PlacedEnum<'_>, index: usize, palette: &Palette) {
    let value = card.value;
    let left = card.rect.x + HEADER_PADDING_X;
    let right = card.rect.x + card.rect.width - HEADER_PADDING_X;
    let top = fields_top(&card.rect);
    out.push_str("<g class=\"enum-node\">");
    render_card(
        out,
        &card.rect,
        ("enum-clip-", index),
        &value.name,
        value.db_name.as_deref(),
        Some("enum"),
        palette,
    );
    for (position, member) in value.values.iter().enumerate() {
        let center_y = top + position as f64 * NODE_ROW_HEIGHT + NODE_ROW_HEIGHT / 2.0;
        // Both are cut, and the member name takes only what the stored name leaves: each is drawn
        // from its own edge, so an uncut one runs over the other and out of the card.
        let stored = member
            .db_name
            .as_deref()
            .filter(|db_name| !db_name.is_empty())
            .map(|db_name| {
                truncate_label(
                    db_name,
                    (right - left) * STORED_SHARE,
                    TYPE_FONT_SIZE * MONO_ADVANCE,
                )
            })
            .filter(|db_name| !db_name.is_empty());
        let name_room = right
            - left
            - stored.as_ref().map_or(0.0, |stored| mono_width(stored, TYPE_FONT_SIZE) + ROW_GAP);
        text_open(out, left, center_y + NAME_FONT_SIZE * BASELINE, FONT_MONO, NAME_FONT_SIZE);
        attr(out, "fill", palette.enumeration);
        text_close(out, &truncate_label(&member.name, name_room, NAME_FONT_SIZE * MONO_ADVANCE));
        if let Some(stored) = stored {
            text_open(out, right, center_y + TYPE_FONT_SIZE * BASELINE, FONT_MONO, TYPE_FONT_SIZE);
            attr(out, "text-anchor", "end");
            attr(out, "fill", palette.faint);
            text_close(out, &stored);
        }
    }
    out.push_str("</g>");
}
