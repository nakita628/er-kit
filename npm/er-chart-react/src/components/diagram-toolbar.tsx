import { Button, Tooltip } from "@heroui/react";
import { memo } from "react";
import type { NamedExoticComponent, ReactNode } from "react";
import { LuDownload, LuLayoutGrid } from "react-icons/lu";

// Below a narrow canvas's width (the editor's side panel, a phone) each button keeps the half that
// tells it apart: the downloads their format, since two download arrows alone look the same, and
// Auto layout its icon, its name leaving the screen but not the page, for a screen reader. Measured
// against the canvas, not the window: a canvas can be narrow on a wide screen.
const DOWNLOAD_ICON = "@max-md:hidden";
const LAYOUT_LABEL = "@max-md:sr-only";

export type DiagramToolbarProps = {
  readonly onExportPng: () => void;
  readonly onExportSvg: () => void;
  readonly onRelayout: () => void;
  /** Nothing on the canvas yet: nothing to download. */
  readonly isEmpty: boolean;
  /** A PNG is being drawn. */
  readonly isExporting: boolean;
};

function DiagramToolbarComponent({
  onExportPng,
  onExportSvg,
  onRelayout,
  isEmpty,
  isExporting,
}: DiagramToolbarProps): ReactNode {
  return (
    <div className="flex gap-2">
      <Tooltip>
        <Button variant="outline" onPress={onExportPng} isDisabled={isExporting || isEmpty}>
          <LuDownload size={15} aria-hidden="true" className={DOWNLOAD_ICON} />
          PNG
        </Button>
        <Tooltip.Content>Download the diagram as a PNG image</Tooltip.Content>
      </Tooltip>
      <Tooltip>
        <Button variant="outline" onPress={onExportSvg} isDisabled={isEmpty}>
          <LuDownload size={15} aria-hidden="true" className={DOWNLOAD_ICON} />
          SVG
        </Button>
        <Tooltip.Content>Download the diagram as an SVG image</Tooltip.Content>
      </Tooltip>
      <Button variant="outline" onPress={onRelayout}>
        <LuLayoutGrid size={15} aria-hidden="true" />
        <span className={LAYOUT_LABEL}>Auto layout</span>
      </Button>
    </div>
  );
}

/**
 * The canvas's own buttons, in HeroUI: download as PNG or SVG, and Auto layout. Pure: the canvas
 * hands it what to do (`toolbar` on `<SchemaCanvas>` receives the same actions, for a toolbar of
 * the host's own). Memoized: the canvas re-renders on every frame of a drag, the toolbar's props
 * do not change with it.
 */
export const DiagramToolbar: NamedExoticComponent<DiagramToolbarProps> =
  memo(DiagramToolbarComponent);
