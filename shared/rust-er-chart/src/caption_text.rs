//! What an edge says about itself: the relation, as it is spoken, and what the database does to a
//! child row when the parent changes. A canvas writes the same words the export does.
use crate::types::Relation;

fn humanize_action(action: &str) -> String {
    let mut spaced = String::with_capacity(action.len() + 4);
    for c in action.chars() {
        if c.is_ascii_uppercase() {
            spaced.push(' ');
        }
        spaced.push(c);
    }
    spaced.trim().to_lowercase()
}

/// Prisma's implicit relation name: both model names sorted and joined with `To`.
fn default_relation_name(a: &str, b: &str) -> String {
    // Sorted as JavaScript sorts strings: by UTF-16 code unit.
    if a.encode_utf16().le(b.encode_utf16()) {
        format!("{a}To{b}")
    } else {
        format!("{b}To{a}")
    }
}

/// The relation's name, when the schema gave it one of its own.
fn custom_relation_name(relation: &Relation) -> Option<&str> {
    let name = relation.name.as_deref()?;
    (name != default_relation_name(&relation.from.model, &relation.to.model)).then_some(name)
}

/// The relationship the way it is spoken: one to one, one to many, many to many.
const fn relationship_kind(relation: &Relation) -> &'static str {
    match (relation.from.cardinality.is_many(), relation.to.cardinality.is_many()) {
        (true, true) => "many to many",
        (true, false) => "many to one",
        (false, true) => "one to many",
        (false, false) => "one to one",
    }
}

/// What an edge says about itself, a line at a time: what the relation is — its name, when the
/// schema gave it one, and the relationship it stands for — and then what the database does to a
/// child row when the parent changes.
#[must_use]
pub fn edge_caption(relation: &Relation) -> Vec<String> {
    let kind = relationship_kind(relation);
    let what = match custom_relation_name(relation) {
        Some(name) => format!("{name} · {kind}"),
        None => kind.to_owned(),
    };
    let rules = [("delete", &relation.on_delete), ("update", &relation.on_update)]
        .iter()
        .filter_map(|(event, action)| {
            action.as_deref().map(|action| format!("on {event} {}", humanize_action(action)))
        })
        .collect::<Vec<_>>()
        .join(" · ");
    if rules.is_empty() {
        vec![what]
    } else {
        vec![what, rules]
    }
}
