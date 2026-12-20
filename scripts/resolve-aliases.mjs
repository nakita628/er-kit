// Rewrites the `@/` alias in a package's built files.
//
// Inside a package `@/x` is its own src/x (tsconfig.json `paths`). tsc follows that to check the
// code but writes each specifier out as it read it, and nothing maps `@/` for whoever installs
// the package: so every `@/x` under the built directory becomes the relative path to x there.
// It stops the build if a specifier is left over or points at a file that was not built.
//
//   node ../../scripts/resolve-aliases.mjs dist      (from a package, as its `build` does)

import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";

const ALIAS = "@/";

// A module specifier: what follows `from`, a bare `import`, or `import(`.
const SPECIFIER = /(?<lead>\bfrom\s*|\bimport\s*\(?\s*)(?<quote>["'])@\/(?<rest>[^"']+)\k<quote>/gu;

// Anything still quoting the alias once the specifiers are rewritten.
const LEFT_OVER = /["']@\//u;

/**
 * The file a specifier names, as it was built: beside a declaration file sits a declaration.
 *
 * @param {string} file The built file the specifier is written in.
 * @param {string} rest The specifier without its alias: `utils/paging.js`.
 * @returns {string}
 */
function builtName(file, rest) {
  return file.endsWith(".d.ts") ? rest.replace(/\.js$/u, ".d.ts") : rest;
}

/**
 * The specifier for `rest` as `file` reaches it: a relative path, with forward slashes.
 *
 * @param {string} root The built directory, which the alias stands for.
 * @param {string} file The built file the specifier is written in.
 * @param {string} rest The specifier without its alias: `utils/paging.js`.
 * @returns {string}
 */
function relativeSpecifier(root, file, rest) {
  const relative = path
    .relative(path.dirname(file), path.join(root, rest))
    .split(path.sep)
    .join("/");
  return relative.startsWith(".") ? relative : `./${relative}`;
}

/**
 * Rewrites the aliases of one built file.
 *
 * @param {string} root The built directory, which the alias stands for.
 * @param {string} file A built file under it.
 * @returns {{ resolved: number, problems: string[] }} How many specifiers were rewritten, and
 *   what is wrong with the file as it now stands.
 */
function resolveFile(root, file) {
  const problems = [];
  let resolved = 0;
  const text = readFileSync(file, "utf8");
  const rewritten = text.replaceAll(
    SPECIFIER,
    /** @type {(match: string, lead: string, quote: string, rest: string) => string} */
    (_match, lead, quote, rest) => {
      if (!existsSync(path.join(root, builtName(file, rest)))) {
        problems.push(`${file}: ${ALIAS}${rest} names a file that was not built`);
      }
      resolved += 1;
      return `${lead}${quote}${relativeSpecifier(root, file, rest)}${quote}`;
    },
  );
  if (LEFT_OVER.test(rewritten)) {
    problems.push(`${file}: still mentions ${ALIAS} after its imports were rewritten`);
  }
  if (rewritten !== text) {
    writeFileSync(file, rewritten);
  }
  return { resolved, problems };
}

/**
 * Rewrites the aliases of every script and declaration under a built directory.
 *
 * @param {string} root The built directory.
 * @returns {{ resolved: number, files: number, problems: string[] }}
 */
function resolveAliases(root) {
  const files = readdirSync(root, { recursive: true, withFileTypes: true })
    .filter(
      (entry) => entry.isFile() && (entry.name.endsWith(".js") || entry.name.endsWith(".d.ts")),
    )
    .map((entry) => path.join(entry.parentPath, entry.name));
  const problems = [];
  let resolved = 0;
  for (const file of files) {
    const result = resolveFile(root, file);
    resolved += result.resolved;
    problems.push(...result.problems);
  }
  return { resolved, files: files.length, problems };
}

const root = process.argv.at(2);
if (root === undefined || !existsSync(root)) {
  process.stderr.write("usage: node resolve-aliases.mjs <built directory>\n");
  process.exit(1);
}

const { resolved, files, problems } = resolveAliases(root);
if (problems.length > 0) {
  process.stderr.write(`${problems.join("\n")}\n`);
  process.exit(1);
}
process.stdout.write(`resolved ${resolved} ${ALIAS} imports in ${files} files of ${root}\n`);
