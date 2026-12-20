import type { SchemaEnum } from "er-chart-react";
import { Table } from "@heroui/react";
import type { ReactNode } from "react";

import type { LinkRenderer } from "../../features/routes/routes.js";
import { CODE, HEADING, PAGE_TITLE } from "../../features/styles/classes.js";

const COLUMN =
  "sticky top-0 z-10 border-b border-(--erk-line) px-3 py-2 text-[12.5px] font-semibold whitespace-nowrap text-(--erk-muted)";

/**
 * An enum's page: its values with the value the database stores for each, and every field that
 * uses it, each leading to its model. Pure: `action` is the host's (a link to it in the schema
 * source), and `copy` draws a copy button for a value (`CopyButton`), or nothing.
 */
export function EnumView({
  value,
  uses,
  link,
  action,
  copy,
}: {
  readonly value: SchemaEnum;
  /** The fields typed as the enum (`enumUses`). */
  readonly uses: readonly { readonly model: string; readonly field: string }[];
  readonly link: LinkRenderer;
  readonly action?: ReactNode;
  readonly copy?: (text: string, what: string) => ReactNode;
}): ReactNode {
  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-auto bg-(--erk-canvas) text-(--erk-ink)">
      <header className="sticky top-0 z-[2] flex flex-wrap items-center gap-3.5 border-b border-(--erk-line) bg-(--erk-surface) px-6 py-3.5">
        <h1 className={PAGE_TITLE}>{value.name}</h1>
        {(value.dbName ?? "") === "" ? null : (
          <span className="font-(family-name:--erk-font-mono) text-[14px] text-(--erk-muted)">
            {value.dbName}
          </span>
        )}
        <span className="text-[15px] text-(--erk-muted)">
          enum · {value.values.length} {value.values.length === 1 ? "value" : "values"}
        </span>
        {action}
      </header>
      {(value.documentation ?? "") === "" ? null : (
        <p className="m-0 px-6 pt-3 whitespace-pre-wrap text-(--erk-muted)">
          {value.documentation}
        </p>
      )}
      <Table variant="secondary">
        <Table.ScrollContainer className="overflow-auto">
          <Table.Content aria-label={`${value.name} values`}>
            <Table.Header>
              <Table.Column className={COLUMN} isRowHeader>
                Value
              </Table.Column>
              <Table.Column className={COLUMN}>Database value</Table.Column>
              <Table.Column className={`${COLUMN} w-9`} aria-label="Copy" />
            </Table.Header>
            <Table.Body>
              {value.values.map((item) => (
                <Table.Row key={item.name} id={item.name}>
                  <Table.Cell className={`py-2.5 ${CODE}`}>{item.name}</Table.Cell>
                  <Table.Cell className={`py-2.5 text-(--erk-muted) ${CODE}`}>
                    {item.dbName ?? item.name}
                  </Table.Cell>
                  <Table.Cell className="w-9">{copy?.(item.name, `value ${item.name}`)}</Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>
      <div className="px-6 py-4">
        <div className={HEADING}>Used by · {uses.length}</div>
        {uses.length === 0 ? (
          <div className="text-(--erk-muted)">Not referenced by any model</div>
        ) : null}
        {uses.map((use) => (
          <div key={`${use.model}.${use.field}`} className={`mb-1.5 ${CODE}`}>
            {link({
              target: { kind: "model", name: use.model, field: use.field },
              className: "font-semibold text-(--erk-accent-text) hover:underline",
              children: use.model,
            })}
            .{use.field}
          </div>
        ))}
      </div>
    </section>
  );
}
