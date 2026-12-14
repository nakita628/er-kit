//! The browser face of er-diagram: the engine as a WebAssembly module with no imports, so it needs
//! no generated glue and no bundler plugin to load.
//!
//! Three functions cross the boundary. The caller asks for room with [`er_alloc`], writes the
//! arguments there as a JSON array, and hands them to [`er_call`] with the number of the function
//! it wants. What comes back is a block [`er_free`] returns: four bytes of length, then
//! `{"ok": …}` or `{"err": "…"}` as JSON. `browser.mjs` beside this crate is that caller, and
//! gives the functions the names and shapes the Node.js binding has.
use er_diagram::{
    DiagramInput, Enum, Field, Model, Point, Positions, Rect, Relation, Schema, WireEnds, WireStyle,
};
use serde::{de::DeserializeOwned, Serialize};
use serde_json::{json, Value};

/// How many bytes ahead of a reply say how long it is.
const HEADER: usize = 4;

/// The functions [`er_call`] runs, by number. `browser.mjs` holds the same table.
const AUTO_LAYOUT: u32 = 0;
const RENDER_SVG: u32 = 1;
const WITH_RASTER_FONTS: u32 = 2;
const LAYOUT_WIRES: u32 = 3;
const POLYLINE_PATH: u32 = 4;
const EDGE_CAPTION: u32 = 5;
const TEXT_UNITS: u32 = 6;
const TRUNCATE_LABEL: u32 = 7;
const MEASURES: u32 = 8;
const FIELD_TYPE_LABEL: u32 = 9;
const FIELD_DETAIL: u32 = 10;
const DIAGRAM_FIELDS: u32 = 11;
const DIAGRAM_CONSTRAINTS: u32 = 12;
const UNIQUE_COLUMNS: u32 = 13;
const NODE_HEIGHT: u32 = 14;
const ENUM_HEIGHT: u32 = 15;
const POSITIONS_FOR: u32 = 16;

/// The arguments, read as the tuple one function takes.
fn read<T: DeserializeOwned>(args: &[u8]) -> Result<T, String> {
    serde_json::from_slice(args).map_err(|error| error.to_string())
}

fn write<T: Serialize>(value: &T) -> Result<Value, String> {
    serde_json::to_value(value).map_err(|error| error.to_string())
}

/// One function of the engine, over arguments and a result in JSON.
fn run(function: u32, args: &[u8]) -> Result<Value, String> {
    match function {
        AUTO_LAYOUT => {
            let (schema,): (Schema,) = read(args)?;
            write(&er_diagram::auto_layout(&schema))
        }
        RENDER_SVG => {
            let (input,): (DiagramInput,) = read(args)?;
            write(&er_diagram::render_svg(&input))
        }
        WITH_RASTER_FONTS => {
            let (svg,): (String,) = read(args)?;
            write(&er_diagram::with_raster_fonts(&svg))
        }
        LAYOUT_WIRES => {
            let (wires, cards, style): (Vec<WireEnds>, Vec<Rect>, Option<String>) = read(args)?;
            let style = WireStyle::named(style.as_deref())?;
            write(&er_diagram::layout_wires_as(&wires, &cards, style))
        }
        POLYLINE_PATH => {
            let (points,): (Vec<Point>,) = read(args)?;
            write(&er_diagram::polyline_path(&points))
        }
        EDGE_CAPTION => {
            let (relation,): (Relation,) = read(args)?;
            write(&er_diagram::edge_caption(&relation))
        }
        TEXT_UNITS => {
            let (text,): (String,) = read(args)?;
            write(&er_diagram::text_units(&text))
        }
        TRUNCATE_LABEL => {
            let (text, max_width, advance): (String, f64, f64) = read(args)?;
            write(&er_diagram::truncate_label(&text, max_width, advance))
        }
        MEASURES => write(&er_diagram::MEASURES),
        FIELD_TYPE_LABEL => {
            let (field,): (Field,) = read(args)?;
            write(&er_diagram::field_type_label(&field))
        }
        FIELD_DETAIL => {
            let (field, prefixes): (Field, Option<Vec<String>>) = read(args)?;
            write(&er_diagram::field_detail(
                &field,
                &er_diagram::note_prefixes(prefixes.as_deref()),
            ))
        }
        DIAGRAM_FIELDS => {
            let (model,): (Model,) = read(args)?;
            write(&er_diagram::diagram_fields(&model).collect::<Vec<_>>())
        }
        DIAGRAM_CONSTRAINTS => {
            let (model,): (Model,) = read(args)?;
            write(&er_diagram::diagram_constraints(&model))
        }
        UNIQUE_COLUMNS => {
            let (model,): (Model,) = read(args)?;
            let mut columns: Vec<&str> = er_diagram::unique_columns(&model).into_iter().collect();
            columns.sort_unstable();
            write(&columns)
        }
        NODE_HEIGHT => {
            let (model, prefixes): (Model, Option<Vec<String>>) = read(args)?;
            write(&er_diagram::node_height(&model, &er_diagram::note_prefixes(prefixes.as_deref())))
        }
        ENUM_HEIGHT => {
            let (value,): (Enum,) = read(args)?;
            write(&er_diagram::enum_height(&value))
        }
        POSITIONS_FOR => {
            let (schema, stored): (Schema, Positions) = read(args)?;
            write(&er_diagram::positions_for(&schema, &stored))
        }
        other => Err(format!("no function numbered {other}")),
    }
}

/// What a call came to, as the bytes the caller reads: its length, then the JSON.
#[must_use]
pub fn reply(function: u32, args: &[u8]) -> Box<[u8]> {
    let body = match run(function, args) {
        Ok(value) => json!({ "ok": value }),
        Err(message) => json!({ "err": message }),
    }
    .to_string();
    let length = u32::try_from(body.len()).unwrap_or(u32::MAX);
    let mut block = Vec::with_capacity(HEADER + body.len());
    block.extend_from_slice(&length.to_le_bytes());
    block.extend_from_slice(body.as_bytes());
    block.into_boxed_slice()
}

/// Room for `length` bytes, for the caller to write a call's arguments into.
#[no_mangle]
#[must_use]
pub extern "C" fn er_alloc(length: usize) -> *mut u8 {
    Box::into_raw(vec![0_u8; length].into_boxed_slice()).cast()
}

/// Gives back a block [`er_alloc`] or [`er_call`] handed out.
///
/// # Safety
///
/// `block` and `length` have to be what one of those two returned, and not freed already.
#[no_mangle]
pub unsafe extern "C" fn er_free(block: *mut u8, length: usize) {
    // SAFETY: the caller hands back a block this module boxed at this length, once.
    drop(unsafe { Box::from_raw(std::ptr::slice_from_raw_parts_mut(block, length)) });
}

/// Runs the function numbered `function` over the JSON arguments at `args`, and returns the
/// reply: four bytes of length, little-endian, then that many bytes of JSON. The reply is the
/// caller's to give back with [`er_free`], at its length plus the four; the arguments stay the
/// caller's too.
///
/// # Safety
///
/// `args` has to point at `length` bytes that stay put for the call, as [`er_alloc`] hands out.
#[no_mangle]
#[must_use]
pub unsafe extern "C" fn er_call(function: u32, args: *const u8, length: usize) -> *mut u8 {
    // SAFETY: the caller keeps `length` bytes at `args` alive and unchanged while this runs.
    let args = unsafe { std::slice::from_raw_parts(args, length) };
    Box::into_raw(reply(function, args)).cast()
}

#[cfg(test)]
mod tests {
    use super::{er_alloc, er_call, er_free, reply, HEADER, RENDER_SVG, TEXT_UNITS};
    use serde_json::Value;

    fn body(block: &[u8]) -> Value {
        serde_json::from_slice(&block[HEADER..]).expect("a reply is JSON")
    }

    #[test]
    fn a_reply_says_how_long_it_is() {
        let block = reply(TEXT_UNITS, r#"["表a"]"#.as_bytes());
        let length = u32::from_le_bytes(block[..HEADER].try_into().expect("four bytes"));
        assert_eq!(length as usize, block.len() - HEADER);
        assert_eq!(body(&block)["ok"], 3);
    }

    #[test]
    fn what_cannot_be_read_is_an_error_not_a_panic() {
        let block = reply(RENDER_SVG, br#"[{"models":[{"fields":[]}],"relations":[]}]"#);
        assert!(body(&block)["err"].as_str().expect("a message").contains("name"));
        assert!(body(&reply(99, b"[]"))["err"].is_string());
    }

    #[test]
    fn a_call_crosses_the_boundary_and_back() {
        let args = br#"[{"models":[],"relations":[]}]"#;
        let room = er_alloc(args.len());
        // SAFETY: `room` is `args.len()` bytes nothing else holds.
        unsafe { std::slice::from_raw_parts_mut(room, args.len()) }.copy_from_slice(args);
        // SAFETY: the arguments are those bytes, alive until they are freed below.
        let block = unsafe { er_call(RENDER_SVG, room, args.len()) };
        // SAFETY: `room` came from `er_alloc` at this length, and goes back once.
        unsafe {
            er_free(room, args.len());
        }
        // SAFETY: a reply starts with the four bytes of its length.
        let header = unsafe { std::slice::from_raw_parts(block, HEADER) };
        let length = HEADER + u32::from_le_bytes(header.try_into().expect("four bytes")) as usize;
        // SAFETY: the reply is as long as its header says, header included.
        let svg = body(unsafe { std::slice::from_raw_parts(block, length) });
        // SAFETY: `block` came from `er_call` at this length, and goes back once.
        unsafe {
            er_free(block, length);
        }
        assert!(svg["ok"].as_str().expect("a drawing").starts_with("<svg"));
    }
}
