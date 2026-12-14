//! How big each block is, and where the blocks go when nobody has placed them: left to right
//! along their relations, on the grid.
use std::collections::HashSet;

use indexmap::IndexMap;

use crate::constants::{
    DEFAULT_NOTE_PREFIXES, ENUM_WIDTH, GRID, NODE_CONSTRAINT_HEIGHT, NODE_DESCRIPTION_HEIGHT,
    NODE_HEADER_HEIGHT, NODE_PADDING, NODE_ROW_HEIGHT, NODE_WIDTH,
};
use crate::num::js_round;
use crate::rank::{rank_layout, RankGraph};
use crate::types::{Enum, Field, Index, IndexType, Model, Point, Positions, Relation, Schema};

/// The fields a model node shows: everything but the relation fields.
pub fn diagram_fields(model: &Model) -> impl Iterator<Item = &Field> {
    model.fields.iter().filter(|field| field.kind != "object")
}

/// The first line of a text, trimmed; empty for none.
pub fn first_line(text: Option<&str>) -> &str {
    text.and_then(|text| text.split('\n').next()).map_or("", str::trim)
}

/// The prefixes a schema's notes are read by: its own, or the default ones.
pub fn note_prefixes(own: Option<&[String]>) -> Vec<&str> {
    match own {
        Some(prefixes) => prefixes.iter().map(String::as_str).collect(),
        None => DEFAULT_NOTE_PREFIXES.to_vec(),
    }
}

/// The faint second line of a field row: the notes the drawing does not show another way,
/// then the prose of its doc comment. Empty when the field has neither.
#[must_use]
pub fn field_detail(field: &Field, note_prefixes: &[&str]) -> String {
    let mut detail = String::new();
    for attribute in &field.attributes {
        if note_prefixes.iter().any(|prefix| attribute.starts_with(prefix)) {
            if !detail.is_empty() {
                detail.push(' ');
            }
            detail.push_str(attribute);
        }
    }
    let documentation = first_line(field.documentation.as_deref());
    if !documentation.is_empty() {
        if !detail.is_empty() {
            detail.push_str(" · ");
        }
        detail.push_str(documentation);
    }
    detail
}

/// The height of a field's row on a card, given its detail line: taller when it has one.
#[must_use]
pub fn row_height(detail: &str) -> f64 {
    NODE_ROW_HEIGHT + if detail.is_empty() { 0.0 } else { NODE_DESCRIPTION_HEIGHT }
}

/// The height of a field's row on a card: taller when it has a note or description.
#[must_use]
pub fn field_row_height(field: &Field, note_prefixes: &[&str]) -> f64 {
    row_height(&field_detail(field, note_prefixes))
}

// The order a node lists its block attributes in: the key, then what is unique, then the plain
// indexes, whatever order the schema happened to hand them over in.
const fn constraint_order(kind: IndexType) -> u8 {
    match kind {
        IndexType::Id => 0,
        IndexType::Unique => 1,
        IndexType::Normal | IndexType::Fulltext => 2,
    }
}

/// The block attributes a model node lists under its fields: the key, the unique constraints, then
/// the indexes. Every one gets a row, a single-column unique included — the row is the attribute,
/// the `UK` beside the field is the column.
#[must_use]
pub fn diagram_constraints(model: &Model) -> Vec<&Index> {
    let mut constraints: Vec<&Index> = model.indexes.iter().collect();
    constraints.sort_by_key(|index| constraint_order(index.kind));
    constraints
}

/// Every column a unique constraint covers: its own, and each column of a composite one it takes
/// part in. Whether the mark is drawn is the node's call; a column of the primary key wears the key.
#[must_use]
pub fn unique_columns(model: &Model) -> HashSet<&str> {
    model
        .fields
        .iter()
        .filter(|field| field.is_unique)
        .map(|field| field.name.as_str())
        .chain(
            model
                .indexes
                .iter()
                .filter(|index| index.kind == IndexType::Unique)
                .flat_map(|index| index.fields.iter().map(String::as_str)),
        )
        .collect()
}

/// The height of a model's card: its header, field rows and constraint rows.
#[must_use]
pub fn node_height(model: &Model, note_prefixes: &[&str]) -> f64 {
    let constraints = model.indexes.len() as f64;
    NODE_HEADER_HEIGHT
        + NODE_PADDING
        + diagram_fields(model).map(|field| field_row_height(field, note_prefixes)).sum::<f64>()
        + NODE_PADDING
        + if model.indexes.is_empty() {
            0.0
        } else {
            constraints * NODE_CONSTRAINT_HEIGHT + NODE_PADDING
        }
}

/// An enum card is the same shape as a model card, one row per member.
#[must_use]
pub fn enum_height(value: &Enum) -> f64 {
    NODE_HEADER_HEIGHT + NODE_PADDING + value.values.len() as f64 * NODE_ROW_HEIGHT + NODE_PADDING
}

// The gap between ranks carries the edges and their captions. The edges a model sends across it
// run down tracks next to it, and the captions stand in front of the rank they come into, on the
// stretch from each edge's track into its target — two deep where neighbouring rows are nearer
// each other than a chip is tall, so the gap holds the tracks and two chips named and set side by
// side.
const RANK_GAP: f64 = GRID * 20.0;
const NODE_GAP: f64 = GRID * 3.0;
const MARGIN: f64 = GRID * 2.0;

fn on_grid(value: f64) -> f64 {
    js_round(value / GRID) * GRID + 0.0
}

/// Places the blocks left to right along their relations: on the grid, and flush left in each
/// rank, since every edge comes into its target from the left.
#[must_use]
pub fn auto_layout(schema: &Schema) -> Positions {
    layout_blocks(
        &schema.models,
        &schema.relations,
        &schema.enums,
        &note_prefixes(schema.note_prefixes.as_deref()),
    )
}

/// The positions a diagram is drawn at: the stored ones win, a block the store does not know is
/// placed by [`auto_layout`], and a block that left the schema is forgotten. What a canvas
/// restores from wherever it keeps its layout.
#[must_use]
pub fn positions_for(schema: &Schema, stored: &Positions) -> Positions {
    let names = || {
        schema
            .models
            .iter()
            .map(|model| model.name.as_str())
            .chain(schema.enums.iter().map(|value| value.name.as_str()))
    };
    let computed = if names().all(|name| stored.contains_key(name)) {
        Positions::new()
    } else {
        auto_layout(schema)
    };
    names()
        .map(|name| {
            let point = stored.get(name).or_else(|| computed.get(name)).copied();
            (name.to_owned(), point.unwrap_or_default())
        })
        .collect()
}

/// [`auto_layout`] for the parts of a schema, however they are held.
#[must_use]
pub fn layout_blocks(
    models: &[Model],
    relations: &[Relation],
    enums: &[Enum],
    prefixes: &[&str],
) -> Positions {
    // A model and an enum of one name are one block, with the size of the enum.
    let mut sizes: IndexMap<&str, (f64, f64)> = IndexMap::with_capacity(models.len() + enums.len());
    for model in models {
        sizes.insert(&model.name, (NODE_WIDTH, node_height(model, prefixes)));
    }
    for value in enums {
        sizes.insert(&value.name, (ENUM_WIDTH, enum_height(value)));
    }
    let enum_names: HashSet<&str> = enums.iter().map(|value| value.name.as_str()).collect();
    // The relations, then the enums a model's fields hold, as edges from the model to the enum card.
    let edges = relations
        .iter()
        .map(|relation| (relation.from.model.as_str(), relation.to.model.as_str()))
        .chain(models.iter().flat_map(|model| {
            let enum_names = &enum_names;
            diagram_fields(model)
                .filter(move |field| {
                    field.kind == "enum" && enum_names.contains(field.type_name.as_str())
                })
                .map(move |field| (model.name.as_str(), field.type_name.as_str()))
        }));
    let mut seen: HashSet<(usize, usize)> = HashSet::new();
    let mut graph = RankGraph {
        nodes: sizes.values().copied().collect(),
        edges: Vec::new(),
        node_gap: NODE_GAP,
        rank_gap: RANK_GAP,
        margin: MARGIN,
    };
    for (from, to) in edges {
        let (Some(from), Some(to)) = (sizes.get_index_of(from), sizes.get_index_of(to)) else {
            continue;
        };
        if from != to && seen.insert((from, to)) {
            graph.edges.push((from, to));
        }
    }
    let centres = rank_layout(&graph);
    // A rank is the blocks centred on one line; its left edge is its widest block's.
    let mut rank_width: IndexMap<u64, f64> = IndexMap::new();
    for (centre, (width, _)) in centres.iter().zip(sizes.values()) {
        let widest = rank_width.entry((centre.x + 0.0).to_bits()).or_insert(f64::NEG_INFINITY);
        *widest = widest.max(*width);
    }
    sizes
        .iter()
        .zip(&centres)
        .map(|((name, (_, height)), centre)| {
            let width = rank_width.get(&(centre.x + 0.0).to_bits()).copied().unwrap_or(0.0);
            (
                (*name).to_owned(),
                Point::new(on_grid(centre.x - width / 2.0), on_grid(centre.y - height / 2.0)),
            )
        })
        .collect()
}
