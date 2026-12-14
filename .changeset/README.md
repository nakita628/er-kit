# Changesets

A changeset is a Markdown file in this directory that says which npm packages a pull request
changes, how far each one moves (`patch`, `minor` or `major`), and the line that goes into their
`CHANGELOG.md`. Add one with `pnpm changeset` in every pull request that changes what a package
under `npm/` ships; a change to tests, fixtures, stories, docs or tooling needs none.

```md
---
"er-diagram": patch
---

Keep a curved wire level where it leaves a card whose field is the last one.
```

Write the summary for someone reading the changelog: what changed for a user of the package, in
one or two sentences. While the packages are `0.x`, a breaking change is a `minor`.

`pnpm changeset status` lists what is pending. `pnpm version-packages` applies every pending
changeset: it bumps the versions, writes each package's `CHANGELOG.md` and deletes the files. Never
edit a `version` or a `CHANGELOG.md` by hand.

- The changelog links each line to its pull request and commit, which it reads from GitHub, so
  `version-packages` needs a token and commits that are already pushed:
  `GITHUB_TOKEN=$(gh auth token) pnpm version-packages`.
- Only the `package.json` versions move. The Rust crates and the PyPI package take theirs from
  `[workspace.package]` in `Cargo.toml`, which is bumped by hand when `er-diagram` is.
