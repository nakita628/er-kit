import "./preview.css";
import { canvasVariables, resolvePalette } from "er-diagram-react";
import type { Decorator, Preview } from "@storybook/react-vite";

/**
 * Every story on the canvas colours of the theme picked in the toolbar: the cards read their
 * colours from the `--erk-*` properties <SchemaCanvas> sets, so a card shown alone needs them too.
 * It is a size container as well: the toolbar answers to the width it is given, as on a canvas.
 */
const withTheme: Decorator = (Story, context) => {
  const theme = context.globals["theme"] === "dark" ? "dark" : "light";
  return (
    <div
      className={`@container min-h-dvh bg-(--erk-canvas) p-6 text-(--erk-ink) ${theme === "dark" ? "dark" : ""}`}
      style={canvasVariables(resolvePalette(theme))}
    >
      <Story />
    </div>
  );
};

const preview: Preview = {
  decorators: [withTheme],
  globalTypes: {
    theme: {
      description: "The canvas palette",
      toolbar: { title: "Theme", icon: "mirror", items: ["light", "dark"], dynamicTitle: true },
    },
  },
  initialGlobals: { theme: "light" },
  parameters: { layout: "fullscreen" },
};

export default preview;
