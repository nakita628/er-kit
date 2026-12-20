import { fieldTypeLabel } from "er-chart-react/labels";
import type { ReactNode } from "react";
import { LuArrowRight } from "react-icons/lu";

import { CARDINALITY_LABELS } from "../features/fields/fields.js";
import type { RelationView, StudioField } from "../features/fields/fields.js";
import type { LinkRenderer } from "../features/routes/routes.js";
import { CODE, HEADING } from "../features/styles/classes.js";
import { FieldMark } from "./ui/field-mark.js";

const NONE: readonly string[] = [];

const ATTRIBUTE = `pl-5 break-all text-(--erk-accent-text) ${CODE}`;

function Section({ title, children }: { readonly title: string; readonly children: ReactNode }) {
  return (
    <div className="mb-[22px]">
      <div className={HEADING}>{title}</div>
      {children}
    </div>
  );
}

function Lines({ lines, empty }: { readonly lines: readonly string[]; readonly empty?: string }) {
  if (lines.length === 0) {
    return empty === undefined ? null : <div className="text-(--erk-muted)">{empty}</div>;
  }
  return lines.map((line) => (
    <div key={line} className={ATTRIBUTE}>
      {line}
    </div>
  ));
}

function Relation({
  relation,
  link,
}: {
  readonly relation: RelationView;
  readonly link: LinkRenderer;
}) {
  return (
    <div className={`mb-1.5 flex flex-wrap items-center gap-1 ${CODE}`}>
      {link({
        target: { kind: "model", name: relation.other.model },
        className: "font-semibold text-(--erk-accent-text) hover:underline",
        children: relation.other.model,
      })}
      .{relation.other.field}
      <LuArrowRight size={12} className="text-(--erk-faint)" aria-hidden="true" />
      {relation.field}
      <span className="text-(--erk-muted)">
        {" · "}
        {CARDINALITY_LABELS[relation.cardinality]}
        {" → "}
        {CARDINALITY_LABELS[relation.other.cardinality]}
        {(relation.onDelete ?? "") === "" ? "" : ` · onDelete: ${relation.onDelete ?? ""}`}
        {relation.manyToMany ? " · many-to-many" : ""}
      </span>
    </div>
  );
}

/**
 * Everything about one model beside its diagram: each field with its type, attributes and
 * documentation, the relations from its side, and the indexes, attributes and annotations as the
 * schema writes them. Pure; `footer` is the host's (a link to the model in the schema source).
 */
export function DetailsPanel({
  model,
  relations,
  indexes,
  attributes = NONE,
  annotations = NONE,
  link,
  footer,
}: {
  readonly model: {
    readonly primaryKey: readonly string[] | null;
    readonly fields: readonly StudioField[];
  };
  /** The model's relations, from its side (`relationsOf`). */
  readonly relations: readonly RelationView[];
  /** The block-level indexes, as the schema writes them (`@@index([a, b])`). */
  readonly indexes: readonly string[];
  readonly attributes?: readonly string[];
  readonly annotations?: readonly string[];
  readonly link: LinkRenderer;
  readonly footer?: ReactNode;
}): ReactNode {
  const primaryKey = new Set(model.primaryKey);
  return (
    <aside className="overflow-y-auto border-l border-(--erk-line) bg-(--erk-surface) px-5 pt-4 pb-6 text-[13px] text-(--erk-ink)">
      <Section title="Fields">
        {model.fields.map((field) => (
          <div key={field.name} className="mb-3">
            <div className="flex items-center gap-1.5">
              <FieldMark field={field} primaryKey={primaryKey} />
              <span className="font-(family-name:--erk-font-mono) text-[13px] font-semibold">
                {field.name}
              </span>
              <span className={`text-(--erk-muted) ${CODE}`}>{fieldTypeLabel(field)}</span>
            </div>
            <Lines lines={field.attributes} />
            {(field.documentation ?? "") === "" ? null : (
              <div className="pl-5 whitespace-pre-wrap text-(--erk-muted)">
                {field.documentation}
              </div>
            )}
          </div>
        ))}
      </Section>
      <Section title="Relations">
        {relations.length === 0 ? <div className="text-(--erk-muted)">No relations</div> : null}
        {relations.map((relation) => (
          <Relation key={relation.id} relation={relation} link={link} />
        ))}
      </Section>
      <Section title="Indexes">
        <Lines lines={indexes} empty="No block-level indexes" />
      </Section>
      {attributes.length > 0 ? (
        <Section title="Attributes">
          <Lines lines={attributes} />
        </Section>
      ) : null}
      {annotations.length > 0 ? (
        <Section title="Annotations">
          <Lines lines={annotations} />
        </Section>
      ) : null}
      {footer}
    </aside>
  );
}
