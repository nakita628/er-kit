# Changesets

A changeset is a Markdown file in this directory that says which npm packages a pull request
changes, how far each one moves (`patch`, `minor` or `major`), and the line that goes into their
`CHANGELOG.md`. Add one with `pnpm changeset` in every pull request that changes what a package
under `npm/` ships; a change to tests, fixtures, stories, docs or tooling needs none.

```md
---
"er-chart": patch
---

Keep a curved wire level where it leaves a card whose field is the last one.
```

Write the summary for someone reading the changelog: what changed for a user of the package, in
one or two sentences. While the packages are `0.x`, a breaking change is a `minor`.

After a merge to `main`, [release.yml](../.github/workflows/release.yml) opens or updates the
**Version Packages** pull request, which applies every pending changeset: it bumps the versions,
writes each package's `CHANGELOG.md` and deletes the files. It then merges that pull request
itself, with no approval, and publishes the merge to npm once Test passes on it, so a changeset is
released as soon as its pull request merges. Never edit a `version` or a `CHANGELOG.md` by hand.

`pnpm changeset status` lists what is pending.

Only the `package.json` versions move. The Rust crates and the PyPI package take theirs from
`[workspace.package]` in `Cargo.toml`: bump it by hand in a pull request, and release.yml
publishes the wheels to PyPI when that version is not there yet.
