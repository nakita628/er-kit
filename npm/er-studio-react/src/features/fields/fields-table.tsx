import { useEffect, useRef } from "react";
import type { ComponentProps, ReactNode } from "react";

import { FieldsTableView } from "../../components/fields-table-view.js";

/**
 * A model's fields, the one a link named (`highlight`) brought into view: a model of forty fields
 * opens with it below the fold, and another field asked for does not remount the table.
 */
export function FieldsTable(
  props: Omit<ComponentProps<typeof FieldsTableView>, "highlightRef">,
): ReactNode {
  const highlighted = useRef<HTMLTableRowElement | null>(null);
  const highlight = props.highlight ?? null;
  useEffect(() => {
    if (highlight === null) return;
    highlighted.current?.scrollIntoView({ block: "center" });
  }, [highlight]);
  return <FieldsTableView {...props} highlightRef={highlighted} />;
}
