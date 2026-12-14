//! Numbers as the drawing writes them. The TypeScript tools this was drawn from round and print
//! the way JavaScript does, and a drawing has to come out the same whichever of them made it.
use std::fmt::Write;

/// `Math.round`: to the nearest whole number, a half going up.
#[inline]
#[must_use]
pub fn js_round(value: f64) -> f64 {
    let floor = value.floor();
    if value - floor >= 0.5 {
        floor + 1.0
    } else {
        floor
    }
}

/// Two decimals is as precise as a coordinate in the drawing ever needs to be.
#[inline]
#[must_use]
pub fn round(value: f64) -> f64 {
    js_round(value * 100.0) / 100.0
}

/// Writes a number the way a JavaScript template literal does.
pub fn write_number(out: &mut String, value: f64) {
    if value == 0.0 {
        out.push('0');
    } else if value.is_nan() {
        out.push_str("NaN");
    } else if value.is_infinite() {
        out.push_str(if value > 0.0 { "Infinity" } else { "-Infinity" });
    } else if value.fract() == 0.0 && value.abs() < 1e15 {
        // Whole numbers are most of what a drawing on a grid writes.
        let mut buffer = [0u8; 20];
        let mut n = value.abs() as u64;
        let mut at = buffer.len();
        loop {
            at -= 1;
            buffer[at] = b'0' + (n % 10) as u8;
            n /= 10;
            if n == 0 {
                break;
            }
        }
        if value < 0.0 {
            out.push('-');
        }
        // The buffer holds ASCII digits only.
        out.push_str(std::str::from_utf8(&buffer[at..]).unwrap_or("0"));
    } else {
        // Writing to a String cannot fail.
        _ = write!(out, "{value}");
    }
}

/// Writes a coordinate: rounded to two decimals, then as JavaScript prints it.
#[inline]
pub fn write_rounded(out: &mut String, value: f64) {
    write_number(out, round(value));
}

/// A number as JavaScript prints it.
#[must_use]
pub fn number(value: f64) -> String {
    let mut out = String::new();
    write_number(&mut out, value);
    out
}
