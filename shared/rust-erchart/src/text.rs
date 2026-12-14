//! The type the drawing is set in: the font stacks, how wide a label draws and where it has to be
//! cut, shared by the cards and the captions so they measure a name the same way.
use std::borrow::Cow;

use unicode_segmentation::UnicodeSegmentation;

use crate::constants::MONO_ADVANCE;

// The East Asian Wide and Fullwidth blocks, and the emoji that draw as wide as they do. A glyph
// from one of them takes a full em where a Latin one takes about half, so measuring a label by
// its length reads a Japanese one as half the width it draws at, and nothing is cut until it has
// already left the card.
#[inline]
const fn is_wide(c: char) -> bool {
    matches!(c as u32,
        0x1100..=0x115F
        | 0x2E80..=0x303E
        | 0x3041..=0x33FF
        | 0x3400..=0x4DBF
        | 0x4E00..=0x9FFF
        | 0xA000..=0xA4CF
        | 0xAC00..=0xD7A3
        | 0xF900..=0xFAFF
        | 0xFE30..=0xFE6F
        | 0xFF00..=0xFF60
        | 0xFFE0..=0xFFE6
        | 0x1F300..=0x1FAFF)
}

// A label is spent one grapheme at a time, never one code unit: a flag or a family emoji is
// several code points that draw as one character.
#[inline]
fn character_units(grapheme: &str) -> usize {
    if grapheme.chars().any(is_wide) {
        2
    } else {
        1
    }
}

/// A label's width in units of the Latin advance; Cyrillic and Greek count as one, CJK as two.
pub fn text_units(text: &str) -> usize {
    // \r\n is one grapheme, and the only ASCII pair that is.
    if text.is_ascii() && !text.contains('\r') {
        return text.len();
    }
    text.graphemes(true).map(character_units).sum()
}

/// Cuts a label to the width it may take, ending it with an ellipsis. The label is spent a
/// grapheme at a time, so a full-width one that no longer fits is left out rather than counted as
/// half, and no character is ever cut in half.
#[must_use]
pub fn truncate_label(text: &str, max_width: f64, advance: f64) -> Cow<'_, str> {
    let capacity = (max_width / advance).floor();
    if text_units(text) as f64 <= capacity {
        return Cow::Borrowed(text);
    }
    if capacity <= 1.0 || capacity.is_nan() {
        return Cow::Borrowed("…");
    }
    // The ellipsis takes a unit of its own, and the first character that does not fit ends the
    // label.
    let room = capacity - 1.0;
    let mut used = 0.0;
    let mut end = 0;
    for (at, grapheme) in text.grapheme_indices(true) {
        used += character_units(grapheme) as f64;
        if used > room {
            break;
        }
        end = at + grapheme.len();
    }
    let mut kept = String::with_capacity(end + 3);
    kept.push_str(&text[..end]);
    kept.push('…');
    Cow::Owned(kept)
}

// Family names stay unquoted: resvg drops a quoted name that follows an unquoted one.
pub const FONT_MONO: &str =
    "ui-monospace, SF Mono, Menlo, Consolas, Liberation Mono, DejaVu Sans Mono, monospace";
pub const FONT_SANS: &str =
    "ui-sans-serif, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, DejaVu Sans, sans-serif";

// The same two stacks with the families that cover CJK in front. A browser picks a font per
// glyph, so the stacks above are what the SVG carries; resvg stops at the first family the
// machine has and never looks further for a glyph that family lacks, so with a Latin face in
// front it drops Japanese text — the whole text run, not just the glyphs it cannot draw.
const FONT_MONO_RASTER: &str = "Noto Sans Mono CJK JP, Source Han Mono, BIZ UDGothic, MS Gothic, IPAGothic, ui-monospace, SF Mono, Menlo, Consolas, Liberation Mono, DejaVu Sans Mono, monospace";
const FONT_SANS_RASTER: &str = "Noto Sans CJK JP, Hiragino Sans, Yu Gothic UI, Meiryo, IPAPGothic, ui-sans-serif, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, DejaVu Sans, sans-serif";

// A character the Latin stacks may not have: anything past Latin Extended-B (U+024F), save the
// general punctuation (U+2000-U+206F) the drawing uses itself, such as the `…` of a cut label.
fn is_non_latin(c: char) -> bool {
    let code = c as u32;
    !(c.is_whitespace()
        || c == '\u{FEFF}'
        || (0x20..=0x24F).contains(&code)
        || (0x2000..=0x206F).contains(&code))
}

/// Whether the text of a `<text>` element, its tags left out, has a character outside Latin.
fn has_non_latin_text(element: &str) -> bool {
    let mut in_tag = false;
    for c in element.chars() {
        match c {
            '<' => in_tag = true,
            '>' if in_tag => in_tag = false,
            _ if !in_tag && is_non_latin(c) => return true,
            _ => {}
        }
    }
    false
}

/// The drawing with the raster font stacks in place of the ones a browser reads, for a rasteriser
/// without per-glyph fallback, on each `<text>` that has a character outside Latin. Shaping a text
/// with an installed CJK face costs resvg a hundred times what a Latin one does, and nearly every
/// label is ASCII, so those keep the stacks the SVG carries. A machine with none of the CJK
/// families draws what it drew before.
#[must_use]
pub fn with_raster_fonts(svg: &str) -> Cow<'_, str> {
    const OPEN: &str = "<text";
    const CLOSE: &str = "</text>";
    let mut out: Option<String> = None;
    let mut copied = 0;
    let mut from = 0;
    while let Some(found) = svg[from..].find(OPEN) {
        let start = from + found;
        let after = start + OPEN.len();
        // `<text` and nothing more of a name: `<textPath` is another element.
        let boundary =
            svg[after..].chars().next().is_some_and(|c| !(c.is_ascii_alphanumeric() || c == '_'));
        let Some(end) = boundary.then(|| svg[after..].find('>')).flatten().and_then(|open_end| {
            let body = after + open_end + 1;
            svg[body..].find(CLOSE).map(|close| body + close + CLOSE.len())
        }) else {
            from = after;
            continue;
        };
        let element = &svg[start..end];
        if has_non_latin_text(element) {
            let out = out.get_or_insert_with(|| String::with_capacity(svg.len() + 256));
            out.push_str(&svg[copied..start]);
            out.push_str(
                &element.replace(FONT_MONO, FONT_MONO_RASTER).replace(FONT_SANS, FONT_SANS_RASTER),
            );
            copied = end;
        }
        from = end;
    }
    match out {
        Some(mut out) => {
            out.push_str(&svg[copied..]);
            Cow::Owned(out)
        }
        None => Cow::Borrowed(svg),
    }
}

// Glyph advance as a fraction of the font size, for the faces besides the plain monospace one.
pub const MONO_BOLD_ADVANCE: f64 = 0.66;
pub const SANS_ADVANCE: f64 = 0.52;
// How far below the middle of a line its baseline sits, as a fraction of the font size: what
// centres a line of text on a row, since resvg reads no `dominant-baseline`.
pub const BASELINE: f64 = 0.36;

/// Writes text escaped for an SVG text node or attribute.
pub fn write_escaped(out: &mut String, text: &str) {
    let mut copied = 0;
    for (at, byte) in text.bytes().enumerate() {
        let escaped = match byte {
            b'&' => "&amp;",
            b'<' => "&lt;",
            b'>' => "&gt;",
            b'"' => "&quot;",
            _ => continue,
        };
        out.push_str(&text[copied..at]);
        out.push_str(escaped);
        copied = at + 1;
    }
    out.push_str(&text[copied..]);
}

/// Text escaped for an SVG text node or attribute.
#[must_use]
pub fn escape_xml(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    write_escaped(&mut out, text);
    out
}

/// The estimated width of text in the monospace font at a size.
#[must_use]
pub fn mono_width(text: &str, font_size: f64) -> f64 {
    text_units(text) as f64 * font_size * MONO_ADVANCE
}

/// The estimated width of text in the sans-serif font at a size.
#[must_use]
pub fn sans_width(text: &str, font_size: f64) -> f64 {
    text_units(text) as f64 * font_size * SANS_ADVANCE
}
