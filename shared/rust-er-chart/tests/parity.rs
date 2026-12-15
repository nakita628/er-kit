//! The drawings, wire for wire and byte for byte, against what the TypeScript tools this core was
//! drawn from make of the same schemas. The fixtures under `tests/fixtures` were written by those
//! tools: drizzler for the `drizzle` cases and hekireki for the `prisma` ones.
use std::fs;
use std::path::PathBuf;

use er_chart::{
    auto_layout, edge_caption, layout_wires, layout_wires_as, polyline_path, positions_for,
    render_svg, text_units, truncate_label, DiagramInput, LaidWire, Point, Positions, Rect,
    Relation, Schema, Theme, WireEnds, WireStyle,
};
use serde::Deserialize;

#[derive(Deserialize)]
struct Wires {
    cards: Vec<Rect>,
    wires: Vec<WireEnds>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Case {
    seed: u32,
    flavor: String,
    schema: Schema,
    positions: Positions,
    svg_light: String,
    svg_dark: String,
    scattered: Positions,
    svg_scattered: String,
    wires: Wires,
    laid: Vec<LaidWire>,
    captions: Vec<Vec<String>>,
    paths: Vec<String>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Label {
    text: String,
    max_width: f64,
    advance: f64,
    units: usize,
    cut: String,
}

fn fixtures() -> PathBuf {
    std::env::var_os("ER_CHART_FIXTURES").map_or_else(
        || PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures"),
        PathBuf::from,
    )
}

fn cases() -> Vec<Case> {
    let mut paths: Vec<PathBuf> = fs::read_dir(fixtures())
        .expect("the fixtures directory")
        .map(|entry| entry.expect("a fixture").path())
        .filter(|path| {
            path.file_name()
                .and_then(|name| name.to_str())
                .is_some_and(|name| name.starts_with("case-"))
        })
        .collect();
    paths.sort();
    assert!(!paths.is_empty(), "no fixtures in {}", fixtures().display());
    paths
        .iter()
        .map(|path| {
            serde_json::from_str(&fs::read_to_string(path).expect("a readable fixture"))
                .expect("a fixture")
        })
        .collect()
}

fn input(schema: &Schema, positions: &Positions, theme: Theme) -> DiagramInput {
    DiagramInput {
        models: schema.models.clone(),
        relations: schema.relations.clone(),
        enums: schema.enums.clone(),
        note_prefixes: None,
        positions: Some(positions.clone()),
        theme,
        wire_style: WireStyle::Orthogonal,
    }
}

/// The first line two drawings differ on, so a failure names it rather than printing both whole.
fn first_difference(ours: &str, theirs: &str) -> Option<String> {
    if ours == theirs {
        return None;
    }
    let line = ours.lines().zip(theirs.lines()).position(|(a, b)| a != b);
    Some(match line {
        Some(line) => {
            let (a, b) =
                (ours.lines().nth(line).unwrap_or(""), theirs.lines().nth(line).unwrap_or(""));
            let at = a
                .bytes()
                .zip(b.bytes())
                .position(|(x, y)| x != y)
                .unwrap_or_else(|| a.len().min(b.len()));
            let from = (0..=at.saturating_sub(120))
                .rev()
                .find(|i| a.is_char_boundary(*i) && b.is_char_boundary(*i))
                .unwrap_or(0);
            let cut = |s: &str| s[from..].chars().take(300).collect::<String>();
            format!("line {line}, byte {at}:\n  ours:   {}\n  theirs: {}", cut(a), cut(b))
        }
        None => format!("{} lines against {}", ours.lines().count(), theirs.lines().count()),
    })
}

#[test]
fn draws_what_the_typescript_tools_draw() {
    let mut failures = Vec::new();
    for case in cases() {
        for (name, positions, theme, expected) in [
            ("light", &case.positions, Theme::Light, &case.svg_light),
            ("dark", &case.positions, Theme::Dark, &case.svg_dark),
            ("scattered", &case.scattered, Theme::Light, &case.svg_scattered),
        ] {
            let svg = render_svg(&input(&case.schema, positions, theme));
            if let Some(difference) = first_difference(&svg, expected) {
                failures.push(format!("case {} ({}) {name}: {difference}", case.seed, case.flavor));
            }
        }
    }
    assert!(failures.is_empty(), "{} drawings differ:\n{}", failures.len(), failures.join("\n"));
}

#[test]
fn lays_blocks_out_where_dagre_does() {
    let mut failures = Vec::new();
    for case in cases() {
        let positions = auto_layout(&case.schema);
        if positions != case.positions {
            let moved: Vec<String> = case
                .positions
                .iter()
                .filter(|(name, at)| positions.get(*name) != Some(at))
                .map(|(name, at)| format!("{name}: {:?} instead of {at:?}", positions.get(name)))
                .take(3)
                .collect();
            failures.push(format!(
                "case {} ({} blocks): {}",
                case.seed,
                case.positions.len(),
                moved.join("; ")
            ));
        }
        let order: Vec<&String> = positions.keys().collect();
        assert_eq!(order, case.positions.keys().collect::<Vec<_>>(), "case {}", case.seed);
    }
    assert!(failures.is_empty(), "{} layouts differ:\n{}", failures.len(), failures.join("\n"));
}

#[test]
fn lays_wires_out_the_same() {
    for case in cases() {
        let laid = layout_wires_as(&case.wires.wires, &case.wires.cards, WireStyle::Orthogonal);
        assert_eq!(laid.len(), case.laid.len(), "case {}", case.seed);
        for (index, (ours, theirs)) in laid.iter().zip(&case.laid).enumerate() {
            assert_eq!(ours, theirs, "case {} wire {index}", case.seed);
        }
    }
}

#[test]
fn captions_and_paths_read_the_same() {
    for case in cases() {
        let captions: Vec<Vec<String>> = case.schema.relations.iter().map(edge_caption).collect();
        assert_eq!(captions, case.captions, "case {}", case.seed);
        let paths: Vec<String> = case
            .wires
            .wires
            .iter()
            .map(|wire| {
                polyline_path(&[wire.source, Point::new(wire.target.x, wire.source.y), wire.target])
            })
            .collect();
        assert_eq!(paths, case.paths, "case {}", case.seed);
    }
}

#[test]
fn cuts_labels_the_same() {
    let labels: Vec<Label> = serde_json::from_str(
        &fs::read_to_string(fixtures().join("labels.json")).expect("labels.json"),
    )
    .expect("the labels");
    for label in labels {
        assert_eq!(text_units(&label.text), label.units, "{:?}", label.text);
        assert_eq!(
            truncate_label(&label.text, label.max_width, label.advance),
            label.cut,
            "{:?}",
            label.text
        );
    }
}

#[test]
fn a_relation_reads_either_tool_s_origin() {
    for origin in ["relations", "annotated", "declared"] {
        let relation: Relation = serde_json::from_str(&format!(
            r#"{{"origin":"{origin}","onDelete":null,"from":{{"model":"a","field":"id","cardinality":"one"}},"to":{{"model":"b","field":"id","cardinality":"many"}}}}"#
        ))
        .expect("a relation");
        assert_eq!(relation.origin, er_chart::RelationOrigin::Declared);
    }
}

#[test]
fn stored_positions_win_and_the_rest_are_laid_out() {
    for case in cases() {
        let laid = auto_layout(&case.schema);
        assert_eq!(positions_for(&case.schema, &Positions::new()), laid);
        assert_eq!(positions_for(&case.schema, &case.scattered), case.scattered);
        let Some((name, _)) = laid.first() else { continue };
        let mut stored = Positions::new();
        stored.insert(name.clone(), Point { x: 1.0, y: 2.0 });
        stored.insert("gone".to_owned(), Point::default());
        let mut expected = laid.clone();
        expected.insert(name.clone(), Point { x: 1.0, y: 2.0 });
        assert_eq!(positions_for(&case.schema, &stored), expected);
    }
}

#[test]
fn a_curved_wire_is_a_curve_between_two_level_stubs() {
    for case in cases() {
        let laid = layout_wires_as(&case.wires.wires, &case.wires.cards, WireStyle::Curved);
        for (wire, laid) in case.wires.wires.iter().zip(&laid) {
            assert_eq!(laid.caption.is_some(), !wire.caption.is_empty(), "case {}", case.seed);
            if wire.loops {
                assert_eq!(laid.path, None);
                continue;
            }
            let (first, last) = (laid.points[0], laid.points[laid.points.len() - 1]);
            assert_eq!((first, last), (wire.source, wire.target), "case {}", case.seed);
            // Level out of the card and level into it: the symbols at the ends stay upright.
            assert_eq!(laid.points[1].y, wire.source.y);
            assert_eq!(laid.points[laid.points.len() - 2].y, wire.target.y);
            let path = laid.path.as_deref().expect("a curve has a path of its own");
            assert!(path.starts_with('M') && path.contains('C'), "{path}");
        }
    }
    let at = |x: f64, y: f64| Point { x, y };
    let wire = WireEnds { source: at(0.0, 0.0), target: at(240.0, 100.0), ..WireEnds::default() };
    let laid = layout_wires_as(&[wire], &[], WireStyle::Curved);
    assert_eq!(laid[0].path.as_deref(), Some("M0 0L20 0C120 0 120 100 220 100L240 100"));
    // The wires along the grid carry no path of their own, so what they serialise to is unchanged.
    let (wires, cards) = case_wires();
    let along = layout_wires_as(&wires, &cards, WireStyle::Orthogonal);
    assert!(along.iter().all(|laid| laid.path.is_none()));
    // A curve is what a wire is when no style is asked for.
    assert_eq!(layout_wires(&wires, &cards), layout_wires_as(&wires, &cards, WireStyle::Curved));
}

/// The wires and cards of the first fixture.
fn case_wires() -> (Vec<WireEnds>, Vec<Rect>) {
    let case = cases().into_iter().next().expect("a fixture");
    (case.wires.wires, case.wires.cards)
}

#[test]
fn the_drawing_is_laid_out_in_the_style_it_is_asked_for() {
    let drawn = |case: &Case, wire_style| {
        render_svg(&DiagramInput {
            wire_style,
            ..input(&case.schema, &case.positions, Theme::Light)
        })
    };
    let case =
        cases().into_iter().find(|case| !case.schema.relations.is_empty()).expect("a relation");
    assert_eq!(drawn(&case, WireStyle::Orthogonal), case.svg_light);
    assert_ne!(drawn(&case, WireStyle::Curved), case.svg_light);
    assert_eq!(WireStyle::named(Some("curved")), Ok(WireStyle::Curved));
    assert_eq!(WireStyle::named(Some("orthogonal")), Ok(WireStyle::Orthogonal));
    assert_eq!(WireStyle::named(None), Ok(WireStyle::Curved));
    assert_eq!(WireStyle::default(), WireStyle::Curved);
    assert!(WireStyle::named(Some("wavy")).is_err());
}
