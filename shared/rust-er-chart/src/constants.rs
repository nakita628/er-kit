//! The measures and colours the ER diagram is drawn with, shared by the layout, the wire router
//! and the renderer, so every binding draws the same diagram.
use serde::Serialize;

use crate::types::Theme;

/// The pitch of the dots on the canvas. Every block sits on it and every distance between blocks
/// is a whole number of it, so the drawing lines up with the paper it is drawn on.
pub const GRID: f64 = 20.0;

pub const NODE_WIDTH: f64 = GRID * 17.0;
/// Wide enough for a mapped enum name and the `enum` pill beside it.
pub const ENUM_WIDTH: f64 = GRID * 14.0;
pub const NODE_HEADER_HEIGHT: f64 = 36.0;
pub const NODE_ROW_HEIGHT: f64 = 22.0;
pub const NODE_DESCRIPTION_HEIGHT: f64 = 14.0;
pub const NODE_CONSTRAINT_HEIGHT: f64 = 20.0;
pub const NODE_PADDING: f64 = 8.0;

/// How far an edge runs straight out of a card before it is allowed to turn: one step of the grid.
pub const EDGE_OFFSET: f64 = GRID;
/// How round a wire turns a corner, on the canvas as in the export.
pub const EDGE_BEND_RADIUS: f64 = 5.0;
/// How far a self relation reaches to the right of the node it loops back into.
pub const SELF_LOOP_GAP: f64 = 34.0;

pub const EDGE_LABEL_FONT_SIZE: f64 = 9.5;
pub const EDGE_LABEL_LINE_HEIGHT: f64 = 12.0;
pub const EDGE_LABEL_PADDING: f64 = 4.0;

/// Glyph advance as a fraction of the font size, for the monospace face captions and field rows
/// are set in: what a label is measured, right-aligned and truncated by.
pub const MONO_ADVANCE: f64 = 0.6;

/// The handle an edge hangs off when there is no field row to meet: the card's header.
pub const MODEL_HANDLE: &str = "__model";

/// The measures a canvas needs to draw the cards the layout placed and meet the wires it routed:
/// the constants above, under their own names, for a binding to hand over as they are.
#[derive(Clone, Copy, Debug, PartialEq, Serialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub struct Measures {
    pub grid: f64,
    pub node_width: f64,
    pub enum_width: f64,
    pub node_header_height: f64,
    pub node_row_height: f64,
    pub node_description_height: f64,
    pub node_constraint_height: f64,
    pub node_padding: f64,
    pub edge_offset: f64,
    pub edge_bend_radius: f64,
    pub self_loop_gap: f64,
    pub model_handle: &'static str,
}

pub const MEASURES: Measures = Measures {
    grid: GRID,
    node_width: NODE_WIDTH,
    enum_width: ENUM_WIDTH,
    node_header_height: NODE_HEADER_HEIGHT,
    node_row_height: NODE_ROW_HEIGHT,
    node_description_height: NODE_DESCRIPTION_HEIGHT,
    node_constraint_height: NODE_CONSTRAINT_HEIGHT,
    node_padding: NODE_PADDING,
    edge_offset: EDGE_OFFSET,
    edge_bend_radius: EDGE_BEND_RADIUS,
    self_loop_gap: SELF_LOOP_GAP,
    model_handle: MODEL_HANDLE,
};

/// The colours of one theme.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Palette {
    pub canvas: &'static str,
    pub surface: &'static str,
    pub ink: &'static str,
    pub muted: &'static str,
    pub faint: &'static str,
    pub line_strong: &'static str,
    pub accent: &'static str,
    pub node: &'static str,
    pub node_text: &'static str,
    pub edge: &'static str,
    pub dots: &'static str,
    pub key: &'static str,
    pub unique: &'static str,
    pub enumeration: &'static str,
}

pub const LIGHT: Palette = Palette {
    canvas: "#f7f8fb",
    surface: "#ffffff",
    ink: "#16181f",
    muted: "#6b7084",
    faint: "#9a9fb3",
    line_strong: "#cfd3e0",
    accent: "#4f46e5",
    node: "#1f2233",
    node_text: "#f4f5fa",
    edge: "#9095ab",
    dots: "#d4d4dc",
    key: "#b45309",
    unique: "#0f766e",
    enumeration: "#7c3aed",
};

pub const DARK: Palette = Palette {
    canvas: "#0f1117",
    surface: "#171a23",
    ink: "#e6e8ef",
    muted: "#9aa0b4",
    faint: "#6b7189",
    line_strong: "#343a4a",
    accent: "#7c74ff",
    node: "#2a2f45",
    node_text: "#f4f5fa",
    edge: "#6b7189",
    dots: "#2a2f3d",
    key: "#fbbf24",
    unique: "#5eead4",
    enumeration: "#c4b5fd",
};

/// The palette a theme draws with.
#[must_use]
pub const fn palette(theme: Theme) -> &'static Palette {
    match theme {
        Theme::Light => &LIGHT,
        Theme::Dark => &DARK,
    }
}

/// The notes worth spelling out under a field, as the prefixes an attribute starts with: its
/// default and how it is generated. The drawing shows keys, uniqueness, nullability and
/// references in its own language already. Drizzle's start with `.` and Prisma's with `@`, so one
/// list serves both without either reading the other's.
pub const DEFAULT_NOTE_PREFIXES: &[&str] = &[
    ".default(",
    ".defaultNow(",
    ".defaultRandom(",
    ".$defaultFn(",
    ".$onUpdate(",
    ".generatedAlwaysAs(",
    "@default(",
    "@updatedAt",
    "@db.",
];
