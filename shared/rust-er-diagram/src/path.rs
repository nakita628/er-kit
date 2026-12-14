//! How a route is written as an SVG path: its corners rounded, its coordinates cut to what a
//! drawing needs. The exported drawing and a canvas both draw their wires with it.
use crate::constants::EDGE_BEND_RADIUS;
use crate::num::write_rounded as w;
use crate::types::Point;

fn bend(out: &mut String, a: Point, b: Point, c: Point) {
    let size = ((a.x - b.x).hypot(a.y - b.y) / 2.0)
        .min((b.x - c.x).hypot(b.y - c.y) / 2.0)
        .min(EDGE_BEND_RADIUS);
    let Point { x, y } = b;
    if (a.x == x && x == c.x) || (a.y == y && y == c.y) {
        out.push('L');
        w(out, x);
        out.push(' ');
        w(out, y);
        return;
    }
    if a.y == y {
        let x_dir = if a.x < c.x { -1.0 } else { 1.0 };
        let y_dir = if a.y < c.y { 1.0 } else { -1.0 };
        out.push_str("L ");
        w(out, x + size * x_dir);
        out.push(',');
        w(out, y);
        out.push_str("Q ");
        w(out, x);
        out.push(',');
        w(out, y);
        out.push(' ');
        w(out, x);
        out.push(',');
        w(out, y + size * y_dir);
        return;
    }
    let x_dir = if a.x < c.x { 1.0 } else { -1.0 };
    let y_dir = if a.y < c.y { -1.0 } else { 1.0 };
    out.push_str("L ");
    w(out, x);
    out.push(',');
    w(out, y + size * y_dir);
    out.push_str("Q ");
    w(out, x);
    out.push(',');
    w(out, y);
    out.push(' ');
    w(out, x + size * x_dir);
    out.push(',');
    w(out, y);
}

/// Writes the polyline through the points, with a rounded corner wherever it turns.
pub fn write_polyline_path(out: &mut String, points: &[Point]) {
    let last = points.len().wrapping_sub(1);
    for (index, point) in points.iter().enumerate() {
        if index > 0 && index < last {
            bend(out, points[index - 1], *point, points[index + 1]);
        } else {
            out.push(if index == 0 { 'M' } else { 'L' });
            w(out, point.x);
            out.push(' ');
            w(out, point.y);
        }
    }
}

/// The path of a curved wire: level from `source` to `leaves`, a cubic curve from there to
/// `arrives` pulled by the two `bends`, and level into `target`.
#[must_use]
pub fn curve_path(
    source: Point,
    leaves: Point,
    bends: [Point; 2],
    arrives: Point,
    target: Point,
) -> String {
    let mut out = String::with_capacity(96);
    for (command, point) in [
        ('M', source),
        ('L', leaves),
        ('C', bends[0]),
        (' ', bends[1]),
        (' ', arrives),
        ('L', target),
    ] {
        out.push(command);
        w(&mut out, point.x);
        out.push(' ');
        w(&mut out, point.y);
    }
    out
}

/// The polyline through the points, with a rounded corner wherever it turns.
#[must_use]
pub fn polyline_path(points: &[Point]) -> String {
    let mut out = String::with_capacity(points.len() * 24);
    write_polyline_path(&mut out, points);
    out
}
