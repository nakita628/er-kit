//! Where the caption of a relation stands: beside its loop for a self relation, in a column in
//! front of the card its wire comes into for the rest, and wherever is clearest for the few no
//! column holds. Shared by the exported drawing and a canvas, so the two agree.
use indexmap::IndexMap;

use crate::constants::{
    EDGE_LABEL_FONT_SIZE, EDGE_LABEL_LINE_HEIGHT, EDGE_LABEL_PADDING, EDGE_OFFSET, MONO_ADVANCE,
};
use crate::geometry::{around, grow, meets, spanning};
use crate::text::text_units;
use crate::types::{Point, Rect};

// The room either side of the widest line of a caption, inside its chip.
const EDGE_LABEL_PADDING_X: f64 = 5.0;
// The room a caption keeps between itself and the wire it labels when it sits beside one.
const CAPTION_GAP: f64 = 6.0;

fn caption_width(caption: &[String]) -> f64 {
    // A relation may be named in any language, so the chip is measured the way a card measures a
    // name, or a caption in Japanese draws half again as wide as its box.
    caption.iter().fold(f64::NEG_INFINITY, |widest, line| {
        widest.max(text_units(line) as f64 * EDGE_LABEL_FONT_SIZE * MONO_ADVANCE)
    }) + EDGE_LABEL_PADDING_X * 2.0
}

fn caption_height(caption: &[String]) -> f64 {
    caption.len() as f64 * EDGE_LABEL_LINE_HEIGHT + EDGE_LABEL_PADDING
}

/// A chip of the given size centred on `center`.
#[inline]
fn caption_box(width: f64, height: f64, center: Point) -> Rect {
    Rect { x: center.x - width / 2.0, y: center.y - height / 2.0, width, height }
}

/// How far two boxes lie apart, zero once they touch.
#[inline]
fn box_gap(a: &Rect, b: &Rect) -> f64 {
    let x = (b.x - (a.x + a.width)).max(a.x - (b.x + b.width)).max(0.0);
    let y = (b.y - (a.y + a.height)).max(a.y - (b.y + b.height)).max(0.0);
    x.hypot(y)
}

/// How much of two boxes cover each other, counting the breathing room around them.
#[inline]
fn overlap_area(a: &Rect, b: &Rect, margin: f64) -> f64 {
    let width = (a.x + a.width).min(b.x + b.width + margin) - a.x.max(b.x - margin);
    let height = (a.y + a.height).min(b.y + b.height + margin) - a.y.max(b.y - margin);
    if width > 0.0 && height > 0.0 {
        width * height
    } else {
        0.0
    }
}

// A horizontal stretch has to be long enough to write along; a vertical one only has to be long
// enough to stand a chip next to, and the vertical of a self relation between neighbouring rows
// is one row tall. Below these, a segment is a corner rather than somewhere a caption can live.
const ALONG_WIRE: f64 = 24.0;
const BESIDE_WIRE: f64 = 12.0;
// How far inside the chip the wire runs when the chip hangs off to one side instead of straddling
// the wire in the middle. Far enough in to read as "this line", near enough the edge to leave the
// chip somewhere else to be.
const EDGE_INSET: f64 = 12.0;

// Where along a segment a caption may sit: the middle first, then outwards a twentieth of the
// segment at a time, to a tenth of it from either end. A chip whose middle is taken slides along
// its own wire rather than stepping off it, which is what keeps it on the line it names — the
// offsets below are the last resort, not this.
const CAPTION_STEP: f64 = 1.0 / 20.0;
const CAPTION_STOP_COUNT: usize = 17;

fn caption_stop(index: usize) -> f64 {
    let step = index.div_ceil(2) as f64 * CAPTION_STEP;
    1.0 / 2.0 + if index.is_multiple_of(2) { -step } else { step }
}

/// A stretch of a wire a caption may sit on or beside, and how far off it the caption may stand.
struct Segment {
    a: Point,
    b: Point,
    vertical: bool,
    length: f64,
}

// Where a caption may sit: along the segments of its own edge, the vertical ones first — they are
// the part of a smoothstep edge that belongs to it alone, so the labels of a shared bus fan out.
// Off the wire counts too — beside a vertical stretch for a label too wide to straddle it, above
// or below a horizontal one — which is what a caption needs where several edges run the same
// corridor and every spot on the wire is already somebody's.
fn caption_segments(points: &[Point]) -> Vec<Segment> {
    let mut segments: Vec<Segment> = points
        .windows(2)
        .map(|pair| {
            let (a, b) = (pair[0], pair[1]);
            Segment { a, b, vertical: a.x == b.x, length: (b.x - a.x).hypot(b.y - a.y) }
        })
        .filter(|segment| segment.length > if segment.vertical { BESIDE_WIRE } else { ALONG_WIRE })
        .collect();
    segments.sort_by(|a, b| b.vertical.cmp(&a.vertical).then(b.length.total_cmp(&a.length)));
    segments
}

/// How far off the wire a spot sits, across a vertical stretch and along a horizontal one.
fn caption_offsets(width: f64, height: f64) -> (Vec<f64>, Vec<f64>) {
    let beside = width / 2.0 + CAPTION_GAP;
    let clear = height / 2.0 + CAPTION_GAP;
    // Two rings out from the wire, not one: in a corridor where several edges run together the
    // first ring is still inside the bus, and a label with nowhere clear to go settles among wires
    // it does not name. The second ring clears a whole chip's width, which is enough to leave it.
    let rings = [0.0, height + CAPTION_GAP];
    // Zero comes first in both: a chip written on its own wire says which relation it names
    // without the reader having to guess. Then hanging the chip off to one side with the wire
    // still under it, near its edge rather than its middle; the rings are what it falls back to
    // when the wire is somewhere it cannot sit.
    let mut across = vec![0.0];
    let mut along = vec![0.0];
    let hug = width / 2.0 - EDGE_INSET;
    if hug > EDGE_INSET {
        across.extend([hug, -hug]);
    }
    let hug = height / 2.0 - EDGE_INSET;
    if hug > EDGE_INSET {
        along.extend([hug, -hug]);
    }
    for ring in rings {
        across.extend([beside + ring, -beside - ring]);
        along.extend([-clear - ring, clear + ring]);
    }
    (across, along)
}

/// Where the caption of a self relation stands: on its loop, halfway down, hung out into the gap
/// the loop reaches into with the wire just inside its near edge, so it names the loop and covers
/// nothing of the card.
fn loop_caption_box(points: &[Point], caption: &[String]) -> Rect {
    let top = points.get(1).copied().unwrap_or_default();
    let bottom = points.get(2).copied().unwrap_or(top);
    let height = caption_height(caption);
    Rect {
        x: top.x - EDGE_INSET,
        y: (top.y + bottom.y) / 2.0 - height / 2.0,
        width: caption_width(caption),
        height,
    }
}

/// What a self relation takes of the gap beside its card: the loop and the caption on it, from the
/// card's edge out. The other wires of the gap are routed round it as round a card — neither
/// through the loop nor under its caption, nor in a sliver between the card and either.
#[must_use]
pub fn loop_room(points: &[Point], caption: &[String]) -> Rect {
    around(
        std::iter::once(loop_caption_box(points, caption))
            .chain(points.iter().map(|point| spanning(*point, *point))),
        0.0,
    )
}

// Where along a curved wire its caption is tried, the middle first.
const ALONG_CURVE: [f64; 5] = [0.5, 0.38, 0.62, 0.26, 0.74];

/// The caption of a curved wire: centred on the wire, at the middle unless a
/// card or a caption already placed (`taken`) is in the way there and a place further along is
/// clear. `along` says where the wire is at a share of its way, 0 to 1. None for a wire that says
/// nothing.
#[must_use]
pub fn caption_along(
    caption: &[String],
    along: impl Fn(f64) -> Point,
    cards: &[Rect],
    taken: &[Rect],
) -> Option<Rect> {
    if caption.is_empty() {
        return None;
    }
    let (width, height) = (caption_width(caption), caption_height(caption));
    let at = |share: f64| caption_box(width, height, along(share));
    let clear = |chip: &Rect| !cards.iter().chain(taken).any(|other| meets(chip, other));
    ALONG_CURVE.iter().map(|share| at(*share)).find(clear).or_else(|| Some(at(0.5)))
}

fn midpoint(points: &[Point]) -> Point {
    let first = points.first().copied().unwrap_or_default();
    let last = points.last().copied().unwrap_or_default();
    Point::new((first.x + last.x) / 2.0, (first.y + last.y) / 2.0)
}

/// An edge to caption: what it says, and the corners its wire turns at.
#[derive(Clone, Copy, Debug)]
pub struct CaptionedEdge<'a> {
    pub caption: &'a [String],
    pub points: &'a [Point],
}

/// A stretch of an edge's wire as a thin box, with the edge it belongs to.
struct Wire {
    edge: usize,
    rect: Rect,
}

struct Placed {
    edge: usize,
    rect: Rect,
}

// The breathing room a chip keeps from a model and from another chip: a chip that only touches
// one still reads as crowding it.
const CARD_MARGIN: f64 = 4.0;
const CAPTION_MARGIN: f64 = 2.0;
// A wire as a box: a pixel either side of its line, about the width it is drawn at.
const WIRE_HALF_WIDTH: f64 = 1.0;
// What a pixel of a model costs a caption that covers it. A row buried under a chip is the one
// thing the reader loses outright — the chip still reads, the field under it does not — so this
// outweighs sitting off the wire, which only costs the reader a moment's tracing.
const CARD_CLASH: f64 = 3.0;
// How much worse it is to cover a caption already placed than to cover a model: two labels on top
// of each other read as neither, while a chip over a model still reads as itself.
const CAPTION_CLASH: f64 = 4.0;
// A caption that straddles another edge's wire hides the relation that one names, so a pixel of it
// costs more than a pixel of a model. Its own wire is free: sitting on the edge it names is what
// the chip is for.
const WIRE_CLASH: f64 = 5.0;
// The clearance a caption keeps from somebody else's wire, and what a pixel of it costs. Without
// them a wire is a box one or two pixels wide, grazing one costs almost nothing, and every label
// of a bus settles in the middle of it a few pixels from four other wires — near everything, and
// therefore naming nothing.
const WIRE_CLEARANCE: f64 = 10.0;
const WIRE_CROWDING: f64 = 0.25;
// What a pixel of distance from its own wire costs, per pixel of the chip's width — so the term
// is an area, like the rest of the cost.
const OFF_WIRE: f64 = 1.0;

/// The segments of every edge as thin boxes, each with the edge it belongs to: a caption is meant
/// to sit on its own edge, so what it has to stay off is everybody else's.
fn wire_boxes(edges: &[CaptionedEdge<'_>]) -> Vec<Wire> {
    let mut wires = Vec::with_capacity(edges.iter().map(|edge| edge.points.len()).sum());
    for (edge, captioned) in edges.iter().enumerate() {
        for pair in captioned.points.windows(2) {
            wires.push(Wire { edge, rect: grow(spanning(pair[0], pair[1]), WIRE_HALF_WIDTH) });
        }
    }
    wires
}

/// The captions that stand in columns in front of the cards their edges come into. Each sits on the
/// stretch into its target, centred on that wire and flush right a gap short of the end symbol, so
/// the captions of a rank line up down its left edge. Two rows are nearer each other than a chip
/// is tall, but never nearer than half of it, so where the caption of the row above is in the way
/// a caption stands just left of it, and every caption stays on its own wire. One that would then
/// reach back past its own track, or cover a model or another edge's wire, is left to the search
/// in `place_captions`.
fn in_columns(
    edges: &[CaptionedEdge<'_>],
    wires: &[Wire],
    cards: &[Rect],
    taken: &[Placed],
) -> Vec<Placed> {
    struct Entering {
        edge: usize,
        turn: Point,
        end: Point,
    }
    let mut ranks: IndexMap<u64, Vec<Entering>> = IndexMap::new();
    for (edge, captioned) in edges.iter().enumerate() {
        let Some(&end) = captioned.points.last() else { continue };
        if captioned.caption.is_empty() {
            continue;
        }
        // Where the straight run into the target starts: the corner after the last point off its
        // line.
        let after =
            captioned.points.iter().rposition(|point| point.y != end.y).map_or(0, |at| at + 1);
        let Some(&turn) = captioned.points.get(after) else { continue };
        if turn.x < end.x {
            // Adding zero folds -0 into 0: one rank, as a map keyed by number has it.
            ranks.entry((end.x + 0.0).to_bits()).or_default().push(Entering { edge, turn, end });
        }
    }
    let mut placed = Vec::new();
    for (_, mut rank) in ranks {
        rank.sort_by(|a, b| a.end.y.total_cmp(&b.end.y));
        let rank_start = placed.len();
        for Entering { edge, turn, end } in rank {
            let caption = edges[edge].caption;
            let width = caption_width(caption);
            let height = caption_height(caption);
            // Flush right a gap short of the end symbol, or else just left of the caption it would
            // cover, as far out as its own straight run reaches.
            let mut x = end.x - EDGE_OFFSET - CAPTION_GAP - width;
            let spot = loop {
                let spot = Rect { x, y: end.y - height / 2.0, width, height };
                let covered = taken
                    .iter()
                    .chain(&placed[rank_start..])
                    .filter(|other| overlap_area(&spot, &other.rect, CAPTION_MARGIN) > 0.0)
                    .fold(None, |least: Option<f64>, other| {
                        Some(least.map_or(other.rect.x, |least| least.min(other.rect.x)))
                    });
                let Some(least) = covered else { break Some(spot) };
                let next = least - CAPTION_GAP - width;
                // A step that gets no further left would never end; it has nowhere to stand.
                if next < turn.x || next >= x {
                    break None;
                }
                x = next;
            };
            let Some(spot) = spot else { continue };
            if spot.x >= turn.x && is_clear(&spot, edge, cards, wires) {
                placed.push(Placed { edge, rect: spot });
            }
        }
    }
    placed
}

/// Whether a caption's box covers no model and no other edge's wire.
fn is_clear(spot: &Rect, edge: usize, cards: &[Rect], wires: &[Wire]) -> bool {
    !cards.iter().any(|card| overlap_area(spot, card, CARD_MARGIN) > 0.0)
        && !wires.iter().any(|wire| wire.edge != edge && meets(spot, &wire.rect))
}

/// The clearest spot on or beside an edge for its caption: off the models, off the captions already
/// placed and off the other wires, as near its own wire as those allow. Where nothing is clear the
/// spot that costs least wins, and an edge with nowhere at all is captioned at its middle.
fn clearest_spot(
    edge: usize,
    captioned: &CaptionedEdge<'_>,
    wires: &[Wire],
    cards: &[Rect],
    placed: &[Placed],
) -> Rect {
    // Measured once: every spot of every segment is a chip of the same size.
    let width = caption_width(captioned.caption);
    let height = caption_height(captioned.caption);
    let (across, along) = caption_offsets(width, height);
    // The wires come grouped by edge, in order, so an edge's own are one run of them.
    let start = wires.partition_point(|wire| wire.edge < edge);
    let own = &wires[start..start + wires[start..].partition_point(|wire| wire.edge == edge)];
    let mut best: Option<(Rect, f64)> = None;
    let mut boxes: Vec<Rect> =
        Vec::with_capacity(CAPTION_STOP_COUNT * across.len().max(along.len()));
    let (mut near, mut crossed, mut taken): (Vec<&Rect>, Vec<&Rect>, Vec<&Rect>) =
        (Vec::new(), Vec::new(), Vec::new());
    for segment in caption_segments(captioned.points) {
        // Nothing costs less than nothing, so once a segment holds a spot that is free, the ones
        // after it are not looked at.
        if matches!(best, Some((_, cost)) if cost == 0.0) {
            break;
        }
        boxes.clear();
        for stop in 0..CAPTION_STOP_COUNT {
            let t = caption_stop(stop);
            let on = Point::new(
                segment.a.x + (segment.b.x - segment.a.x) * t,
                segment.a.y + (segment.b.y - segment.a.y) * t,
            );
            if segment.vertical {
                boxes.extend(
                    across
                        .iter()
                        .map(|offset| caption_box(width, height, Point::new(on.x + offset, on.y))),
                );
            } else {
                boxes.extend(
                    along
                        .iter()
                        .map(|offset| caption_box(width, height, Point::new(on.x, on.y + offset))),
                );
            }
        }
        // The spots of a segment all lie along it, so only what is near them can be in the way.
        let reach = around(boxes.iter().copied(), WIRE_CLEARANCE);
        near.clear();
        near.extend(cards.iter().filter(|card| meets(&reach, card)));
        crossed.clear();
        crossed.extend(
            wires
                .iter()
                .filter(|wire| wire.edge != edge && meets(&reach, &wire.rect))
                .map(|wire| &wire.rect),
        );
        taken.clear();
        taken.extend(
            placed.iter().filter(|other| meets(&reach, &other.rect)).map(|other| &other.rect),
        );
        for spot in &boxes {
            // How far the chip sits from the wire it names. Every pixel of it counts, so the spot
            // on the wire wins whenever it is free and the chip steps off only when staying would
            // cost it a model row — a chip on its line needs no tracing at all.
            let drift =
                own.iter().fold(f64::INFINITY, |least, wire| least.min(box_gap(spot, &wire.rect)));
            let cost =
                near.iter().fold(0.0, |sum, card| {
                    sum + overlap_area(spot, card, CARD_MARGIN) * CARD_CLASH
                }) + taken.iter().fold(0.0, |sum, other| {
                    sum + overlap_area(spot, other, CAPTION_MARGIN) * CAPTION_CLASH
                }) + crossed.iter().fold(0.0, |sum, wire| {
                    sum + overlap_area(spot, wire, 0.0) * WIRE_CLASH
                        + overlap_area(spot, wire, WIRE_CLEARANCE) * WIRE_CROWDING
                }) + drift * spot.width * OFF_WIRE;
            if best.is_none_or(|(_, least)| cost < least) {
                best = Some((*spot, cost));
            }
        }
    }
    best.map_or_else(|| caption_box(width, height, midpoint(captioned.points)), |(spot, _)| spot)
}

/// Puts the caption of every self relation beside its loop, every other in a column in front of the
/// card its edge comes into, and the few no column holds on the clearest spot of their edge, so a
/// chip never hides the relation it names. One box per edge, in the order of the edges; `None` for
/// an edge that says nothing.
#[must_use]
pub fn place_captions(edges: &[CaptionedEdge<'_>], cards: &[Rect]) -> Vec<Option<Rect>> {
    let wires = wire_boxes(edges);
    // A self relation's caption stands where its loop keeps room for it: a loop is the one route
    // that goes out to the right and comes back to the x it left from.
    let mut placed: Vec<Placed> = edges
        .iter()
        .enumerate()
        .filter_map(|(edge, captioned)| {
            let (start, out, back) =
                (captioned.points.first()?, captioned.points.get(1)?, captioned.points.last()?);
            (!captioned.caption.is_empty() && back.x == start.x && out.x > start.x).then(|| {
                Placed { edge, rect: loop_caption_box(captioned.points, captioned.caption) }
            })
        })
        .collect();
    // Whichever the columns held and the loops hold are settled before the search starts.
    let columns = in_columns(edges, &wires, cards, &placed);
    placed.extend(columns);
    let mut boxes: Vec<Option<Rect>> = vec![None; edges.len()];
    for caption in &placed {
        boxes[caption.edge] = Some(caption.rect);
    }
    for (edge, captioned) in edges.iter().enumerate() {
        if captioned.caption.is_empty() || boxes[edge].is_some() {
            continue;
        }
        let rect = clearest_spot(edge, captioned, &wires, cards, &placed);
        placed.push(Placed { edge, rect });
        boxes[edge] = Some(rect);
    }
    boxes
}
