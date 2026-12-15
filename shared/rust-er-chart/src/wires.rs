//! Everything between the cards, in the one pass the exported drawing and a canvas both make, so
//! the two agree: every wire routed round the cards, drawn apart from the wires it would run on
//! top of, and captioned.
use crate::caption::{caption_along, loop_room, place_captions, CaptionedEdge};
use crate::constants::EDGE_OFFSET;
use crate::path::curve_path;
use crate::route::{route_points, self_loop_points};
use crate::tracks::separate_routes;
use crate::types::{LaidWire, Point, Rect, Route, WireEnds, WireStyle};

fn route(wire: &WireEnds, obstacles: &[Rect]) -> Route {
    if wire.loops {
        self_loop_points(wire.source, wire.target)
    } else {
        route_points(wire.source, wire.target, obstacles)
    }
}

// How many stretches a curve is measured in: its `points` are their ends.
const CURVE_STEPS: usize = 16;
// How far a curve is pulled out of a card it has to turn back past, per root pixel it turns back
// by: a wire to a card on the left still leaves to the right, and comes round.
const CURVE_BACK: f64 = 6.25;

/// Where a curved wire runs, as its ends and the two points between them: a
/// stub out of the card it leaves and one into the card it meets, each long enough for the symbol
/// at that end.
fn stubs(source: Point, target: Point) -> [Point; 4] {
    [
        source,
        Point::new(source.x + EDGE_OFFSET, source.y),
        Point::new(target.x - EDGE_OFFSET, target.y),
        target,
    ]
}

/// A point of the cubic curve through four control points, at a share of its way.
fn cubic(control: &[Point; 4], share: f64) -> Point {
    let rest = 1.0 - share;
    let weights = [
        rest * rest * rest,
        3.0 * rest * rest * share,
        3.0 * rest * share * share,
        share * share * share,
    ];
    control.iter().zip(weights).fold(Point::default(), |sum, (point, weight)| {
        Point::new(sum.x + point.x * weight, sum.y + point.y * weight)
    })
}

/// One wire drawn as a curve, with its caption clear of the cards and of `taken`.
fn lay_curved(wire: &WireEnds, cards: &[Rect], taken: &[Rect]) -> LaidWire {
    let [source, leaves, arrives, target] = stubs(wire.source, wire.target);
    // Level out of one card and level into the other: the curve is pulled half the way across,
    // or, when it has to turn back, far enough out to come round.
    let across = arrives.x - leaves.x;
    let pull = if across >= 0.0 { across / 2.0 } else { CURVE_BACK * (-across).sqrt() };
    let bends = [Point::new(leaves.x + pull, leaves.y), Point::new(arrives.x - pull, arrives.y)];
    let control = [leaves, bends[0], bends[1], arrives];
    let mut points = Vec::with_capacity(CURVE_STEPS + 3);
    points.push(source);
    points.extend((0..=CURVE_STEPS).map(|step| cubic(&control, step as f64 / CURVE_STEPS as f64)));
    points.push(target);
    LaidWire {
        points,
        caption: caption_along(&wire.caption, |share| cubic(&control, share), cards, taken),
        path: Some(curve_path(source, leaves, bends, arrives, target)),
    }
}

/// The wires drawn as curves. Nothing is routed round anything: a wire may cross a card or
/// another wire, which is the price of reading at a glance which field meets which. A self
/// relation still loops, since a curve from a card back to itself has nowhere to go.
fn layout_curved(wires: &[WireEnds], cards: &[Rect]) -> Vec<LaidWire> {
    let mut taken: Vec<Rect> = Vec::with_capacity(wires.len());
    wires
        .iter()
        .map(|wire| {
            let laid = if wire.loops {
                let points = self_loop_points(wire.source, wire.target);
                let edge = CaptionedEdge { caption: &wire.caption, points: &points };
                let caption = place_captions(&[edge], cards).into_iter().next().flatten();
                LaidWire { points, caption, path: None }
            } else {
                lay_curved(wire, cards, &taken)
            };
            taken.extend(laid.caption);
            laid
        })
        .collect()
}

/// The wires laid out in the style they take when none is asked for, in the order they came in.
#[must_use]
pub fn layout_wires(wires: &[WireEnds], cards: &[Rect]) -> Vec<LaidWire> {
    layout_wires_as(wires, cards, WireStyle::default())
}

/// The wires laid out in a style, in the order they came in.
#[must_use]
pub fn layout_wires_as(wires: &[WireEnds], cards: &[Rect], style: WireStyle) -> Vec<LaidWire> {
    if style == WireStyle::Curved {
        return layout_curved(wires, cards);
    }
    // The caption of a self relation stands beside its loop, out in the gap by its card, and the
    // other wires of that gap go round it as round a card.
    let mut obstacles: Vec<Rect> = Vec::with_capacity(cards.len() + wires.len());
    obstacles.extend_from_slice(cards);
    obstacles.extend(
        wires
            .iter()
            .filter(|wire| wire.loops)
            .map(|wire| loop_room(&self_loop_points(wire.source, wire.target), &wire.caption)),
    );
    let separated =
        separate_routes(wires.iter().map(|wire| route(wire, &obstacles)).collect(), &obstacles);
    let edges: Vec<CaptionedEdge<'_>> = wires
        .iter()
        .zip(&separated)
        .map(|(wire, points)| CaptionedEdge { caption: &wire.caption, points })
        .collect();
    let captions = place_captions(&edges, cards);
    separated
        .into_iter()
        .zip(captions)
        .map(|(points, caption)| LaidWire { points, caption, path: None })
        .collect()
}
