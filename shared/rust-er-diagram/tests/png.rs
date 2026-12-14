#![cfg(feature = "png")]
use er_diagram::{png_scale, render_png, with_raster_fonts, DiagramInput, MAX_PNG_PIXELS};

#[test]
fn a_drawing_is_rasterised_at_twice_its_size() {
    let input: DiagramInput = serde_json::from_str(
        r#"{"models":[{"name":"user","dbName":"users","primaryKey":null,"fields":[
            {"name":"id","kind":"scalar","type":"Int","isList":false,"isRequired":true,"isId":true,"isForeignKey":false,"documentation":null}]}],
           "relations":[]}"#,
    )
    .expect("an input");
    let png = render_png(&input, 2.0).expect("a png");
    assert_eq!(&png[..8], b"\x89PNG\r\n\x1a\n");
    // The IHDR chunk carries the size: a card of 340 on a canvas padded to the grid, doubled.
    let width = u32::from_be_bytes([png[16], png[17], png[18], png[19]]);
    assert_eq!(width, 420 * 2);
}

#[test]
fn a_scale_is_eased_until_the_image_fits() {
    assert_eq!(png_scale(100.0, 100.0, 2.0, MAX_PNG_PIXELS), 2.0);
    let scale = png_scale(5000.0, 20000.0, 2.0, MAX_PNG_PIXELS);
    assert!(scale < 2.0);
    assert!((5000.0 * scale).ceil() * (20000.0 * scale).ceil() <= MAX_PNG_PIXELS);
}

#[test]
fn only_a_text_outside_latin_gets_the_raster_fonts() {
    let latin = r#"<text font-family="ui-monospace, SF Mono, Menlo, Consolas, Liberation Mono, DejaVu Sans Mono, monospace">user…</text>"#;
    assert_eq!(with_raster_fonts(latin), latin);
    let japanese = latin.replace("user…", "ユーザー");
    assert!(with_raster_fonts(&japanese).contains("Noto Sans Mono CJK JP, Source Han Mono"));
    let both = format!("{latin}{japanese}<textPath>注文</textPath>");
    let swapped = with_raster_fonts(&both);
    assert!(swapped.starts_with(latin));
    assert_eq!(swapped.matches("Noto Sans Mono CJK JP").count(), 1);
}
