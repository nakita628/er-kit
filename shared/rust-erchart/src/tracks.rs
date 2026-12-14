//! How the wires that different relations would draw on top of each other are drawn apart: each
//! gets a track of its own, in the order that crosses least, and the wires that fork from one point
//! keep one track between them.
use crate::constants::{EDGE_OFFSET, GRID};
use crate::geometry::{grow, meets, route_cost};
use crate::types::{Point, Rect, Route};

// How far apart two wires are drawn where they would otherwise run on top of each other: half a
// step of the grid, so a channel down the middle of a gap and the tracks beside it stay on it.
const TRACK: f64 = GRID / 2.0;

/// A vertical segment of a route, from `points[index]` to `points[index + 1]`.
#[derive(Clone, Copy)]
struct Stretch {
    route: usize,
    index: usize,
    x: f64,
    from: f64,
    to: f64,
    /// Whether it turns in at one end and out at the other, so it can shift sideways.
    free: bool,
}

fn verticals(routes: &[Route]) -> Vec<Stretch> {
    let mut all = Vec::new();
    for (route, points) in routes.iter().enumerate() {
        for index in 0..points.len().saturating_sub(1) {
            let (a, b) = (points[index], points[index + 1]);
            if !(a.x == b.x && a.y != b.y) {
                continue;
            }
            let free = index > 0
                && index + 2 < points.len()
                && points[index - 1].y == a.y
                && points[index - 1].x != a.x
                && points[index + 2].y == b.y
                && points[index + 2].x != b.x;
            all.push(Stretch { route, index, x: a.x, from: a.y.min(b.y), to: a.y.max(b.y), free });
        }
    }
    all
}

/// The items in groups, each the items reachable from one another by `linked`. A group an item
/// joins moves behind the groups it leaves apart, so the order they come out in is the order the
/// TypeScript tools draw them in.
fn components<T: Copy>(items: &[T], linked: impl Fn(&T, &T) -> bool) -> Vec<Vec<T>> {
    let mut groups: Vec<Vec<T>> = Vec::new();
    for item in items {
        let mut merged: Vec<T> = Vec::new();
        let mut apart = Vec::with_capacity(groups.len() + 1);
        for group in groups {
            if group.iter().any(|other| linked(item, other)) {
                if merged.is_empty() {
                    merged = group;
                } else {
                    merged.extend(group);
                }
            } else {
                apart.push(group);
            }
        }
        merged.push(*item);
        apart.push(merged);
        groups = apart;
    }
    groups
}

#[inline]
fn sign(value: f64) -> i8 {
    if value > 0.0 {
        1
    } else if value < 0.0 {
        -1
    } else {
        0
    }
}

/// How many times the stretches of `left` and `right` cross when `left` is drawn to the left: a
/// wire leaving `left` towards the right crosses every stretch of `right` it passes, and one
/// leaving `right` towards the left every stretch of `left`.
fn crossings(routes: &[Route], left: &[Stretch], right: &[Stretch]) -> i64 {
    let count = |bundle: &[Stretch], side: i8, other: &[Stretch]| -> i64 {
        let mut passes = 0;
        for stretch in bundle {
            let points = &routes[stretch.route];
            let ends = [
                stretch.index.checked_sub(1).and_then(|at| points.get(at)),
                points.get(stretch.index + 2),
            ];
            for end in ends.into_iter().flatten() {
                if sign(end.x - stretch.x) == side
                    && other.iter().any(|across| across.from < end.y && end.y < across.to)
                {
                    passes += 1;
                }
            }
        }
        passes
    };
    count(left, 1, right) + count(right, -1, left)
}

/// The bundles in the order that crosses least, each put where it adds the fewest crossings.
fn least_crossing(routes: &[Route], bundles: Vec<Vec<Stretch>>) -> Vec<Vec<Stretch>> {
    let mut order: Vec<Vec<Stretch>> = Vec::with_capacity(bundles.len());
    for bundle in bundles {
        // The bundles already in order cross one another the same however this one is put among
        // them, so a place is judged by what it adds: the crossings with each bundle it is drawn to
        // the right of, and with each it is drawn to the left of. Each pair is counted once.
        //
        // Put first, it is drawn to the left of them all; each step right trades the crossings with
        // the bundle it passes as its left neighbour for those as its right. Of equal places the
        // leftmost is kept.
        let left_of: Vec<i64> =
            order.iter().map(|other| crossings(routes, &bundle, other)).collect();
        let first: i64 = left_of.iter().sum();
        let (mut added, mut least, mut at) = (first, first, 0);
        for (index, other) in order.iter().enumerate() {
            added += crossings(routes, other, &bundle) - left_of[index];
            if added < least {
                least = added;
                at = index + 1;
            }
        }
        order.insert(at, bundle);
    }
    order
}

/// The part of a stretch's route that moves with it: the stretch at `x`, and the wires in and out.
#[inline]
const fn turned(points: &[Point], index: usize, x: f64) -> [Point; 4] {
    [
        points[index - 1],
        Point::new(x, points[index].y),
        Point::new(x, points[index + 1].y),
        points[index + 2],
    ]
}

/// What it costs to move a stretch to `x`: how much of what moves with it then runs too near a card
/// or a wire that cannot move. A move that turns a wire into or out of the stretch back on itself,
/// or leaves an end symbol less than its room, is not made at all.
fn shift_cost(points: &[Point], stretch: &Stretch, x: f64, near: &[Rect]) -> f64 {
    let keeps = [stretch.index - 1, stretch.index + 2].into_iter().all(|at| {
        let end = points[at];
        let room = if at == 0 || at == points.len() - 1 { EDGE_OFFSET } else { 0.0 };
        sign(end.x - x) == sign(end.x - stretch.x) && (end.x - x).abs() >= room
    });
    if keeps {
        route_cost(&turned(points, stretch.index, x), near).hidden
    } else {
        f64::INFINITY
    }
}

/// Draws apart the vertical stretches that would run on top of, or too close to, one another:
/// each group of them gets a track of its own, `TRACK` apart, in the order that crosses least.
/// Edges that leave from the same point, or arrive at the same point, are one wire forking and
/// keep one track between them. Returns whether anything moved.
fn spread_vertical(routes: &mut [Route], cards: &[Rect]) -> bool {
    let all = verticals(routes);
    let free: Vec<Stretch> = all.iter().filter(|stretch| stretch.free).copied().collect();
    if free.is_empty() {
        return false;
    }
    // What a stretch keeps its distance from: half a track from the cards, and a whole one from the
    // wires of other routes that cannot move out of its way, as far as from a track beside it.
    let obstacles: Vec<(Option<usize>, Rect)> = cards
        .iter()
        .map(|card| (None, grow(*card, TRACK / 2.0)))
        .chain(all.iter().filter(|stretch| !stretch.free).map(|stretch| {
            (
                Some(stretch.route),
                Rect {
                    x: stretch.x - TRACK,
                    y: stretch.from,
                    width: TRACK * 2.0,
                    height: stretch.to - stretch.from,
                },
            )
        }))
        .collect();
    let groups =
        components(&free, |a, b| (a.x - b.x).abs() < TRACK && a.from < b.to && b.from < a.to);
    let mut moves: Vec<(Stretch, f64)> = Vec::new();
    {
        let routes: &[Route] = routes;
        let mut near: Vec<(Option<usize>, Rect)> = Vec::new();
        let mut near_others: Vec<(usize, Vec<Rect>)> = Vec::new();
        for group in groups {
            let mut bundles = components(&group, |a, b| {
                let (one, other) = (&routes[a.route], &routes[b.route]);
                a.x == b.x && (one.first() == other.first() || one.last() == other.last())
            });
            bundles.sort_by(|a, b| a[0].x.total_cmp(&b[0].x));
            let order = least_crossing(routes, bundles);
            // Every edge comes into its target from the left, and the stretch between its track and
            // the target is where its caption goes, so the tracks are laid out rightwards from the
            // leftmost stretch rather than either side of them. They slide over together, half a
            // track at a time, where that keeps them clearer of the cards and the wires that cannot
            // move: a turn just outside a card has no room to move towards it.
            let first = group.iter().fold(f64::INFINITY, |least, stretch| least.min(stretch.x));
            let slides: Vec<f64> = (0..=order.len() * 2)
                .map(|step| {
                    let half = step.div_ceil(2) as f64;
                    (half * if step.is_multiple_of(2) { -TRACK } else { TRACK }) / 2.0
                })
                .collect();
            let track = |index: usize, slide: f64| first + index as f64 * TRACK + slide;
            // Whatever layout is taken, what moves stays within the wires into and out of the group
            // and the tracks it can be given, so only what lies near those can make one cost more.
            let (mut min_x, mut max_x) = (f64::INFINITY, f64::NEG_INFINITY);
            let (mut min_y, mut max_y) = (f64::INFINITY, f64::NEG_INFINITY);
            for stretch in &group {
                for point in turned(&routes[stretch.route], stretch.index, stretch.x) {
                    min_x = min_x.min(point.x);
                    max_x = max_x.max(point.x);
                    min_y = min_y.min(point.y);
                    max_y = max_y.max(point.y);
                }
            }
            for &slide in &slides {
                for index in 0..order.len() {
                    let x = track(index, slide);
                    min_x = min_x.min(x);
                    max_x = max_x.max(x);
                }
            }
            let reach = Rect {
                x: min_x - TRACK,
                y: min_y - TRACK,
                width: max_x - min_x + TRACK * 2.0,
                height: max_y - min_y + TRACK * 2.0,
            };
            near.clear();
            near.extend(obstacles.iter().filter(|(_, rect)| meets(&reach, rect)).copied());
            // What each route keeps its distance from: everything near but its own stretches, read
            // once per route rather than for every stretch of every layout.
            near_others.clear();
            for stretch in &group {
                if !near_others.iter().any(|(route, _)| *route == stretch.route) {
                    near_others.push((
                        stretch.route,
                        near.iter()
                            .filter(|(route, _)| *route != Some(stretch.route))
                            .map(|(_, rect)| *rect)
                            .collect(),
                    ));
                }
            }
            let cost = |bundle: &[Stretch], x: f64| -> f64 {
                let mut sum = 0.0;
                for stretch in bundle {
                    let others = near_others
                        .iter()
                        .find(|(route, _)| *route == stretch.route)
                        .map_or(&[][..], |(_, rects)| rects.as_slice());
                    sum += shift_cost(&routes[stretch.route], stretch, x, others);
                }
                sum
            };
            // The cost of each bundle under each layout, kept: the layout taken is judged by it
            // again.
            let mut taken_costs: Vec<f64> = Vec::new();
            let mut taken_slide = 0.0;
            let mut least = f64::INFINITY;
            let mut costs: Vec<f64> = Vec::with_capacity(order.len());
            for (step, &slide) in slides.iter().enumerate() {
                costs.clear();
                let mut total = 0.0;
                for (index, bundle) in order.iter().enumerate() {
                    let one = cost(bundle, track(index, slide));
                    total += one;
                    costs.push(one);
                }
                // Of equal layouts the first is taken, and the first of all when none suits.
                if step == 0 || total < least {
                    least = total;
                    taken_slide = slide;
                    std::mem::swap(&mut taken_costs, &mut costs);
                }
            }
            // Where no layout suits them all, a bundle that cannot take its track keeps its place.
            for (index, bundle) in order.iter().enumerate() {
                if taken_costs[index].is_finite() {
                    let x = track(index, taken_slide);
                    moves.extend(bundle.iter().map(|stretch| (*stretch, x)));
                }
            }
        }
    }
    let mut moved = false;
    for (stretch, x) in moves {
        let points = &mut routes[stretch.route];
        for at in [stretch.index, stretch.index + 1] {
            if points[at].x != x {
                points[at].x = x;
                moved = true;
            }
        }
    }
    moved
}

fn transpose(routes: &mut [Route]) {
    for points in routes {
        for point in points {
            std::mem::swap(&mut point.x, &mut point.y);
        }
    }
}

/// The routes with the stretches that different edges would draw on top of each other moved apart,
/// down the canvas first and then across it, so every wire can be followed on its own.
#[must_use]
pub fn separate_routes(mut routes: Vec<Route>, cards: &[Rect]) -> Vec<Route> {
    let across: Vec<Rect> = cards
        .iter()
        .map(|card| Rect { x: card.y, y: card.x, width: card.height, height: card.width })
        .collect();
    // A stretch moved onto its track can land beside one that was not in its group, so the passes
    // run again on what they drew until they move nothing — no more often than there are routes,
    // each pass having settled at least one of them.
    let mut passes = routes.len();
    loop {
        let down = spread_vertical(&mut routes, cards);
        transpose(&mut routes);
        let over = spread_vertical(&mut routes, &across);
        transpose(&mut routes);
        if !(down || over) || passes <= 1 {
            return routes;
        }
        passes -= 1;
    }
}
