//! What the router, the track spreader and the caption placer all ask of a box: whether another
//! meets it, what holds a few of them, and how much of a wire runs hidden inside them.
use crate::types::{Point, Rect};

/// The smallest box holding them all, grown by a margin.
pub fn around<I: IntoIterator<Item = Rect>>(boxes: I, margin: f64) -> Rect {
    let (mut left, mut top) = (f64::INFINITY, f64::INFINITY);
    let (mut right, mut bottom) = (f64::NEG_INFINITY, f64::NEG_INFINITY);
    for b in boxes {
        left = left.min(b.x);
        top = top.min(b.y);
        right = right.max(b.x + b.width);
        bottom = bottom.max(b.y + b.height);
    }
    let x = left - margin;
    let y = top - margin;
    Rect { x, y, width: right + margin - x, height: bottom + margin - y }
}

/// The box two points span: a line's worth of box between two ends.
#[inline]
#[must_use]
pub fn spanning(a: Point, b: Point) -> Rect {
    Rect { x: a.x.min(b.x), y: a.y.min(b.y), width: (b.x - a.x).abs(), height: (b.y - a.y).abs() }
}

/// The box grown by `by` on every side, or shrunk by it where `by` is below zero.
#[inline]
#[must_use]
pub fn grow(b: Rect, by: f64) -> Rect {
    Rect { x: b.x - by, y: b.y - by, width: b.width + by * 2.0, height: b.height + by * 2.0 }
}

/// Whether two boxes overlap; boxes that only touch do not meet.
#[inline]
#[must_use]
pub fn meets(a: &Rect, b: &Rect) -> bool {
    a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
}

/// How long a stretch of an axis-aligned segment runs inside a box.
#[inline]
fn inside_box(a: Point, b: Point, r: &Rect) -> f64 {
    // The segment is flat, so it is hidden only where the coordinate it does not travel along
    // falls within the box; along the one it does, the two spans simply overlap.
    if a.y == b.y {
        if a.y <= r.y || a.y >= r.y + r.height {
            return 0.0;
        }
        return (a.x.max(b.x).min(r.x + r.width) - a.x.min(b.x).max(r.x)).max(0.0);
    }
    if a.x <= r.x || a.x >= r.x + r.width {
        return 0.0;
    }
    (a.y.max(b.y).min(r.y + r.height) - a.y.min(b.y).max(r.y)).max(0.0)
}

/// How much of a route disappears behind the cards, and how long the route is.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct RouteCost {
    pub hidden: f64,
    pub length: f64,
}

/// How much of a route disappears behind the cards, and how long the route is.
#[must_use]
pub fn route_cost(points: &[Point], obstacles: &[Rect]) -> RouteCost {
    bounded_route_cost(points, obstacles, f64::INFINITY)
}

/// [`route_cost`], given up once more than `limit` of the route is hidden: the hidden length only
/// grows segment by segment, so such a route can never beat one hiding `limit`. A route given up on
/// reports `hidden: INFINITY`; any other sums exactly as [`route_cost`] does.
#[must_use]
pub fn bounded_route_cost(points: &[Point], obstacles: &[Rect], limit: f64) -> RouteCost {
    let mut cost = RouteCost { hidden: 0.0, length: 0.0 };
    for pair in points.windows(2) {
        let (a, b) = (pair[0], pair[1]);
        let mut inside = 0.0;
        for r in obstacles {
            inside += inside_box(a, b, r);
        }
        let hidden = cost.hidden + inside;
        if hidden > limit {
            return RouteCost { hidden: f64::INFINITY, length: cost.length };
        }
        cost = RouteCost { hidden, length: cost.length + (b.x - a.x).hypot(b.y - a.y) };
    }
    cost
}
