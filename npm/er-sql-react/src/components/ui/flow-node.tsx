import type { GraphNode } from "er-sql";
import { Handle, Position } from "@xyflow/react";
import type { Node, NodeProps } from "@xyflow/react";
import { memo } from "react";
import type { NamedExoticComponent, ReactNode } from "react";
import {
  LuArrowDownUp,
  LuBraces,
  LuCombine,
  LuDatabase,
  LuFilter,
  LuGitMerge,
  LuLayers,
  LuListFilter,
  LuPencil,
  LuScissors,
  LuSigma,
  LuSquareFunction,
  LuTable,
  LuTrash2,
  LuUpload,
} from "react-icons/lu";

import { keyedLines, nodeLines } from "../../features/flow/flow-layout.js";

export type FlowNodeType = Node<{ readonly node: GraphNode }, "flow">;

/** The family and the mark of every node kind. */
const KINDS = {
  table: { family: "source", icon: LuTable },
  cte: { family: "source", icon: LuLayers },
  subquery: { family: "source", icon: LuLayers },
  values: { family: "source", icon: LuDatabase },
  function: { family: "source", icon: LuSquareFunction },
  join: { family: "shape", icon: LuGitMerge },
  filter: { family: "filter", icon: LuFilter },
  aggregate: { family: "shape", icon: LuSigma },
  having: { family: "filter", icon: LuListFilter },
  project: { family: "output", icon: LuBraces },
  distinct: { family: "shape", icon: LuCombine },
  sort: { family: "shape", icon: LuArrowDownUp },
  limit: { family: "shape", icon: LuScissors },
  union: { family: "shape", icon: LuCombine },
  insert: { family: "write", icon: LuUpload },
  update: { family: "write", icon: LuPencil },
  delete: { family: "write", icon: LuTrash2 },
  returning: { family: "output", icon: LuBraces },
} as const satisfies Record<GraphNode["kind"], unknown>;

// Written out whole, so Tailwind finds every class: where rows come from, what reshapes them, what
// filters them, what comes out, what writes.
const FAMILIES = {
  source: {
    header: "bg-(--erk-kind-source-soft) text-(--erk-kind-source)",
    border: "border-(--erk-kind-source)/40",
  },
  shape: {
    header: "bg-(--erk-kind-shape-soft) text-(--erk-kind-shape)",
    border: "border-(--erk-kind-shape)/40",
  },
  filter: {
    header: "bg-(--erk-kind-filter-soft) text-(--erk-kind-filter)",
    border: "border-(--erk-kind-filter)/40",
  },
  output: {
    header: "bg-(--erk-kind-output-soft) text-(--erk-kind-output)",
    border: "border-(--erk-kind-output)/40",
  },
  write: {
    header: "bg-(--erk-kind-write-soft) text-(--erk-kind-write)",
    border: "border-(--erk-kind-write)/40",
  },
} as const;

const HANDLE = "pointer-events-none!";

function Line({
  line,
  column,
  relation,
}: {
  readonly line: string;
  readonly column: GraphNode["columns"][number] | undefined;
  readonly relation: boolean;
}) {
  const used = column?.used ?? true;
  return (
    <div
      className={`flex h-[18px] items-center gap-1.5 px-2.5 text-[12.5px] ${used ? "text-(--erk-ink)" : "text-(--erk-faint)"}`}
      title={column?.dataType ?? line}
    >
      {relation ? (
        <span
          className={`size-1.5 shrink-0 rounded-full ${used ? "bg-(--erk-accent)" : "bg-(--erk-line-strong)"}`}
        />
      ) : null}
      <span className="min-w-0 flex-1 truncate">{line}</span>
      {(column?.dataType ?? "") === "" ? null : (
        <span className="shrink-0 text-[9.5px] text-(--erk-faint)">{column?.dataType}</span>
      )}
    </div>
  );
}

function FlowNodeComponent({ data, selected }: NodeProps<FlowNodeType>): ReactNode {
  const { node } = data;
  const kind = KINDS[node.kind];
  const family = FAMILIES[kind.family];
  const Icon = kind.icon;
  const relation = node.kind === "table" || node.kind === "cte" || node.kind === "subquery";
  const lines = nodeLines(node);
  return (
    <div
      className={`w-[240px] overflow-hidden rounded-lg border bg-(--erk-surface) font-(family-name:--erk-font-mono) shadow-sm ${
        selected ? "border-(--erk-accent) ring-[3px] ring-(--erk-accent-soft)" : family.border
      }`}
    >
      <Handle type="target" position={Position.Left} className={HANDLE} />
      <div className={`flex h-[34px] items-center gap-2 px-2.5 ${family.header}`}>
        <Icon size={14} aria-hidden="true" className="shrink-0" />
        <span className="min-w-0 flex-1 truncate text-[13px] font-bold" title={node.label}>
          {node.label}
        </span>
        {node.scope === "main" ? null : (
          <span className="max-w-[80px] truncate text-[9.5px] opacity-70" title={node.scope}>
            {node.scope}
          </span>
        )}
      </div>
      {lines.length === 0 ? null : (
        <div className="py-[5px]">
          {keyedLines(lines).map(({ line, key }, index) => (
            <Line
              key={key}
              line={line}
              column={relation ? node.columns[index] : undefined}
              relation={relation}
            />
          ))}
        </div>
      )}
      <Handle type="source" position={Position.Right} className={HANDLE} />
    </div>
  );
}

/** A step of a statement's data flow: a relation it reads, or a clause that changes the rows. */
export const FlowNode: NamedExoticComponent<NodeProps<FlowNodeType>> = memo(FlowNodeComponent);
