//! How long the core takes over the fixtures: `cargo bench -p er-chart`. No harness and no
//! dependency — a number to watch when the routing or the rendering is touched, not a statistic.
#![allow(clippy::print_stdout, reason = "a benchmark reports to the terminal")]

use std::fs;
use std::hint::black_box;
use std::path::PathBuf;
use std::time::Instant;

use er_chart::{
    auto_layout, layout_wires_as, render_svg, DiagramInput, Positions, Rect, Schema, WireEnds,
    WireStyle,
};
use serde::Deserialize;

#[derive(Deserialize)]
struct Wires {
    cards: Vec<Rect>,
    wires: Vec<WireEnds>,
}

#[derive(Deserialize)]
struct Case {
    schema: Schema,
    positions: Positions,
    wires: Wires,
}

fn time(label: &str, rounds: u32, mut run: impl FnMut()) {
    run();
    let start = Instant::now();
    for _ in 0..rounds {
        run();
    }
    let each = start.elapsed().as_secs_f64() * 1000.0 / f64::from(rounds);
    println!("{label:<32} {each:>9.3} ms");
}

fn main() {
    let dir = std::env::var_os("ER_CHART_FIXTURES").map_or_else(
        || PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures"),
        PathBuf::from,
    );
    let mut paths: Vec<PathBuf> = fs::read_dir(&dir)
        .into_iter()
        .flatten()
        .flatten()
        .map(|entry| entry.path())
        .filter(|path| {
            path.file_name()
                .and_then(|name| name.to_str())
                .is_some_and(|name| name.starts_with("case-"))
        })
        .collect();
    paths.sort();
    let cases: Vec<Case> = paths
        .iter()
        .filter_map(|path| serde_json::from_str(&fs::read_to_string(path).ok()?).ok())
        .collect();
    let inputs: Vec<DiagramInput> = cases
        .iter()
        .map(|case| DiagramInput {
            models: case.schema.models.clone(),
            relations: case.schema.relations.clone(),
            enums: case.schema.enums.clone(),
            positions: Some(case.positions.clone()),
            ..DiagramInput::default()
        })
        .collect();
    println!("{} schemas from {}", cases.len(), dir.display());
    time("auto_layout", 20, || {
        for case in &cases {
            black_box(auto_layout(black_box(&case.schema)));
        }
    });
    time("layout_wires", 20, || {
        for case in &cases {
            let wires = black_box(&case.wires.wires);
            black_box(layout_wires_as(wires, &case.wires.cards, WireStyle::Orthogonal));
        }
    });
    time("render_svg (placed)", 20, || {
        for input in &inputs {
            black_box(render_svg(black_box(input)));
        }
    });
}
