//! The drawing as a PNG, rasterised with resvg in-process — the resvg, and the font set-up, that
//! `@resvg/resvg-js` 2.6.2 renders with, so the image is the one the TypeScript tools made.
use std::fmt;
use std::sync::OnceLock;

use resvg::tiny_skia::{Pixmap, Transform};
use resvg::usvg::{self, fontdb, TreeParsing, TreeTextToPath};

use crate::svg::render_svg;
use crate::text::with_raster_fonts;
use crate::types::DiagramInput;

/// The most pixels a PNG is rendered with: 40 million, about 160 MB of RGBA before it is encoded.
/// A schema of fifty tables draws a diagram of some 5000 × 20000, which at twice its size would
/// need 1.6 GB and get the process killed on a small machine.
pub const MAX_PNG_PIXELS: f64 = 40_000_000.0;

/// Why a drawing could not be rasterised.
#[derive(Debug)]
pub enum PngError {
    /// The document is not SVG resvg can read.
    Parse(String),
    /// The image would have no pixels, or more than can be allocated.
    Size { width: f64, height: f64 },
    /// The pixels could not be encoded.
    Encode(String),
}

impl fmt::Display for PngError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Parse(reason) => write!(f, "the SVG could not be read: {reason}"),
            Self::Size { width, height } => {
                write!(f, "an image of {width} × {height} cannot be made")
            }
            Self::Encode(reason) => write!(f, "the PNG could not be encoded: {reason}"),
        }
    }
}

impl std::error::Error for PngError {}

/// The scale a diagram of `width` × `height` is rendered at: the one asked for, or less, so the
/// image stays within `max_pixels`.
#[must_use]
pub fn png_scale(width: f64, height: f64, scale: f64, max_pixels: f64) -> f64 {
    let mut scale = scale;
    // The renderer rounds each side up to a whole pixel, so a scale that fits by area can still
    // be a pixel over; it is eased down until it is not.
    for _ in 0..64 {
        if (width * scale).ceil() * (height * scale).ceil() <= max_pixels {
            break;
        }
        scale = (max_pixels / (width * height)).sqrt().min(scale * 0.999);
    }
    scale
}

/// The machine's fonts, read once: loading them is most of what a first render costs.
///
/// Set up as `@resvg/resvg-js` sets them up when it is given no default family: every generic
/// family (`monospace`, `sans-serif`, …) is the first face the machine has. The stacks the drawing
/// carries name their families outright, so this only decides what a glyph none of them has falls
/// back to — and it is what keeps a PNG the same as the one the TypeScript tools made.
fn fonts() -> &'static fontdb::Database {
    static FONTS: OnceLock<fontdb::Database> = OnceLock::new();
    FONTS.get_or_init(|| {
        let mut database = fontdb::Database::new();
        database.load_system_fonts();
        let first = database.faces().next().map_or_else(
            || "Arial".to_owned(),
            |face| {
                face.families
                    .iter()
                    .find(|family| family.1 == fontdb::Language::English_UnitedStates)
                    .or_else(|| face.families.first())
                    .map_or_else(|| "Arial".to_owned(), |family| family.0.clone())
            },
        );
        database.set_serif_family(&first);
        database.set_sans_serif_family(&first);
        database.set_cursive_family(&first);
        database.set_fantasy_family(&first);
        database.set_monospace_family(&first);
        database
    })
}

/// Rasterises an SVG document at the given scale (2 = a crisp image on high-density displays), or
/// smaller when that would make an image of more than [`MAX_PNG_PIXELS`].
pub fn svg_to_png(svg: &str, scale: f64) -> Result<Vec<u8>, PngError> {
    let options = usvg::Options {
        font_family: String::new(),
        languages: vec!["en".to_owned()],
        ..Default::default()
    };
    let mut tree =
        usvg::Tree::from_str(svg, &options).map_err(|error| PngError::Parse(error.to_string()))?;
    tree.convert_text(fonts());
    let (width, height) = (f64::from(tree.size.width()), f64::from(tree.size.height()));
    let scale = png_scale(width, height, scale, MAX_PNG_PIXELS) as f32;
    // Each side is rounded to a whole pixel, as resvg-js rounds it.
    let pixels_wide = (tree.size.width() * scale).round();
    let pixels_high = (tree.size.height() * scale).round();
    let size = PngError::Size { width: f64::from(pixels_wide), height: f64::from(pixels_high) };
    if !(pixels_wide >= 1.0 && pixels_high >= 1.0) {
        return Err(size);
    }
    let Some(mut pixmap) = Pixmap::new(pixels_wide as u32, pixels_high as u32) else {
        return Err(size);
    };
    resvg::Tree::from_usvg(&tree).render(Transform::from_scale(scale, scale), &mut pixmap.as_mut());
    pixmap.encode_png().map_err(|error| PngError::Encode(error.to_string()))
}

/// The drawing rasterised to PNG. The font stacks put CJK first for the texts that need it: resvg
/// draws nothing for a family that lacks a glyph, where a browser falls back one glyph at a time.
pub fn render_png(input: &DiagramInput, scale: f64) -> Result<Vec<u8>, PngError> {
    svg_to_png(&with_raster_fonts(&render_svg(input)), scale)
}
