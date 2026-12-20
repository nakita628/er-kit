import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";

import { diagramPngBlob, diagramSvgBlob } from "@/features/export/diagram-blob.js";
import { downloadBlob } from "@/features/export/download.js";
import type { DiagramInput, DiagramTheme, LayoutPositions, Palette, WireStyle } from "@/schema.js";
import type { CanvasSchema, DiagramNodeType } from "@/types.js";
import { autoLayout } from "@/utils/engine.js";
import { diagramInput, moveNodes, positionsOf, samePositions } from "@/utils/graph.js";

/** What a toolbar can do with the canvas: the props `<DiagramToolbar>` takes, and `diagram()`. */
export type SchemaCanvasActions = {
  readonly onExportPng: () => void;
  readonly onExportSvg: () => void;
  readonly onRelayout: () => void;
  readonly isEmpty: boolean;
  readonly isExporting: boolean;
  /** The diagram as it stands, cards where they are now, in the canvas's theme. */
  readonly diagram: () => DiagramInput;
};

type ActionsInput = {
  readonly schema: CanvasSchema;
  readonly nodes: readonly DiagramNodeType[];
  readonly setNodes: (nodes: DiagramNodeType[]) => void;
  readonly theme: DiagramTheme;
  readonly wireStyle: WireStyle;
  readonly palette: Partial<Palette>;
  readonly fileName: string;
  readonly onPositionsChange: ((positions: LayoutPositions) => void) | undefined;
  readonly onExportError: (error: unknown) => void;
  readonly requestFit: (moved: boolean) => void;
};

/**
 * Auto layout and the downloads, with the state a PNG takes to draw.
 *
 * The callbacks read the canvas as it is when they are pressed, through a ref brought up to date
 * after every render, so they are made once: a drag moves the cards on every frame, and a toolbar
 * handed new callbacks on every frame would be drawn again on every frame for nothing.
 */
export function useActions(input: ActionsInput): SchemaCanvasActions {
  const [isExporting, setIsExporting] = useState(false);
  const latest = useRef(input);
  useLayoutEffect(() => {
    latest.current = input;
  });
  const diagram = useCallback(() => {
    const { schema, nodes, theme, palette, wireStyle } = latest.current;
    return diagramInput(schema, nodes, theme, palette, wireStyle);
  }, []);
  const onRelayout = useCallback(() => {
    const { schema, nodes, setNodes, onPositionsChange, requestFit } = latest.current;
    const next = moveNodes(nodes, autoLayout(schema));
    const moved = !samePositions(positionsOf(nodes), positionsOf(next));
    setNodes(next);
    onPositionsChange?.(positionsOf(next));
    // The whole diagram is fitted once the wires are routed for where the cards now are.
    requestFit(moved);
  }, []);
  const exportPng = useCallback(async () => {
    const { fileName, onExportError } = latest.current;
    setIsExporting(true);
    try {
      downloadBlob(`${fileName}.png`, await diagramPngBlob(diagram()));
    } catch (e) {
      onExportError(e);
    } finally {
      setIsExporting(false);
    }
  }, [diagram]);
  const onExportPng = useCallback(() => {
    void exportPng();
  }, [exportPng]);
  const onExportSvg = useCallback(() => {
    downloadBlob(`${latest.current.fileName}.svg`, diagramSvgBlob(diagram()));
  }, [diagram]);
  const isEmpty = input.nodes.length === 0;
  return useMemo(
    () => ({ onExportPng, onExportSvg, onRelayout, isEmpty, isExporting, diagram }),
    [onExportPng, onExportSvg, onRelayout, isEmpty, isExporting, diagram],
  );
}
