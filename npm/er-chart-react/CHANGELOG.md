# er-chart-react

## 0.3.0

### Minor Changes

- [#16](https://github.com/nakita628/er-kit/pull/16) [`d893400`](https://github.com/nakita628/er-kit/commit/d893400981e35af0221a17e7c36d4a25500aaadf) Thanks [@nakita628](https://github.com/nakita628)! - `fieldTypeLabel` and `fieldDetail` are written in TypeScript and exported from `er-chart-react/labels`, which does not import er-chart: a page that lists fields and draws no diagram no longer loads the WebAssembly module for a label.

## 0.2.0

### Minor Changes

- [#9](https://github.com/nakita628/er-kit/pull/9) [`d8803b0`](https://github.com/nakita628/er-kit/commit/d8803b013eca570ede5a1e0c6ac80f2afdbeee8b) Thanks [@nakita628](https://github.com/nakita628)! - Draw the wires as curves by default. `wireStyle: "orthogonal"` keeps them along the grid, as they were drawn before.

### Patch Changes

- Updated dependencies [[`d8803b0`](https://github.com/nakita628/er-kit/commit/d8803b013eca570ede5a1e0c6ac80f2afdbeee8b)]:
  - er-chart@0.2.0

## 0.1.1

### Patch Changes

- [#7](https://github.com/nakita628/er-kit/pull/7) [`11c64dd`](https://github.com/nakita628/er-kit/commit/11c64dd1da56325c3a07a2ada6a3863a5e31f09d) Thanks [@nakita628](https://github.com/nakita628)! - List keywords and the repository on npm, so the package can be searched for and links to its source.
