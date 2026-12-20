import type { ReactNode } from "react";
import {
  LuArrowLeft,
  LuArrowLeftRight,
  LuArrowRight,
  LuChevronDown,
  LuExternalLink,
  LuRepeat,
} from "react-icons/lu";

import {
  diagramConstraints,
  diagramFields,
  fieldDetail,
  fieldTypeLabel,
  uniqueColumns,
} from "../features/engine/engine.js";
import { cardAnchor, relationsOf } from "../features/list/list.js";
import type { ListRelation } from "../features/list/list.js";
import { constraintBadge, fieldTypeClass, UNIQUE_BADGE } from "../features/styles/card-classes.js";
import type { SchemaEnum, SchemaField, SchemaModel } from "../schema.js";
import type { CanvasSchema, OpenNode } from "../types.js";
import { FieldIcon } from "./ui/field-icon.js";

export type SchemaListProps = {
  readonly schema: CanvasSchema;
  /** What a card's open button does; null draws none. */
  readonly onOpen: OpenNode;
  /** Keeps the card ids of two lists on one page apart. */
  readonly anchorPrefix: string;
};

// A card folds shut to its header: the browser's own <details>, so it opens to a tap, to the
// keyboard and to a screen reader with nothing for React to keep. 44px is the least a finger hits.
const CARD =
  "group scroll-mt-3 overflow-hidden rounded-lg border border-(--erk-line-strong) bg-(--erk-surface)";
const SUMMARY =
  "flex min-h-11 cursor-pointer list-none items-center gap-2 bg-(--erk-node) px-3 text-(--erk-node-text) [&::-webkit-details-marker]:hidden";
const CHEVRON = "shrink-0 transition-transform group-open:rotate-180";
const SECTION = "border-t border-(--erk-line) px-3 py-2";
const SECTION_TITLE =
  "pb-1 font-(family-name:--erk-font-sans) text-[11px] font-semibold uppercase text-(--erk-faint)";

function Summary({
  name,
  dbName,
  count,
  pill,
}: {
  readonly name: string;
  readonly dbName: string | null;
  readonly count: string;
  readonly pill?: string;
}) {
  return (
    <summary className={SUMMARY}>
      <span className="text-[14px] font-bold">{name}</span>
      {dbName === null || dbName === "" ? null : (
        <span className="min-w-0 truncate text-[12px] opacity-60">{dbName}</span>
      )}
      {pill === undefined ? null : (
        <span className="rounded-full bg-white/15 px-2 py-px font-(family-name:--erk-font-sans) text-[11px]">
          {pill}
        </span>
      )}
      <span className="ml-auto shrink-0 font-(family-name:--erk-font-sans) text-[12px] opacity-60">
        {count}
      </span>
      <LuChevronDown size={16} aria-hidden="true" className={CHEVRON} />
    </summary>
  );
}

function FieldItem({
  field,
  primaryKey,
  unique,
}: {
  readonly field: SchemaField;
  readonly primaryKey: ReadonlySet<string>;
  readonly unique: ReadonlySet<string>;
}) {
  const detail = fieldDetail(field);
  const isKey = field.isId || primaryKey.has(field.name);
  return (
    <li className="py-1">
      <div className="flex items-center gap-1.5 text-[13px]">
        <FieldIcon field={field} primaryKey={primaryKey} />
        <span className="min-w-0 flex-1 truncate">{field.name}</span>
        {unique.has(field.name) && !isKey ? <span className={UNIQUE_BADGE}>UK</span> : null}
        <span className={fieldTypeClass(field.kind)}>{fieldTypeLabel(field)}</span>
      </div>
      {detail === "" ? null : (
        <div className="pl-[17px] font-(family-name:--erk-font-sans) text-[11px] text-(--erk-faint)">
          {detail}
        </div>
      )}
    </li>
  );
}

const DIRECTION_ICON = {
  to: LuArrowRight,
  from: LuArrowLeft,
  self: LuRepeat,
  both: LuArrowLeftRight,
} as const;

function RelationItem({
  relation,
  anchorPrefix,
}: {
  readonly relation: ListRelation;
  readonly anchorPrefix: string;
}) {
  const Icon = DIRECTION_ICON[relation.direction];
  return (
    <li>
      <a
        href={`#${cardAnchor(anchorPrefix, relation.other)}`}
        className="flex min-h-11 items-center gap-2 text-[13px] text-(--erk-ink) no-underline"
      >
        {relation.direction === "to" ? (
          <span className="text-(--erk-muted)">{relation.field}</span>
        ) : null}
        <Icon size={14} aria-hidden="true" className="shrink-0 text-(--erk-accent)" />
        <span className="font-semibold text-(--erk-accent)">{relation.other}</span>
        <span className="ml-auto text-right font-(family-name:--erk-font-sans) text-[11px] text-(--erk-muted)">
          {relation.caption.join(" · ")}
        </span>
      </a>
    </li>
  );
}

function OpenButton({
  name,
  kind,
  onOpen,
}: {
  readonly name: string;
  readonly kind: "model" | "enum";
  readonly onOpen: OpenNode;
}) {
  if (onOpen === null) return null;
  return (
    <div className={SECTION}>
      <button
        type="button"
        className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-[13px] text-(--erk-accent)"
        onClick={() => {
          onOpen({ kind, name });
        }}
      >
        <LuExternalLink size={14} aria-hidden="true" />
        Open {name}
      </button>
    </div>
  );
}

function ModelItem({
  schema,
  model,
  onOpen,
  anchorPrefix,
}: {
  readonly schema: CanvasSchema;
  readonly model: SchemaModel;
  readonly onOpen: OpenNode;
  readonly anchorPrefix: string;
}) {
  const fields = diagramFields(model);
  const primaryKey = new Set(model.primaryKey);
  const unique = uniqueColumns(model);
  const constraints = diagramConstraints(model);
  const relations = relationsOf(schema, model.name);
  return (
    <details id={cardAnchor(anchorPrefix, model.name)} className={CARD}>
      <Summary
        name={model.name}
        dbName={model.dbName}
        count={`${fields.length} ${fields.length === 1 ? "field" : "fields"}`}
      />
      <ul className="px-3 py-2 font-(family-name:--erk-font-mono)">
        {fields.map((field) => (
          <FieldItem key={field.name} field={field} primaryKey={primaryKey} unique={unique} />
        ))}
      </ul>
      {constraints.length === 0 ? null : (
        <ul className={SECTION}>
          {constraints.map((constraint) => {
            const badge = constraintBadge(constraint.type);
            return (
              <li
                key={`${constraint.type}:${constraint.fields.join(",")}`}
                className="flex items-center gap-1.5 py-1 font-(family-name:--erk-font-mono) text-[12px]"
              >
                <span className={badge.className}>{badge.label}</span>
                <span className="text-(--erk-muted)">{constraint.fields.join(", ")}</span>
              </li>
            );
          })}
        </ul>
      )}
      {relations.length === 0 ? null : (
        <div className={SECTION}>
          <div className={SECTION_TITLE}>Relations</div>
          <ul>
            {relations.map((relation) => (
              <RelationItem
                key={`${relation.id}:${relation.direction}`}
                relation={relation}
                anchorPrefix={anchorPrefix}
              />
            ))}
          </ul>
        </div>
      )}
      <OpenButton name={model.name} kind="model" onOpen={onOpen} />
    </details>
  );
}

function EnumItem({
  value,
  onOpen,
  anchorPrefix,
}: {
  readonly value: SchemaEnum;
  readonly onOpen: OpenNode;
  readonly anchorPrefix: string;
}) {
  return (
    <details id={cardAnchor(anchorPrefix, value.name)} className={CARD}>
      <Summary
        name={value.name}
        dbName={value.dbName}
        pill="enum"
        count={`${value.values.length} ${value.values.length === 1 ? "value" : "values"}`}
      />
      <ul className="px-3 py-2 font-(family-name:--erk-font-mono) text-[13px]">
        {value.values.map((member) => (
          <li key={member.name} className="flex items-center gap-2 py-1">
            <span className="min-w-0 flex-1 truncate text-(--erk-enum)">{member.name}</span>
            {member.dbName === null || member.dbName === "" ? null : (
              <span className="shrink-0 text-[12px] text-(--erk-faint)">{member.dbName}</span>
            )}
          </li>
        ))}
      </ul>
      <OpenButton name={value.name} kind="enum" onOpen={onOpen} />
    </details>
  );
}

/**
 * The schema as a list of cards that fold shut, for a canvas too narrow to read a diagram on: a
 * card per model and per enum, each opening to its fields, its keys and its relations, and each
 * relation a link to the card at its other end. Pure: the open cards are the browser's to keep.
 */
export function SchemaList({ schema, onOpen, anchorPrefix }: SchemaListProps): ReactNode {
  if (schema.models.length === 0 && schema.enums.length === 0) {
    return <p className="p-4 text-[13px] text-(--erk-muted)">No models yet.</p>;
  }
  return (
    <div className="flex flex-col gap-2 p-3">
      {schema.models.map((model) => (
        <ModelItem
          key={model.name}
          schema={schema}
          model={model}
          onOpen={onOpen}
          anchorPrefix={anchorPrefix}
        />
      ))}
      {schema.enums.map((value) => (
        <EnumItem key={value.name} value={value} onOpen={onOpen} anchorPrefix={anchorPrefix} />
      ))}
    </div>
  );
}
