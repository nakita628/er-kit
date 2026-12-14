//! The Node.js face of er-diagram. Every function takes and returns plain JavaScript values — the
//! shapes the TypeScript tools already pass around — read straight off the engine's objects, with
//! no JSON text in between.
// The signatures are the ones napi's macro reads: `&Env`, and owned strings off the engine.
#![allow(clippy::trivially_copy_pass_by_ref, clippy::needless_pass_by_value)]
use er_diagram::{
    DiagramInput, Enum, Field, Model, Point, Positions, Rect, Relation, Schema, WireEnds, WireStyle,
};
use napi::bindgen_prelude::{Buffer, Env, Error, Result, Unknown};
use napi_derive::napi;

/// Where each block goes when nobody has placed it: `{ [name]: { x, y } }`.
#[napi(ts_args_type = "schema: DiagramSchema", ts_return_type = "LayoutPositions")]
pub fn auto_layout<'env>(env: &'env Env, schema: Unknown<'env>) -> Result<Unknown<'env>> {
    let schema: Schema = env.from_js_value(schema)?;
    env.to_js_value(&er_diagram::auto_layout(&schema))
}

/// The ER diagram as a standalone SVG document; laid out automatically without `positions`.
#[napi(ts_args_type = "input: DiagramInput")]
pub fn render_svg(env: &Env, input: Unknown<'_>) -> Result<String> {
    let input: DiagramInput = env.from_js_value(input)?;
    Ok(er_diagram::render_svg(&input))
}

/// The ER diagram as a PNG, at twice its size unless another scale is given.
#[napi(ts_args_type = "input: DiagramInput, scale?: number")]
pub fn render_png(env: &Env, input: Unknown<'_>, scale: Option<f64>) -> Result<Buffer> {
    let input: DiagramInput = env.from_js_value(input)?;
    er_diagram::render_png(&input, scale.unwrap_or(2.0))
        .map(Buffer::from)
        .map_err(|error| Error::from_reason(error.to_string()))
}

/// Rasterises an SVG document, at twice its size unless another scale is given.
#[napi]
pub fn svg_to_png(svg: String, scale: Option<f64>) -> Result<Buffer> {
    er_diagram::svg_to_png(&svg, scale.unwrap_or(2.0))
        .map(Buffer::from)
        .map_err(|error| Error::from_reason(error.to_string()))
}

/// A drawing with the font stacks a rasteriser without per-glyph fallback needs.
#[napi]
#[must_use]
pub fn with_raster_fonts(svg: String) -> String {
    er_diagram::with_raster_fonts(&svg).into_owned()
}

/// Every wire laid out and captioned: along the grid and round the cards, or as curves.
#[napi(
    ts_args_type = "wires: readonly WireEnds[], cards: readonly Box[], style?: WireStyle",
    ts_return_type = "LaidWire[]"
)]
pub fn layout_wires<'env>(
    env: &'env Env,
    wires: Unknown<'env>,
    cards: Unknown<'env>,
    style: Option<String>,
) -> Result<Unknown<'env>> {
    let wires: Vec<WireEnds> = env.from_js_value(wires)?;
    let cards: Vec<Rect> = env.from_js_value(cards)?;
    let style = WireStyle::named(style.as_deref()).map_err(Error::from_reason)?;
    env.to_js_value(&er_diagram::layout_wires_as(&wires, &cards, style))
}

/// The SVG path through the points, with a rounded corner wherever it turns.
#[napi(ts_args_type = "points: readonly Point[]")]
pub fn polyline_path(env: &Env, points: Unknown<'_>) -> Result<String> {
    let points: Vec<Point> = env.from_js_value(points)?;
    Ok(er_diagram::polyline_path(&points))
}

/// What an edge says about itself, a line at a time.
#[napi(ts_args_type = "relation: SchemaRelation")]
pub fn edge_caption(env: &Env, relation: Unknown<'_>) -> Result<Vec<String>> {
    let relation: Relation = env.from_js_value(relation)?;
    Ok(er_diagram::edge_caption(&relation))
}

/// A label's width in units of the Latin advance; CJK counts as two.
#[napi]
#[must_use]
pub fn text_units(text: String) -> u32 {
    er_diagram::text_units(&text) as u32
}

/// A label cut to the width it may take, ending in an ellipsis.
#[napi]
#[must_use]
pub fn truncate_label(text: String, max_width: f64, advance: f64) -> String {
    er_diagram::truncate_label(&text, max_width, advance).into_owned()
}

/// The measures the cards are drawn with, under the names the constants have.
#[napi(ts_return_type = "Measures")]
pub fn measures(env: &Env) -> Result<Unknown<'_>> {
    env.to_js_value(&er_diagram::MEASURES)
}

/// A field's type as a card shows it: `[]` for a list, `?` when nullable.
#[napi(ts_args_type = "field: SchemaField")]
pub fn field_type_label(env: &Env, field: Unknown<'_>) -> Result<String> {
    let field: Field = env.from_js_value(field)?;
    Ok(er_diagram::field_type_label(&field))
}

/// The faint second line of a field row: its notes, then the first line of its documentation.
#[napi(ts_args_type = "field: SchemaField, notePrefixes?: readonly string[]")]
pub fn field_detail(
    env: &Env,
    field: Unknown<'_>,
    note_prefixes: Option<Vec<String>>,
) -> Result<String> {
    let field: Field = env.from_js_value(field)?;
    Ok(er_diagram::field_detail(&field, &er_diagram::note_prefixes(note_prefixes.as_deref())))
}

/// The fields a model's card shows: everything but the relation fields.
#[napi(ts_args_type = "model: SchemaModel", ts_return_type = "SchemaField[]")]
pub fn diagram_fields<'env>(env: &'env Env, model: Unknown<'env>) -> Result<Unknown<'env>> {
    let model: Model = env.from_js_value(model)?;
    env.to_js_value(&er_diagram::diagram_fields(&model).collect::<Vec<_>>())
}

/// The block attributes a card lists under its fields: the key, what is unique, then the indexes.
#[napi(ts_args_type = "model: SchemaModel", ts_return_type = "DiagramIndex[]")]
pub fn diagram_constraints<'env>(env: &'env Env, model: Unknown<'env>) -> Result<Unknown<'env>> {
    let model: Model = env.from_js_value(model)?;
    env.to_js_value(&er_diagram::diagram_constraints(&model))
}

/// Every column a unique constraint covers, by name.
#[napi(ts_args_type = "model: SchemaModel")]
pub fn unique_columns(env: &Env, model: Unknown<'_>) -> Result<Vec<String>> {
    let model: Model = env.from_js_value(model)?;
    let mut columns: Vec<String> =
        er_diagram::unique_columns(&model).into_iter().map(str::to_owned).collect();
    columns.sort_unstable();
    Ok(columns)
}

/// The height of a model's card: its header, field rows and constraint rows.
#[napi(ts_args_type = "model: SchemaModel, notePrefixes?: readonly string[]")]
pub fn node_height(
    env: &Env,
    model: Unknown<'_>,
    note_prefixes: Option<Vec<String>>,
) -> Result<f64> {
    let model: Model = env.from_js_value(model)?;
    Ok(er_diagram::node_height(&model, &er_diagram::note_prefixes(note_prefixes.as_deref())))
}

/// The height of an enum's card: its header and a row per value.
#[napi(ts_args_type = "value: SchemaEnum")]
pub fn enum_height(env: &Env, value: Unknown<'_>) -> Result<f64> {
    let value: Enum = env.from_js_value(value)?;
    Ok(er_diagram::enum_height(&value))
}

/// The positions a diagram is drawn at: the stored ones, and a layout for what they leave out.
#[napi(
    ts_args_type = "schema: DiagramSchema, stored: LayoutPositions",
    ts_return_type = "LayoutPositions"
)]
pub fn positions_for<'env>(
    env: &'env Env,
    schema: Unknown<'env>,
    stored: Unknown<'env>,
) -> Result<Unknown<'env>> {
    let schema: Schema = env.from_js_value(schema)?;
    let stored: Positions = env.from_js_value(stored)?;
    env.to_js_value(&er_diagram::positions_for(&schema, &stored))
}
