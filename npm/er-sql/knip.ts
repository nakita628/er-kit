// Knip finds unused files, dependencies and exports in this package (`pnpm knip`). An entry
// below is something the import graph cannot see, with its reason beside it; code that is
// simply unused is deleted instead.

import type { KnipConfig } from "knip";

export default {
  // What `vp lint` runs the type-aware rules with (`options.typeAware` in vite.config.ts):
  // oxlint finds it by name, and nothing imports it.
  ignoreDependencies: ["oxlint-tsgolint"],
  treatConfigHintsAsErrors: true,
} satisfies KnipConfig;
