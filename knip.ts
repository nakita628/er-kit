// Knip finds unused files, dependencies and exports (`pnpm knip`, also part of `pnpm lint`).
// This is the root's own config: each package under npm/ and the Storybook has a knip.ts of its
// own, and `pnpm knip` runs them all. An entry below is something the import graph cannot see,
// with its reason beside it; code that is simply unused is deleted instead.

import type { KnipConfig } from "knip";

export default {
  // What each React package's `build` runs (`node ../../scripts/resolve-aliases.mjs dist`): the
  // path is written from the package, so knip does not find it from here.
  entry: ["scripts/*.mjs"],
  // Installed outside npm: Bazelisk (`.bazelversion`) and uv, which the scripts call.
  ignoreBinaries: ["bazel", "uv"],
  // What `vp lint` runs the type-aware rules with (`options.typeAware` in vite.config.ts):
  // oxlint finds it by name, and nothing imports it.
  ignoreDependencies: ["oxlint-tsgolint"],
  treatConfigHintsAsErrors: true,
} satisfies KnipConfig;
