import type { StorybookConfig } from "@storybook/react-vite";
import tailwindcss from "@tailwindcss/vite";

// The pure components of er-chart-react and er-sql-react, one state per story, and the canvas they make up. No
// addons: the toolbar's theme switch and the controls are Storybook's own.
const config: StorybookConfig = {
  framework: "@storybook/react-vite",
  stories: ["../src/**/*.stories.tsx"],
  core: { disableTelemetry: true },
  // The packages are bundled from their sources, where `@/x` is the importing package's own
  // src/x: Vite reads that from the tsconfig.json nearest the file that imports it.
  viteFinal: (vite) => ({
    ...vite,
    plugins: [...(vite.plugins ?? []), tailwindcss()],
    resolve: { ...vite.resolve, tsconfigPaths: true },
  }),
};

export default config;
