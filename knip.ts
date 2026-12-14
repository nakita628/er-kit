// Knip finds unused files, dependencies and exports (`pnpm knip`, also part of `pnpm lint`).
// An entry below is something the import graph cannot see, with its reason beside it; code that
// is simply unused is deleted instead.

import type { KnipConfig } from "knip";

export default {
  workspaces: {
    ".": {
      // Installed outside npm: Bazelisk (`.bazelversion`) and uv, which the scripts call.
      ignoreBinaries: ["bazel", "uv"],
      // What `vp lint` runs the type-aware rules with (`options.typeAware` in vite.config.ts):
      // oxlint finds it by name, and nothing imports it.
      ignoreDependencies: ["oxlint-tsgolint"],
    },
    "npm/*": {
      // The same, in each package's own vite.config.ts.
      ignoreDependencies: ["oxlint-tsgolint"],
    },
    storybook: {},
  },
  treatConfigHintsAsErrors: true,
} satisfies KnipConfig;
