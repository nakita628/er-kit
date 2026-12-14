//! The shapes the ER diagram is drawn from and drawn with. They read the JSON the TypeScript
//! tools already pass around (camelCase keys, `null` for "none"), so a binding hands its input
//! over as it is.
use indexmap::IndexMap;
use serde::{Deserialize, Deserializer, Serialize};

fn null_default<'de, D, T>(deserializer: D) -> Result<T, D::Error>
where
    D: Deserializer<'de>,
    T: Default + Deserialize<'de>,
{
    Ok(Option::<T>::deserialize(deserializer)?.unwrap_or_default())
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Serialize, Deserialize)]
pub struct Point {
    pub x: f64,
    pub y: f64,
}

impl Point {
    #[must_use]
    pub const fn new(x: f64, y: f64) -> Self {
        Self { x, y }
    }
}

/// A box on the canvas: its top-left corner and its size.
#[derive(Clone, Copy, Debug, Default, PartialEq, Serialize, Deserialize)]
pub struct Rect {
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
}

/// A wire's path: the corners it turns at, from where it leaves a card to where it comes into one.
pub type Route = Vec<Point>;

/// Where each block's top-left corner sits on the canvas, by name.
pub type Positions = IndexMap<String, Point>;

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Theme {
    #[default]
    Light,
    Dark,
}

/// The kind of a block attribute of a model.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum IndexType {
    Id,
    Normal,
    Unique,
    Fulltext,
}

/// A block attribute of a model: its key, a unique constraint or an index.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Index {
    #[serde(rename = "type")]
    pub kind: IndexType,
    #[serde(default, deserialize_with = "null_default")]
    pub fields: Vec<String>,
}

/// A field of a model as the drawing shows it.
#[allow(clippy::struct_excessive_bools)] // the flags are the schema's own, one per key
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Field {
    #[serde(default)]
    pub name: String,
    /// `scalar`, `object`, `enum` or `unsupported`; an `object` field is a relation and is not drawn.
    #[serde(default)]
    pub kind: String,
    #[serde(default, rename = "type", deserialize_with = "null_default")]
    pub type_name: String,
    #[serde(default, deserialize_with = "null_default")]
    pub is_list: bool,
    #[serde(default, deserialize_with = "null_default")]
    pub is_required: bool,
    #[serde(default, deserialize_with = "null_default")]
    pub is_id: bool,
    #[serde(default, deserialize_with = "null_default")]
    pub is_unique: bool,
    #[serde(default, deserialize_with = "null_default")]
    pub is_foreign_key: bool,
    #[serde(default)]
    pub documentation: Option<String>,
    #[serde(default, deserialize_with = "null_default")]
    pub attributes: Vec<String>,
}

/// A model as the drawing shows it: a card with a row per field.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Model {
    pub name: String,
    #[serde(default)]
    pub db_name: Option<String>,
    /// The database schema the table is in; absent for the default one.
    #[serde(default)]
    pub schema: Option<String>,
    #[serde(default, deserialize_with = "null_default")]
    pub primary_key: Vec<String>,
    #[serde(default, deserialize_with = "null_default")]
    pub fields: Vec<Field>,
    #[serde(default, deserialize_with = "null_default")]
    pub indexes: Vec<Index>,
}

/// A member of an enum: its name, and the value the database stores when that differs.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EnumValue {
    pub name: String,
    pub db_name: Option<String>,
}

// A member is read from `{ name, dbName }` or from a bare string: the layout only counts them, and
// a caller that only lays a schema out has no reason to spell each one out as an object.
impl<'de> Deserialize<'de> for EnumValue {
    fn deserialize<D: Deserializer<'de>>(deserializer: D) -> Result<Self, D::Error> {
        #[derive(Deserialize)]
        #[serde(untagged)]
        enum Shape {
            Name(String),
            #[serde(rename_all = "camelCase")]
            Member {
                #[serde(default)]
                name: String,
                #[serde(default)]
                db_name: Option<String>,
            },
        }
        Ok(match Shape::deserialize(deserializer)? {
            Shape::Name(name) => Self { name, db_name: None },
            Shape::Member { name, db_name } => Self { name, db_name },
        })
    }
}

/// An enum as the drawing shows it: a card with a row per value.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Enum {
    pub name: String,
    #[serde(default)]
    pub db_name: Option<String>,
    #[serde(default, deserialize_with = "null_default")]
    pub values: Vec<EnumValue>,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum Cardinality {
    ZeroOne,
    #[default]
    One,
    ZeroMany,
    Many,
}

impl Cardinality {
    #[must_use]
    pub const fn is_many(self) -> bool {
        matches!(self, Self::Many | Self::ZeroMany)
    }
}

/// Where a relation came from, which is what the drawing dashes an edge on — not its cardinality.
///
/// - `Inferred` — a real foreign key column. Drawn solid.
/// - `Declared` — declared in the schema only (Drizzle's `relations`, a Prisma relation the
///   database does not back), so no constraint enforces it. Drawn dashed.
/// - `ImplicitManyToMany` — both ends are lists and the pairs live in a join table neither model
///   has a column for. Drawn dashed, and hung off the card headers rather than off a field row.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum RelationOrigin {
    #[default]
    Inferred,
    #[serde(alias = "relations", alias = "annotated")]
    Declared,
    ImplicitManyToMany,
}

/// One end of a relation: the field an edge is drawn from or to.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct RelationEnd {
    pub model: String,
    /// The column, or the first of a composite key's.
    #[serde(default, deserialize_with = "null_default")]
    pub field: String,
    #[serde(default, deserialize_with = "null_default")]
    pub cardinality: Cardinality,
}

/// A relation as the drawing shows it: an edge from a field of one model to a field of another.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Relation {
    #[serde(default, deserialize_with = "null_default")]
    pub origin: RelationOrigin,
    #[serde(default)]
    pub on_delete: Option<String>,
    #[serde(default)]
    pub on_update: Option<String>,
    #[serde(default)]
    pub name: Option<String>,
    pub from: RelationEnd,
    pub to: RelationEnd,
}

/// What the layout places: the blocks, and which of them the relations tie together.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Schema {
    #[serde(default, deserialize_with = "null_default")]
    pub models: Vec<Model>,
    #[serde(default, deserialize_with = "null_default")]
    pub relations: Vec<Relation>,
    #[serde(default, deserialize_with = "null_default")]
    pub enums: Vec<Enum>,
    /// The attribute prefixes written out under a field; [`crate::constants::DEFAULT_NOTE_PREFIXES`]
    /// when left out.
    #[serde(default)]
    pub note_prefixes: Option<Vec<String>>,
}

/// How a wire runs between two cards.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum WireStyle {
    /// Along the grid, turning at right angles, round the cards and apart from the other wires.
    #[default]
    Orthogonal,
    /// A smooth curve from one field to the other: level out of one card, level into the other,
    /// and bending between the two, the way a node editor draws its wires.
    Curved,
}

impl WireStyle {
    /// The style a binding was handed by name; orthogonal when it was handed none.
    pub fn named(name: Option<&str>) -> Result<Self, String> {
        match name {
            None | Some("orthogonal") => Ok(Self::Orthogonal),
            Some("curved") => Ok(Self::Curved),
            Some(other) => {
                Err(format!("unknown wire style `{other}`: expected `orthogonal` or `curved`"))
            }
        }
    }
}

/// Everything a drawing is made from: the schema, where each block sits, and the theme.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DiagramInput {
    #[serde(default, deserialize_with = "null_default")]
    pub models: Vec<Model>,
    #[serde(default, deserialize_with = "null_default")]
    pub relations: Vec<Relation>,
    #[serde(default, deserialize_with = "null_default")]
    pub enums: Vec<Enum>,
    #[serde(default)]
    pub note_prefixes: Option<Vec<String>>,
    /// Where each block sits; laid out automatically when left out.
    #[serde(default)]
    pub positions: Option<Positions>,
    #[serde(default, deserialize_with = "null_default")]
    pub theme: Theme,
    /// How the wires run; orthogonal when left out.
    #[serde(default, deserialize_with = "null_default")]
    pub wire_style: WireStyle,
}

/// A wire to lay out: where it leaves and where it arrives, and what it says on the way.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
pub struct WireEnds {
    pub source: Point,
    pub target: Point,
    /// Whether it comes back into the card it left, as a self relation does.
    #[serde(default, deserialize_with = "null_default")]
    pub loops: bool,
    #[serde(default, deserialize_with = "null_default")]
    pub caption: Vec<String>,
}

/// A wire laid out: the corners it turns at, and where its caption stands, if it has one.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
pub struct LaidWire {
    pub points: Route,
    pub caption: Option<Rect>,
    /// The wire as an SVG path, when it is not the polyline through `points`: a curved wire,
    /// whose points are places along the curve, close enough together to measure it by.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub path: Option<String>,
}
