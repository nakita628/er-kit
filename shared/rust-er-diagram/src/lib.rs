//! The ER diagram core every er-kit binding shares: how big each block is, where the blocks go,
//! how the wires between them run, and the drawing as SVG or PNG.
//!
//! ```
//! use er_diagram::{render_svg, DiagramInput};
//!
//! let input: DiagramInput = Default::default();
//! assert!(render_svg(&input).starts_with("<svg"));
//! ```
#![forbid(unsafe_code)]

pub mod caption;
pub mod caption_text;
pub mod card;
pub mod constants;
pub mod geometry;
pub mod layout;
pub mod num;
pub mod path;
#[cfg(feature = "png")]
pub mod png;
mod rank;
pub mod route;
pub mod svg;
pub mod text;
pub mod tracks;
pub mod types;
pub mod wires;

pub use caption_text::edge_caption;
pub use card::field_type_label;
pub use constants::{Measures, MEASURES};
pub use layout::{
    auto_layout, diagram_constraints, diagram_fields, enum_height, field_detail, node_height,
    note_prefixes, positions_for, unique_columns,
};
pub use path::{curve_path, polyline_path};
#[cfg(feature = "png")]
pub use png::{png_scale, render_png, svg_to_png, PngError, MAX_PNG_PIXELS};
pub use svg::render_svg;
pub use text::{text_units, truncate_label, with_raster_fonts};
pub use types::*;
pub use wires::{layout_wires, layout_wires_as};
