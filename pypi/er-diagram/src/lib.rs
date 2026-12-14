//! The Python face of er-diagram. Every function takes and returns plain Python values — dicts and
//! lists in the shapes the other bindings use, camelCase keys and all — read straight off the
//! interpreter's objects, with no JSON text in between.
// pyo3's macros write the glue: its signatures and its `unsafe` are theirs.
#![allow(clippy::needless_pass_by_value, clippy::too_many_arguments)]

use er_diagram::{DiagramInput, Point, Rect, Relation, Schema, WireEnds, WireStyle};
use pyo3::exceptions::PyValueError;
use pyo3::prelude::*;
use pyo3::types::PyBytes;
use pythonize::{depythonize, pythonize};
use serde::de::DeserializeOwned;

/// Reads an argument, naming it when it is not the shape it has to be.
fn read<T: DeserializeOwned>(name: &str, value: &Bound<'_, PyAny>) -> PyResult<T> {
    depythonize(value).map_err(|error| PyValueError::new_err(format!("{name}: {error}")))
}

fn write<'py, T: serde::Serialize>(py: Python<'py>, value: &T) -> PyResult<Bound<'py, PyAny>> {
    pythonize(py, value).map_err(|error| PyValueError::new_err(error.to_string()))
}

/// Where each block goes when nobody has placed it: `{name: {"x": ..., "y": ...}}`.
#[pyfunction]
fn auto_layout<'py>(py: Python<'py>, schema: &Bound<'py, PyAny>) -> PyResult<Bound<'py, PyAny>> {
    let schema: Schema = read("schema", schema)?;
    let positions = py.detach(|| er_diagram::auto_layout(&schema));
    write(py, &positions)
}

/// The ER diagram as a standalone SVG document; laid out automatically without `positions`.
#[pyfunction]
fn render_svg(py: Python<'_>, input: &Bound<'_, PyAny>) -> PyResult<String> {
    let input: DiagramInput = read("input", input)?;
    Ok(py.detach(|| er_diagram::render_svg(&input)))
}

/// The ER diagram as PNG bytes, at twice its size unless another scale is given.
#[pyfunction]
#[pyo3(signature = (input, scale = 2.0))]
fn render_png<'py>(
    py: Python<'py>,
    input: &Bound<'py, PyAny>,
    scale: f64,
) -> PyResult<Bound<'py, PyBytes>> {
    let input: DiagramInput = read("input", input)?;
    let png = py
        .detach(|| er_diagram::render_png(&input, scale))
        .map_err(|error| PyValueError::new_err(error.to_string()))?;
    Ok(PyBytes::new(py, &png))
}

/// Rasterises an SVG document, at twice its size unless another scale is given.
#[pyfunction]
#[pyo3(signature = (svg, scale = 2.0))]
fn svg_to_png<'py>(py: Python<'py>, svg: &str, scale: f64) -> PyResult<Bound<'py, PyBytes>> {
    let png = py
        .detach(|| er_diagram::svg_to_png(svg, scale))
        .map_err(|error| PyValueError::new_err(error.to_string()))?;
    Ok(PyBytes::new(py, &png))
}

/// A drawing with the font stacks a rasteriser without per-glyph fallback needs.
#[pyfunction]
fn with_raster_fonts(svg: &str) -> String {
    er_diagram::with_raster_fonts(svg).into_owned()
}

/// Every wire laid out and captioned: along the grid and round the cards, or as curves.
#[pyfunction]
#[pyo3(signature = (wires, cards, style=None))]
fn layout_wires<'py>(
    py: Python<'py>,
    wires: &Bound<'py, PyAny>,
    cards: &Bound<'py, PyAny>,
    style: Option<&str>,
) -> PyResult<Bound<'py, PyAny>> {
    let wires: Vec<WireEnds> = read("wires", wires)?;
    let cards: Vec<Rect> = read("cards", cards)?;
    let style = WireStyle::named(style).map_err(PyValueError::new_err)?;
    let laid = py.detach(|| er_diagram::layout_wires_as(&wires, &cards, style));
    write(py, &laid)
}

/// The SVG path through the points, with a rounded corner wherever it turns.
#[pyfunction]
fn polyline_path(points: &Bound<'_, PyAny>) -> PyResult<String> {
    let points: Vec<Point> = read("points", points)?;
    Ok(er_diagram::polyline_path(&points))
}

/// What an edge says about itself, a line at a time.
#[pyfunction]
fn edge_caption(relation: &Bound<'_, PyAny>) -> PyResult<Vec<String>> {
    let relation: Relation = read("relation", relation)?;
    Ok(er_diagram::edge_caption(&relation))
}

/// A label's width in units of the Latin advance; CJK counts as two.
#[pyfunction]
fn text_units(text: &str) -> usize {
    er_diagram::text_units(text)
}

/// A label cut to the width it may take, ending in an ellipsis.
#[pyfunction]
fn truncate_label(text: &str, max_width: f64, advance: f64) -> String {
    er_diagram::truncate_label(text, max_width, advance).into_owned()
}

/// The native module, re-exported by the `er_diagram` package.
#[pymodule(name = "_native", gil_used = false)]
fn native(module: &Bound<'_, PyModule>) -> PyResult<()> {
    module.add_function(wrap_pyfunction!(auto_layout, module)?)?;
    module.add_function(wrap_pyfunction!(render_svg, module)?)?;
    module.add_function(wrap_pyfunction!(render_png, module)?)?;
    module.add_function(wrap_pyfunction!(svg_to_png, module)?)?;
    module.add_function(wrap_pyfunction!(with_raster_fonts, module)?)?;
    module.add_function(wrap_pyfunction!(layout_wires, module)?)?;
    module.add_function(wrap_pyfunction!(polyline_path, module)?)?;
    module.add_function(wrap_pyfunction!(edge_caption, module)?)?;
    module.add_function(wrap_pyfunction!(text_units, module)?)?;
    module.add_function(wrap_pyfunction!(truncate_label, module)?)?;
    Ok(())
}
