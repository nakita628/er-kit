// What the pointer rests on: a table shows what it is and its columns, a column its type. What a
// position names is decided by `utils/names.ts`; this draws it.
import type { Extension } from "@codemirror/state";
import { hoverTooltip } from "@codemirror/view";

import type { EditorTable } from "@/types.js";
import { namedAt } from "@/utils/names.js";
import type { Named } from "@/utils/names.js";

function element<K extends keyof HTMLElementTagNameMap>(tag: K, text: string, className = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className !== "") node.className = className;
  return node;
}

function tooltipDom(title: string, detail: string, lines: readonly string[]) {
  const head = element("div", "", "erk-schema-tooltip-head");
  head.append(element("strong", title), element("span", detail));
  const dom = element("div", "", "erk-schema-tooltip");
  dom.append(head, ...lines.map((line) => element("div", line)));
  return dom;
}

function domOf(named: Named) {
  if (named.kind === "table") {
    return tooltipDom(
      named.table.name,
      named.table.detail,
      named.table.columns.map((column) => `${column.name}  ${column.detail}`),
    );
  }
  return tooltipDom(`${named.table.name}.${named.column.name}`, named.column.detail, [
    named.table.detail,
  ]);
}

/** The hover over every table and column name the schema knows. */
export function schemaHover(tables: readonly EditorTable[]): Extension {
  return hoverTooltip((view, pos) => {
    const line = view.state.doc.lineAt(pos);
    const named = namedAt(view.state.doc.toString(), line.text, pos - line.from, tables);
    if (named === null) return null;
    return {
      pos: line.from + named.range.start,
      end: line.from + named.range.end,
      above: true,
      create: () => ({ dom: domOf(named) }),
    };
  });
}
