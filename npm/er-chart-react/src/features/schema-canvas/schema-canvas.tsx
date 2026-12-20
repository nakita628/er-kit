import { toast } from "@heroui/react";
import { memo, useId, useState } from "react";
import type { NamedExoticComponent, ReactNode } from "react";

import { SchemaList } from "@/components/schema-list.js";
import { DiagramToolbar } from "@/components/ui/diagram-toolbar.js";
import { ViewSwitch } from "@/components/ui/view-switch.js";
import { DiagramCanvas } from "@/features/diagram/diagram-canvas.js";
import type { SchemaCanvasActions } from "@/features/diagram/use-actions.js";
import { useWidth } from "@/features/responsive/use-width.js";
import type { DiagramTheme, LayoutPositions, Palette, WireStyle } from "@/schema.js";
import type { CanvasSchema, DiagramNodeRef, SchemaHighlight, SchemaView } from "@/types.js";
import { markerPrefixFor } from "@/utils/graph.js";
import { canvasVariables } from "@/utils/theme/canvas-variables.js";
import { resolvePalette } from "@/utils/theme/index.js";
import { offersSwitch, resolveView } from "@/utils/view.js";
import type { ViewSetting } from "@/utils/view.js";

const NO_POSITIONS: LayoutPositions = {};
const NO_PALETTE: Partial<Palette> = {};

export type SchemaCanvasProps = {
  readonly schema: CanvasSchema;
  /**
   * Where the cards were left last time, read whenever the models, relations or enums change. A
   * card it does not place is laid out automatically.
   */
  readonly positions?: LayoutPositions;
  /** Called with every card's position once one is dragged, or the layout is redone. */
  readonly onPositionsChange?: (positions: LayoutPositions) => void;
  readonly theme?: DiagramTheme;
  /**
   * How the wires run: `curved` (the default) from field to field in a smooth curve, `orthogonal`
   * along the grid and round the cards. The downloads are drawn the same way.
   */
  readonly wireStyle?: WireStyle;
  /**
   * Colours to draw with in place of the theme's own (any of PALETTES' keys); the downloads are
   * painted with them too. Pass a stable object: a new one repaints the canvas.
   */
  readonly palette?: Partial<Palette>;
  /** A card to bring into view. */
  readonly focus?: string | null;
  /** A card to select, as a click would. */
  readonly selected?: string | null;
  /** The tables and columns a statement touches, to light up; the rest are dimmed. */
  readonly touched?: SchemaHighlight | null;
  /** Draws an open button on every card, and is called with the card it was pressed on. */
  readonly onOpenNode?: (node: DiagramNodeRef) => void;
  /**
   * What sits in the top-right corner, given what it can do; `<DiagramToolbar>` unless given,
   * nothing when null.
   */
  readonly toolbar?: ((actions: SchemaCanvasActions) => ReactNode) | null;
  /** The downloaded file's name, without the extension. */
  readonly fileName?: string;
  /** Called when a PNG could not be drawn; a HeroUI toast unless given. */
  readonly onExportError?: (error: unknown) => void;
  readonly minimap?: boolean;
  readonly controls?: boolean;
  /**
   * How the schema is shown. `auto` (the default) starts a narrow canvas (below 28rem, a phone)
   * on a list of cards that fold shut and a wide one on the diagram, and offers a narrow canvas the
   * switch between the two; `diagram` or `list` keeps to that one, with no switch.
   */
  readonly view?: ViewSetting;
  readonly className?: string;
};

function defaultToolbar(actions: SchemaCanvasActions): ReactNode {
  return <DiagramToolbar {...actions} />;
}

function toastExportError() {
  toast.danger("The diagram could not be exported.");
}

function SchemaCanvasComponent({
  schema,
  positions = NO_POSITIONS,
  onPositionsChange,
  theme = "light",
  wireStyle = "curved",
  palette = NO_PALETTE,
  focus = null,
  selected = null,
  touched = null,
  onOpenNode,
  toolbar = defaultToolbar,
  fileName = "schema",
  onExportError = toastExportError,
  minimap = true,
  controls = true,
  view = "auto",
  className = "",
}: SchemaCanvasProps): ReactNode {
  const [ref, width] = useWidth<HTMLDivElement>();
  // The view the user switched to, if they did; the canvas's width decides until then.
  const [chosen, setChosen] = useState<SchemaView | null>(null);
  const shown = resolveView(view, chosen, width);
  const viewSwitch =
    offersSwitch(view, width) && shown !== null ? (
      <ViewSwitch view={shown} onChange={setChosen} />
    ) : null;
  // Card ids are global to the page: each canvas links its list under a prefix of its own.
  const anchorPrefix = markerPrefixFor(useId());
  return (
    <div
      ref={ref}
      className={`@container relative size-full min-h-0 bg-(--erk-canvas) font-(family-name:--erk-font-sans) text-(--erk-ink) ${shown === "list" ? "overflow-y-auto" : ""} ${className}`.trim()}
      style={canvasVariables(resolvePalette(theme, palette))}
    >
      {shown === "list" ? (
        <>
          {viewSwitch === null ? null : (
            <div className="sticky top-0 z-10 flex bg-(--erk-canvas) px-3 pt-3">{viewSwitch}</div>
          )}
          <SchemaList schema={schema} onOpen={onOpenNode ?? null} anchorPrefix={anchorPrefix} />
        </>
      ) : null}
      {shown === "diagram" ? (
        <DiagramCanvas
          schema={schema}
          positions={positions}
          onPositionsChange={onPositionsChange}
          theme={theme}
          wireStyle={wireStyle}
          palette={palette}
          focus={focus}
          selected={selected}
          touched={touched}
          onOpenNode={onOpenNode}
          toolbar={toolbar}
          fileName={fileName}
          onExportError={onExportError}
          minimap={minimap}
          controls={controls}
          viewSwitch={viewSwitch}
        />
      ) : null}
    </div>
  );
}

/**
 * The ER diagram as cards on a canvas: dragged where you want them, laid out again with Auto
 * layout, the relations of a selected card picked out, and downloaded as the same drawing
 * `renderDiagramSvg` writes. On a canvas too narrow to read a diagram on (a phone), it starts on a
 * list of cards that fold shut instead, with a switch to the diagram. It fills its parent; give
 * the parent a height.
 *
 * The one stateful component of the package: the cards, edges and toolbar it draws are pure.
 * Memoized: an editor re-renders on every keystroke, and the canvas only needs to when what it
 * was handed changed.
 */
export const SchemaCanvas: NamedExoticComponent<SchemaCanvasProps> = memo(SchemaCanvasComponent);
