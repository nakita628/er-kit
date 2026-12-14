//! Where a relation's wire runs between two cards: straight across the gap when nothing is in the
//! way, round the cards when something is, and in a loop off the right of a card that refers to
//! itself. Shared by the exported drawing and a canvas, so the two agree.
use crate::constants::{EDGE_OFFSET, GRID, NODE_ROW_HEIGHT, SELF_LOOP_GAP};
use crate::geometry::{around, bounded_route_cost, grow, meets, route_cost};
use crate::types::{Point, Rect, Route};

/// An edge that crosses the gap in a channel down the canvas at `x`.
fn through_channel(source: Point, target: Point, x: f64) -> [Point; 6] {
    [
        source,
        Point::new(source.x + EDGE_OFFSET, source.y),
        Point::new(x, source.y),
        Point::new(x, target.y),
        Point::new(target.x - EDGE_OFFSET, target.y),
        target,
    ]
}

/// An edge that leaves its models first, crosses along a lane across the canvas at `y`, and comes
/// down to its target in a channel at `x`.
fn along_lane(source: Point, target: Point, y: f64, x: f64) -> [Point; 6] {
    [
        source,
        Point::new(source.x + EDGE_OFFSET, source.y),
        Point::new(source.x + EDGE_OFFSET, y),
        Point::new(x, y),
        Point::new(x, target.y),
        target,
    ]
}

/// The corners of an edge from a source on the right of a node to a target on the left of another.
fn smooth_step_points(source: Point, target: Point) -> [Point; 6] {
    let center = Point::new((source.x + target.x) / 2.0, (source.y + target.y) / 2.0);
    // The channel runs a step of the grid past the end of the source's stub, and leaves the rest of
    // the gap to the captions in front of the target; a gap too narrow for that is crossed in its
    // middle. A target to the left of its source has no channel to cross in, so the edge doubles
    // back along a lane instead.
    if source.x + EDGE_OFFSET < target.x - EDGE_OFFSET {
        through_channel(source, target, (source.x + EDGE_OFFSET + GRID).min(center.x))
    } else {
        along_lane(source, target, center.y, target.x - EDGE_OFFSET)
    }
}

// A route is nudged aside by this much so it clears the card it was running through.
const CLEARANCE: f64 = EDGE_OFFSET;
// The cards are shrunk before a route is scored against them: an edge ends on a card's border,
// and touching one there is what it is meant to do.
const CARD_INSET: f64 = 2.0;

fn push_unique(values: &mut Vec<f64>, value: f64) {
    if !values.contains(&value) {
        values.push(value);
    }
}

/// The corners of an edge, routed around the cards it would otherwise vanish behind: the plain
/// smoothstep is kept whenever it is already in the clear, and only a blocked one looks for
/// another channel down the canvas or another lane across it.
#[must_use]
pub fn route_points(source: Point, target: Point, cards: &[Rect]) -> Route {
    let direct = smooth_step_points(source, target);
    let corridor = Rect {
        x: source.x.min(target.x) - EDGE_OFFSET,
        y: source.y.min(target.y) - EDGE_OFFSET,
        width: (target.x - source.x).abs() + EDGE_OFFSET * 2.0,
        height: (target.y - source.y).abs() + EDGE_OFFSET * 2.0,
    };
    // The plain route stays in the corridor between the two ends, so only a card that reaches into
    // it can be in the way.
    let in_the_way: Vec<Rect> =
        cards.iter().filter(|card| meets(&corridor, card)).copied().collect();
    if in_the_way.is_empty() {
        return direct.to_vec();
    }
    // A card's inset lies within it, so only the cards in the way can have an inset in the way too.
    let blocking: Vec<Rect> = in_the_way
        .iter()
        .map(|card| grow(*card, -CARD_INSET))
        .filter(|inset| meets(&corridor, inset))
        .collect();
    if route_cost(&direct, &blocking).hidden == 0.0 {
        return direct.to_vec();
    }
    // Only those cards suggest a way round, and every way round runs no further than a clearance
    // past them, so what lies beyond has no say in which one is taken.
    let reach = around(std::iter::once(corridor).chain(in_the_way.iter().copied()), CLEARANCE);
    let nearby: Vec<Rect> = cards
        .iter()
        .map(|card| grow(*card, -CARD_INSET))
        .filter(|inset| meets(&reach, inset))
        .collect();
    let in_range = |x: f64| x > source.x + EDGE_OFFSET && x < target.x - EDGE_OFFSET;
    // A lane or channel shared by cards side by side gives the same route more than once; only its
    // first is scored, and of two equal routes the first is kept anyway.
    let mut channels = Vec::with_capacity(in_the_way.len() * 2);
    let mut lanes = Vec::with_capacity(in_the_way.len() * 2);
    let mut past = Vec::with_capacity(in_the_way.len());
    let mut before = Vec::with_capacity(in_the_way.len());
    for card in &in_the_way {
        let (left, right) = (card.x - CLEARANCE, card.x + card.width + CLEARANCE);
        if in_range(left) {
            push_unique(&mut channels, left);
            before.push(left);
        }
        if in_range(right) {
            push_unique(&mut channels, right);
            past.push(right);
        }
        push_unique(&mut lanes, card.y - CLEARANCE);
        push_unique(&mut lanes, card.y + card.height + CLEARANCE);
    }
    // Where a lane comes down: just past the last card it clears first, then in front of one, and
    // right in front of the target last. They cost the same, and of two equal routes the first is
    // kept, so the edge comes down as soon as it is past what is in its way and keeps a stretch
    // into its target that no other edge on the lane shares — where its caption can say which edge
    // it is.
    past.sort_by(|a, b| b.total_cmp(a));
    before.sort_by(|a, b| b.total_cmp(a));
    let mut descents = Vec::with_capacity(past.len() + before.len() + 1);
    for x in past.into_iter().chain(before).chain(std::iter::once(target.x - EDGE_OFFSET)) {
        push_unique(&mut descents, x);
    }
    let mut best = direct;
    let mut best_cost = route_cost(&direct, &nearby);
    let mut consider = |points: [Point; 6]| {
        // A route hiding more than the best so far is given up on before it is fully scored.
        let cost = bounded_route_cost(&points, &nearby, best_cost.hidden);
        if cost.hidden < best_cost.hidden
            || (cost.hidden == best_cost.hidden && cost.length < best_cost.length)
        {
            best = points;
            best_cost = cost;
        }
    };
    for &x in &channels {
        consider(through_channel(source, target, x));
    }
    for &y in &lanes {
        for &x in &descents {
            consider(along_lane(source, target, y, x));
        }
    }
    best.to_vec()
}

/// The corners of a relation that returns to the node it started from, looped off its right side.
/// Two ends of the same row would flatten the loop into an invisible line, so they are pulled a
/// row apart — a self many-to-many hangs both of its ends off the header.
#[must_use]
pub fn self_loop_points(source: Point, target: Point) -> Route {
    let flat = (target.y - source.y).abs() < NODE_ROW_HEIGHT / 2.0;
    let end = Point::new(target.x, if flat { source.y + NODE_ROW_HEIGHT } else { target.y });
    let turn = source.x + SELF_LOOP_GAP;
    vec![source, Point::new(turn, source.y), Point::new(turn, end.y), end]
}
