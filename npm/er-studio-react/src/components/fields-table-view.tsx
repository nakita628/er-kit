import { fieldTypeLabel } from "er-chart-react/labels";
import { Chip, Table } from "@heroui/react";
import type { ReactNode, Ref } from "react";

import { filterFields } from "../features/fields/fields.js";
import type { StudioField } from "../features/fields/fields.js";
import type { LinkRenderer } from "../features/routes/routes.js";
import { CODE } from "../features/styles/classes.js";
import { FieldMark } from "./ui/field-mark.js";
import { MarkedText } from "./ui/marked-text.js";

const COLUMN =
  "sticky top-0 z-10 border-b border-(--erk-line) px-3 py-2 text-[12.5px] font-semibold whitespace-nowrap text-(--erk-muted)";

/** The names a type can lead to: the schema's models and enums. */
export type SchemaNames = {
  readonly models: readonly { readonly name: string }[];
  readonly enums: readonly { readonly name: string }[];
};

function TypeCell({
  field,
  names,
  link,
}: {
  readonly field: StudioField;
  readonly names: SchemaNames;
  readonly link: LinkRenderer;
}) {
  const label = fieldTypeLabel(field);
  if (field.kind === "object" && names.models.some((model) => model.name === field.type)) {
    return link({
      target: { kind: "model", name: field.type },
      className: `${CODE} font-semibold text-(--erk-accent-text) hover:underline`,
      children: label,
    });
  }
  if (field.kind === "enum" && names.enums.some((value) => value.name === field.type)) {
    return link({
      target: { kind: "enum", name: field.type },
      className: `${CODE} font-semibold text-(--erk-enum) hover:underline`,
      children: label,
    });
  }
  return <span className={CODE}>{label}</span>;
}

/** The tint of a field's row, asked of its cells (the table paints those): the pointed-at field, then relations. */
function rowTint(field: StudioField, highlight: string | null) {
  if (field.name === highlight) return "[&>td]:bg-(--erk-accent-soft)";
  return field.kind === "object" ? "[&>td]:bg-(--erk-surface2)" : "";
}

function Documentation({ field, query }: { readonly field: StudioField; readonly query: string }) {
  return (
    <>
      {field.documentation === null ? (
        <span className="text-(--erk-faint)">—</span>
      ) : (
        <MarkedText text={field.documentation} query={query} />
      )}
      {(field.annotations ?? []).length > 0 ? (
        <div className="mt-1 flex flex-col gap-0.5">
          {(field.annotations ?? []).map((annotation) => (
            <code key={annotation} className="text-[11px] text-(--erk-faint)">
              {annotation}
            </code>
          ))}
        </div>
      ) : null}
    </>
  );
}

function Attributes({ field }: { readonly field: StudioField }) {
  return (
    <div className="flex flex-wrap gap-1">
      {field.attributes.map((attribute) => (
        <Chip
          key={attribute}
          color="accent"
          variant="soft"
          size="sm"
          className="font-(family-name:--erk-font-mono)"
        >
          {attribute}
        </Chip>
      ))}
    </div>
  );
}

// The table answers to its own width. Where there is room (42rem), the attributes and the
// documentation have a column each; where there is not, those two columns are left out and what
// they held is written under the field's name instead, so nothing has to be scrolled sideways for.
const WIDE_ONLY = "@max-2xl:hidden";
const NARROW_ONLY = "hidden @max-2xl:block";

/**
 * A model's fields as a table: the mark, the name (and the column it is stored as), the type —
 * a link when it is a model or an enum — the attributes and the documentation, the search picked
 * out. In a narrow container the last two are written under the name rather than beside it. Pure:
 * `highlightRef` is put on the pointed-at row, for the caller to scroll to.
 */
export function FieldsTableView({
  names,
  model,
  query,
  highlight = null,
  highlightRef,
  link,
}: {
  readonly names: SchemaNames;
  readonly model: {
    readonly primaryKey: readonly string[] | null;
    readonly fields: readonly StudioField[];
  };
  readonly query: string;
  readonly highlight?: string | null;
  readonly highlightRef?: Ref<HTMLTableRowElement>;
  readonly link: LinkRenderer;
}): ReactNode {
  const primaryKey = new Set(model.primaryKey);
  return (
    <div className="@container flex min-h-0 min-w-0 flex-1">
      <Table variant="secondary" className="min-h-0 flex-1 grid-rows-[minmax(0,1fr)]">
        <Table.ScrollContainer className="min-h-0 overflow-auto">
          <Table.Content aria-label="Fields">
            <Table.Header>
              <Table.Column className={`${COLUMN} w-9 pr-0`} aria-label="Kind" />
              <Table.Column className={COLUMN} isRowHeader>
                Field
              </Table.Column>
              <Table.Column className={COLUMN}>Type</Table.Column>
              <Table.Column className={`${COLUMN} ${WIDE_ONLY}`}>Attributes</Table.Column>
              <Table.Column className={`${COLUMN} ${WIDE_ONLY}`}>Documentation</Table.Column>
            </Table.Header>
            <Table.Body
              renderEmptyState={() => (
                <p className="m-0 px-6 py-8 text-center text-(--erk-muted)">
                  No field matches{" "}
                  <span className="font-(family-name:--erk-font-mono) text-(--erk-ink)">
                    {query}
                  </span>
                  .
                </p>
              )}
            >
              {filterFields(model.fields, query).map((field) => (
                <Table.Row
                  key={field.name}
                  id={field.name}
                  {...(field.name === highlight && highlightRef !== undefined
                    ? { ref: highlightRef }
                    : {})}
                  className={rowTint(field, highlight)}
                >
                  <Table.Cell className="w-9 py-2.5 pr-0 pl-3.5">
                    <FieldMark field={field} primaryKey={primaryKey} />
                  </Table.Cell>
                  <Table.Cell
                    textValue={field.name}
                    className={`py-2.5 font-semibold whitespace-nowrap ${CODE}`}
                  >
                    <MarkedText text={field.name} query={query} />
                    {(field.dbName ?? "") === "" ? null : (
                      <span className="mt-0.5 block text-[11px] font-normal text-(--erk-faint)">
                        {field.dbName}
                      </span>
                    )}
                    {field.attributes.length === 0 ? null : (
                      <div className={`mt-1.5 font-normal whitespace-normal ${NARROW_ONLY}`}>
                        <Attributes field={field} />
                      </div>
                    )}
                    {field.documentation === null &&
                    (field.annotations ?? []).length === 0 ? null : (
                      <div
                        className={`mt-1 font-(family-name:--erk-font-sans) text-[13px] font-normal whitespace-normal text-(--erk-muted) ${NARROW_ONLY}`}
                      >
                        <Documentation field={field} query={query} />
                      </div>
                    )}
                  </Table.Cell>
                  <Table.Cell textValue={fieldTypeLabel(field)} className="py-2.5">
                    <TypeCell field={field} names={names} link={link} />
                  </Table.Cell>
                  <Table.Cell
                    textValue={field.attributes.join(" ")}
                    className={`py-2.5 ${WIDE_ONLY}`}
                  >
                    <Attributes field={field} />
                  </Table.Cell>
                  <Table.Cell
                    textValue={field.documentation ?? ""}
                    className={`max-w-[420px] py-2.5 text-(--erk-muted) ${WIDE_ONLY}`}
                  >
                    <Documentation field={field} query={query} />
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>
    </div>
  );
}
