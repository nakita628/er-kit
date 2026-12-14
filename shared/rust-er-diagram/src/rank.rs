//! The ranked layout behind [`crate::auto_layout`]: the blocks in ranks left to right along their
//! edges, as `@dagrejs/dagre` 3 places them, so a schema is laid out the same by every tool.
//!
//! The engine is the dagre port of `d2-rs-dagre`, the one Rust port that follows dagre 3's cycle
//! breaking and ordering. It is kept behind this module so it can be swapped without touching
//! anything else.
use std::collections::HashSet;

use d2_rs_core::{Direction, Edge, Graph, LayoutOptions, Node, Size};
use d2_rs_dagre::{layout_with_options, DagreOptions};

use crate::types::Point;

/// What is laid out: the blocks by size, and the edges between them by index.
pub struct RankGraph {
    /// Each block's width and height.
    pub nodes: Vec<(f64, f64)>,
    /// Each edge, from one block to another, in the order they were declared.
    pub edges: Vec<(usize, usize)>,
    /// The room between two blocks of one rank.
    pub node_gap: f64,
    /// The room between two ranks.
    pub rank_gap: f64,
    /// The room around the whole layout.
    pub margin: f64,
}

// The engine snaps each block's corner to a whole number, where dagre leaves a block centred on a
// half. Laid out four times as large and divided back — exact, in binary — the halves survive.
const SCALE: f64 = 4.0;
// dagre's default room between two edges of one rank.
const EDGE_GAP: f64 = 20.0;

/// The centre of every block, in the order of the blocks. A graph the engine cannot lay out is
/// stacked in one rank rather than refused: a drawing with its blocks in a column is still one.
pub fn rank_layout(graph: &RankGraph) -> Vec<Point> {
    if graph.nodes.is_empty() {
        return Vec::new();
    }
    ranked(graph).unwrap_or_else(|| stacked(graph))
}

fn ranked(graph: &RankGraph) -> Option<Vec<Point>> {
    let mut engine = Graph::with_direction(Direction::Right);
    let ids: Vec<_> = graph
        .nodes
        .iter()
        .enumerate()
        .map(|(index, &(width, height))| {
            engine.add_node(Node::new(
                index.to_string(),
                Size { width: width * SCALE, height: height * SCALE },
            ))
        })
        .collect();
    let mut seen = HashSet::with_capacity(graph.edges.len());
    for &(from, to) in &graph.edges {
        if from != to && seen.insert((from, to)) {
            engine.add_edge(Edge { source: *ids.get(from)?, target: *ids.get(to)? });
        }
    }
    let options = DagreOptions {
        node_sep: graph.node_gap * SCALE,
        rank_sep: Some(graph.rank_gap * SCALE),
        edge_sep: EDGE_GAP * SCALE,
        ..Default::default()
    };
    let laid = layout_with_options(&engine, &LayoutOptions::default(), options).ok()?;
    // The margin is dagre's: the corner of the leftmost and of the topmost block sit on it.
    let (mut left, mut top) = (f64::INFINITY, f64::INFINITY);
    for id in &ids {
        let placed = laid.boxes.get(id)?;
        left = left.min(placed.origin.x);
        top = top.min(placed.origin.y);
    }
    ids.iter()
        .map(|id| {
            let placed = laid.boxes.get(id)?;
            Some(Point::new(
                (placed.origin.x - left + placed.size.width / 2.0) / SCALE + graph.margin,
                (placed.origin.y - top + placed.size.height / 2.0) / SCALE + graph.margin,
            ))
        })
        .collect()
}

fn stacked(graph: &RankGraph) -> Vec<Point> {
    let widest = graph.nodes.iter().fold(0.0_f64, |widest, &(width, _)| widest.max(width));
    let mut top = graph.margin;
    graph
        .nodes
        .iter()
        .map(|&(_, height)| {
            let centre = Point::new(graph.margin + widest / 2.0, top + height / 2.0);
            top += height + graph.node_gap;
            centre
        })
        .collect()
}
