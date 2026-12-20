import { Handle, Position } from "@xyflow/react";
import type { NodeProps } from "@xyflow/react";
import { memo } from "react";
import type { NamedExoticComponent, ReactNode } from "react";

import { CardHeader } from "@/components/ui/card-header.js";
import { FieldIcon } from "@/components/ui/field-icon.js";
import { OpenNodeButton } from "@/components/ui/open-node-button.js";
import type { DiagramIndex, SchemaField } from "@/schema.js";
import type { ModelNodeType } from "@/types.js";
import {
  CARD,
  constraintBadge,
  fieldLineClass,
  fieldTypeClass,
  HANDLE,
  modelCardClass,
  ROW_HANDLE,
  UNIQUE_BADGE,
} from "@/utils/card-classes.js";
import { diagramConstraints, MODEL_HANDLE, uniqueColumns } from "@/utils/engine.js";
import { loopTargetHandle, sourceHandle, targetHandle } from "@/utils/graph.js";
import { fieldDetail, fieldTypeLabel } from "@/utils/labels.js";
import { CONSTRAINT_HEIGHT, fieldRowClass, MODEL_CARD_WIDTH } from "@/utils/sizes.js";

/** The handles a row hangs: a target on the left, a source and a loop target on the right. */
function Handles({ id, className }: { readonly id: string; readonly className: string }) {
  return (
    <>
      <Handle type="target" position={Position.Left} id={targetHandle(id)} className={className} />
      <Handle type="source" position={Position.Right} id={sourceHandle(id)} className={className} />
      <Handle
        type="target"
        position={Position.Right}
        id={loopTargetHandle(id)}
        className={className}
      />
    </>
  );
}

type Keys = { readonly primaryKey: ReadonlySet<string>; readonly unique: ReadonlySet<string> };

function FieldRow({
  field,
  keys,
  read,
}: {
  readonly field: SchemaField;
  readonly keys: Keys;
  /** Whether the statement drawn reads this column; null while none is drawn. */
  readonly read: boolean | null;
}) {
  const detail = fieldDetail(field);
  const isKey = field.isId || keys.primaryKey.has(field.name);
  return (
    <div
      className={`relative px-2.5 hover:bg-(--erk-canvas) ${fieldRowClass(field)}`}
      title={field.documentation ?? undefined}
    >
      <div className={fieldLineClass(read)}>
        <FieldIcon field={field} primaryKey={keys.primaryKey} />
        <span className="min-w-0 flex-1 truncate">{field.name}</span>
        {read === true ? (
          <span
            className="size-1.5 shrink-0 rounded-full bg-(--erk-accent)"
            title="Read by the statement"
          />
        ) : null}
        {keys.unique.has(field.name) && !isKey ? <span className={UNIQUE_BADGE}>UK</span> : null}
        <span className={fieldTypeClass(field.kind)}>{fieldTypeLabel(field)}</span>
      </div>
      {detail === "" ? null : (
        <div className="-mt-[3px] truncate pl-[17px] font-(family-name:--erk-font-sans) text-[10.5px] leading-[14px] text-(--erk-faint)">
          {detail}
        </div>
      )}
      <Handles id={field.name} className={ROW_HANDLE} />
    </div>
  );
}

function Constraints({ constraints }: { readonly constraints: readonly DiagramIndex[] }) {
  if (constraints.length === 0) return null;
  return (
    <div className="border-t border-(--erk-line) pb-2">
      {constraints.map((constraint) => {
        const badge = constraintBadge(constraint.type);
        return (
          <div
            key={`${constraint.type}:${constraint.fields.join(",")}`}
            className={`flex items-center gap-1.5 px-2.5 text-[10.5px] ${CONSTRAINT_HEIGHT}`}
          >
            <span className={badge.className}>{badge.label}</span>
            <span className="min-w-0 truncate text-(--erk-muted)">
              {constraint.fields.join(", ")}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function ModelNodeComponent({ data, selected }: NodeProps<ModelNodeType>): ReactNode {
  const { model, fields, highlight, onOpen } = data;
  const keys = { primaryKey: new Set(model.primaryKey), unique: uniqueColumns(model) };
  // While a statement is drawn, the columns it reads from this table are marked and the rest
  // step back; a card the statement leaves alone is dimmed whole instead.
  const lit = highlight !== null && !highlight.dim;
  return (
    <div className={`${CARD} ${MODEL_CARD_WIDTH} ${modelCardClass(selected, highlight)}`}>
      <CardHeader name={model.name} dbName={model.dbName}>
        <OpenNodeButton node={{ kind: "model", name: model.name }} onOpen={onOpen} />
        <Handles id={MODEL_HANDLE} className={HANDLE} />
      </CardHeader>
      <div className="py-2">
        {fields.map((field) => (
          <FieldRow
            key={field.name}
            field={field}
            keys={keys}
            read={lit ? highlight.used.has(field.name) : null}
          />
        ))}
      </div>
      <Constraints constraints={diagramConstraints(model)} />
    </div>
  );
}

/** A model as a card: a header, a row per scalar field, and its block-level keys and indexes. */
export const ModelNode: NamedExoticComponent<NodeProps<ModelNodeType>> = memo(ModelNodeComponent);
