import { Handle, Position } from "@xyflow/react";
import type { NodeProps } from "@xyflow/react";
import { memo } from "react";
import type { NamedExoticComponent, ReactNode } from "react";

import { CardHeader } from "@/components/ui/card-header.js";
import { OpenNodeButton } from "@/components/ui/open-node-button.js";
import type { EnumNodeType } from "@/types.js";
import { CARD, cardClass, HANDLE } from "@/utils/card-classes.js";
import { MODEL_HANDLE } from "@/utils/engine.js";
import { targetHandle } from "@/utils/graph.js";
import { ENUM_CARD_WIDTH, ROW_HEIGHT } from "@/utils/sizes.js";

function EnumNodeComponent({ data, selected }: NodeProps<EnumNodeType>): ReactNode {
  const { value, onOpen } = data;
  return (
    <div className={`${CARD} ${ENUM_CARD_WIDTH} ${cardClass(selected)}`}>
      <CardHeader name={value.name} dbName={value.dbName}>
        <Handle
          type="target"
          position={Position.Left}
          id={targetHandle(MODEL_HANDLE)}
          className={HANDLE}
        />
        <span className="rounded-full bg-white/15 px-2 py-px font-(family-name:--erk-font-sans) text-[11px]">
          enum
        </span>
        <OpenNodeButton node={{ kind: "enum", name: value.name }} onOpen={onOpen} />
      </CardHeader>
      <div className="py-2">
        {value.values.map((member) => (
          <div
            key={member.name}
            className={`flex items-center gap-2 px-2.5 text-[12.5px] ${ROW_HEIGHT}`}
          >
            <span className="min-w-0 flex-1 truncate text-(--erk-enum)">{member.name}</span>
            {member.dbName === null || member.dbName === "" ? null : (
              <span className="shrink-0 text-[11px] text-(--erk-faint)">{member.dbName}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/** An enum as a card: a header with an `enum` pill, and a row per value. */
export const EnumNode: NamedExoticComponent<NodeProps<EnumNodeType>> = memo(EnumNodeComponent);
