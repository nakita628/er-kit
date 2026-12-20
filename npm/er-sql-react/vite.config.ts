import { defineConfig } from "vite-plus";

// How src is laid out, and what lint holds each part to:
//
//   components/ui/  pure components with one job each, which use no other component
//   components/     pure components put together from those
//   features/       one folder a feature: its state, its effects, what it asks the browser
//   utils/          logic, one job a file: pure functions and the shapes they work on
//   types.ts        the shapes more than one of them shares
//
// A dependency runs one way: features -> components -> components/ui, and each of them -> utils.
// An override's `no-restricted-imports` replaces the one before it whole, so every override
// below lists all that it forbids.

// Why: a file is named by where it is, not by where its importer sits. It moves without its
//      imports breaking, and no relative path walks round the rules below.
// No:  import { x } from "../../utils/x.js";    import { X } from "./ui/x.js";
// Yes: import { x } from "@/utils/x.js";        import { X } from "@/components/ui/x.js";
//      import { y } from "./y.js";              (the file's own folder)
const relativeImport = {
  regex: "^(\\.\\.(/|$)|\\./.+/)",
  message:
    "Only a file's own folder is imported with ./. Reach any other folder by the alias: @/components/, @/features/, @/utils/, @/types.js.",
};

// Why: a feature puts components and utils together, and nothing below it reaches back up: a
//      component is drawn, and a util is run, without any feature's state.
// No:  import { useWidth } from "@/features/responsive/use-width.js";   (in components/, utils/)
// Yes: the feature calls the hook and hands what it gives on as a prop or an argument.
const featureImport = {
  regex: "^@/features/",
  message:
    "Only a feature depends on a feature. Hand what it works out to a component as props, and put the logic both need in utils/.",
};

// Why: a util is logic alone, so it draws nothing.
// No:  import { X } from "@/components/ui/x.js";   (in utils/, types.ts)
const componentImport = {
  regex: "^@/components/",
  message: "utils/ and types.ts hold logic and shapes only: they depend on no component.",
};

// Why: components/ui/ holds the parts with one job. A part made of other parts is a composite,
//      and belongs in components/.
// No:  import { X } from "./x.js";   import { X } from "@/components/ui/x.js";   (in components/ui/)
const otherComponentImport = {
  regex: "^(@/components/|\\./)",
  message:
    "components/ui/ holds single-purpose parts that use no other component. Put a part made of several in components/.",
};

// Why: a component and a util give the same output for the same input. What keeps state, reads
//      a context or runs an effect lives in features/.
// No:  const [open, setOpen] = useState(false);   (in components/, utils/)
// Yes: readonly open: boolean; readonly onOpenChange: (open: boolean) => void;   (props)
//      useMemo, useCallback and useId stay allowed: they keep nothing of their own.
const pureMessage =
  "components/ and utils/ are pure: the same input gives the same output. Keep state, refs, context and effects in features/ and hand the result on as props or arguments.";
const impureImports = [
  {
    name: "react",
    importNames: [
      "use",
      "useActionState",
      "useContext",
      "useDeferredValue",
      "useEffect",
      "useEffectEvent",
      "useImperativeHandle",
      "useInsertionEffect",
      "useLayoutEffect",
      "useOptimistic",
      "useReducer",
      "useRef",
      "useState",
      "useSyncExternalStore",
      "useTransition",
    ],
    message: pureMessage,
  },
  { name: "react-dom", importNames: ["useFormState", "useFormStatus"], message: pureMessage },
  // React Flow's hooks read the canvas's store: a node or an edge is handed what it draws.
  {
    name: "@xyflow/react",
    importNames: [
      "useConnection",
      "useEdges",
      "useEdgesState",
      "useHandleConnections",
      "useInternalNode",
      "useKeyPress",
      "useNodeConnections",
      "useNodeId",
      "useNodes",
      "useNodesData",
      "useNodesInitialized",
      "useNodesState",
      "useOnSelectionChange",
      "useOnViewportChange",
      "useReactFlow",
      "useStore",
      "useStoreApi",
      "useUpdateNodeInternals",
      "useViewport",
    ],
    message: pureMessage,
  },
];

// Why: what a function reads or changes outside itself (the page, storage, the clock, the
//      network) makes its output depend on more than its input.
// No:  const narrow = window.innerWidth < 640;   (in components/, utils/)
// Yes: readonly narrow: boolean;                 (a prop: the feature measures the width)
const outsideWorld = [
  "window",
  "document",
  "globalThis",
  "navigator",
  "location",
  "history",
  "localStorage",
  "sessionStorage",
  "matchMedia",
  "fetch",
  "setTimeout",
  "setInterval",
  "requestAnimationFrame",
  "ResizeObserver",
  "IntersectionObserver",
  "MutationObserver",
].map((name) => ({
  name,
  message:
    "components/ and utils/ are pure. Ask the browser in features/ and hand what it says on as props or arguments.",
}));

// er-sql-react is React components on CodeMirror and React Flow: the React and accessibility
// rules apply.
export default defineConfig({
  // `@/x` is this package's own src/x (tsconfig.json `paths`), for the tests as for tsc.
  resolve: { tsconfigPaths: true },
  fmt: {
    printWidth: 100,
    ignorePatterns: ["**/node_modules/**", "**/dist/**"],
  },
  test: {
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    passWithNoTests: false,
  },
  lint: {
    ignorePatterns: ["**/node_modules/**", "**/dist/**"],
    // Setting `plugins` replaces oxlint's default list, so the defaults are restated.
    plugins: [
      "eslint",
      "typescript",
      "unicorn",
      "oxc",
      "import",
      "promise",
      "vitest",
      "react",
      "jsx-a11y",
    ],
    env: { browser: true, node: true, es2024: true },
    options: {
      // Type-aware rules and the compiler's own diagnostics (oxlint-tsgolint).
      typeAware: true,
      typeCheck: true,
      // A disable comment that silences nothing is an error, so none outlives its reason.
      reportUnusedDisableDirectives: "error",
      denyWarnings: true,
    },
    categories: {
      correctness: "error",
      suspicious: "error",
      perf: "error",
      pedantic: "error",
    },
    rules: {
      // The language itself: no loose equality, no reassigned parameters, no code that says less than it could.
      eqeqeq: "error",
      "no-var": "error",
      "prefer-const": "error",
      "no-console": "error",
      "no-param-reassign": ["error", { props: true }],
      "no-implicit-coercion": "error",
      "no-plusplus": "error",
      "no-multi-assign": "error",
      "no-return-assign": "error",
      "default-param-last": "error",
      "prefer-template": "error",
      "prefer-object-spread": "error",
      "prefer-spread": "error",
      "prefer-rest-params": "error",
      "max-lines-per-function": "off",
      "max-lines": "off",
      radix: "error",
      "array-callback-return": "error",
      "no-self-compare": "error",
      "no-fallthrough": "error",
      "default-case-last": "error",
      "no-throw-literal": "error",
      "require-unicode-regexp": "error",
      complexity: ["error", { max: 15 }],
      "max-depth": ["error", { max: 3 }],
      "max-nested-callbacks": ["error", { max: 3 }],
      "no-else-return": "error",
      "no-lonely-if": "error",
      "no-useless-return": "error",
      "object-shorthand": "error",
      "no-useless-computed-key": "error",
      "no-template-curly-in-string": "error",
      "no-script-url": "error",
      "no-new-func": "error",
      "no-alert": "error",
      "no-promise-executor-return": "error",
      "no-case-declarations": "error",
      "no-constructor-return": "error",
      "no-prototype-builtins": "error",
      "prefer-object-has-own": "error",
      "no-array-constructor": "error",
      "no-object-constructor": "error",
      "no-new-wrappers": "error",
      "no-sequences": "error",
      "no-empty": "error",
      "symbol-description": "error",
      "no-loop-func": "error",
      "no-nested-ternary": "error",

      // The type system, with type information: nothing escapes it and nothing is asserted past it.
      "typescript/no-explicit-any": "error",
      "typescript/no-non-null-assertion": "error",
      "typescript/consistent-type-imports": "error",
      "typescript/consistent-type-definitions": ["error", "type"],
      "typescript/array-type": ["error", { default: "array" }],
      "typescript/no-inferrable-types": "error",
      "typescript/prefer-as-const": "error",
      "typescript/ban-ts-comment": "error",
      "typescript/no-require-imports": "error",
      "typescript/no-deprecated": "error",
      "typescript/no-misused-promises": "error",
      "typescript/switch-exhaustiveness-check": "error",
      "typescript/prefer-nullish-coalescing": [
        "error",
        { ignorePrimitives: { string: true, boolean: true } },
      ],
      "typescript/restrict-plus-operands": [
        "error",
        { allowNumberAndString: false, allowBoolean: false, allowNullish: false },
      ],
      "typescript/prefer-promise-reject-errors": "error",
      "typescript/use-unknown-in-catch-callback-variable": "error",
      "typescript/no-unsafe-function-type": "error",
      "typescript/no-empty-object-type": "error",
      "typescript/return-await": "error",
      "typescript/no-unsafe-assignment": "error",
      "typescript/no-unsafe-member-access": "error",
      "typescript/no-unsafe-return": "error",
      "typescript/no-unsafe-argument": "error",
      "typescript/no-unsafe-call": "error",
      "typescript/strict-boolean-expressions": ["error", { allowNullableObject: false }],
      "typescript/no-confusing-void-expression": "error",
      "typescript/strict-void-return": "error",
      "typescript/prefer-includes": "error",
      "typescript/prefer-find": "error",
      "typescript/prefer-string-starts-ends-with": "error",
      "typescript/no-unnecessary-condition": "error",
      "typescript/consistent-type-exports": "error",
      "typescript/no-invalid-void-type": "error",
      "typescript/no-import-type-side-effects": "error",
      "typescript/prefer-function-type": "error",
      "typescript/consistent-generic-constructors": "error",
      "typescript/unified-signatures": "error",
      "typescript/adjacent-overload-signatures": "error",
      "typescript/ban-tslint-comment": "error",
      "typescript/prefer-reduce-type-parameter": "error",
      "typescript/prefer-readonly": "error",
      "typescript/consistent-type-assertions": ["error", { assertionStyle: "never" }],
      "typescript/prefer-readonly-parameter-types": "off",

      // The newer, plainer way to write the same thing.
      "unicorn/no-array-for-each": "error",
      "unicorn/no-array-reverse": "error",
      "unicorn/no-array-sort": "error",
      "unicorn/no-array-reduce": "off",
      "unicorn/prefer-node-protocol": "error",
      "unicorn/prefer-string-replace-all": "error",
      "unicorn/prefer-at": "error",
      "unicorn/prefer-structured-clone": "error",
      "unicorn/no-null": "off",
      "unicorn/no-abusive-eslint-disable": "error",
      "unicorn/prefer-number-properties": "error",
      "unicorn/throw-new-error": "error",
      "unicorn/no-instanceof-array": "error",
      "unicorn/prefer-string-slice": "error",
      "unicorn/prefer-date-now": "error",
      "unicorn/no-array-callback-reference": "error",
      "unicorn/no-useless-promise-resolve-reject": "error",
      "unicorn/error-message": "error",
      "unicorn/prefer-type-error": "error",
      "unicorn/no-typeof-undefined": "error",
      "unicorn/text-encoding-identifier-case": "error",
      "unicorn/require-array-join-separator": "error",
      "unicorn/no-array-method-this-argument": "error",
      "unicorn/prefer-array-some": "error",
      "unicorn/prefer-array-flat": "error",
      "unicorn/prefer-regexp-test": "error",
      "unicorn/prefer-string-trim-start-end": "error",
      "unicorn/prefer-response-static-json": "error",
      "unicorn/prefer-math-min-max": "error",
      "unicorn/prefer-logical-operator-over-ternary": "error",
      "unicorn/prefer-optional-catch-binding": "error",
      "unicorn/no-unreadable-iife": "error",
      "unicorn/no-await-expression-member": "error",
      "unicorn/no-zero-fractions": "error",
      "unicorn/consistent-empty-array-spread": "error",
      "unicorn/prefer-spread": "error",
      "unicorn/prefer-object-from-entries": "error",

      // Modules: ES modules only, imports first, no cycles.
      "import/no-cycle": "error",
      "import/no-mutable-exports": "error",
      "import/no-duplicates": "error",
      "import/first": "error",
      "import/no-commonjs": "error",
      "import/no-amd": "error",
      "import/no-anonymous-default-export": "error",

      // Promises.
      "promise/param-names": "error",
      "promise/no-return-wrap": "error",
      "promise/no-nesting": "error",
      "promise/prefer-catch": "error",

      // Tests: `test` inside a `describe`, exact matchers, nothing skipped or focused.
      "vitest/no-focused-tests": "error",
      "vitest/no-disabled-tests": "error",
      "vitest/no-identical-title": "error",
      "vitest/expect-expect": "error",
      "vitest/no-conditional-expect": "error",
      "vitest/no-duplicate-hooks": "error",
      "vitest/prefer-hooks-on-top": "error",
      "vitest/no-conditional-in-test": "error",
      "vitest/prefer-to-be": "error",
      "vitest/prefer-to-have-length": "error",
      "vitest/prefer-to-contain": "error",
      "vitest/prefer-comparison-matcher": "error",
      "vitest/prefer-equality-matcher": "error",
      "vitest/no-test-return-statement": "error",
      "vitest/max-nested-describe": "error",
      "vitest/consistent-test-it": ["error", { fn: "test", withinDescribe: "test" }],
      "vitest/require-top-level-describe": "error",
      "vitest/prefer-strict-equal": "error",

      // Components: hooks by their rules, function components, nothing dangerous in the markup.
      "react/rules-of-hooks": "error",
      "react/no-unescaped-entities": "error",
      "react/jsx-fragments": "error",
      "react/function-component-definition": "error",
      "react/button-has-type": "error",
      "react/jsx-no-target-blank": "error",
      "react/no-danger": "error",
      "react/no-unknown-property": "error",
      "react/self-closing-comp": "error",
      "react/jsx-no-useless-fragment": "error",
      "react/jsx-boolean-value": "error",
      "react/jsx-curly-brace-presence": "error",
      "react/hook-use-state": "error",
      "react/checked-requires-onchange-or-readonly": "error",
      "react/no-clone-element": "error",
      "react/no-react-children": "error",
      "react/display-name": "error",
      "react/jsx-pascal-case": "error",
      "react/react-in-jsx-scope": "off",

      // A component's props are optional, so `undefined` is handed on as it is.
      "unicorn/no-useless-undefined": "off",
      // A view is put together from many parts.
      "import/max-dependencies": ["error", { max: 20 }],

      // The layout of src (the top of this file): another folder is reached by its alias.
      "no-restricted-imports": ["error", { patterns: [relativeImport] }],
    },
    overrides: [
      // The shapes at the root of src are read by every part, so they read no part but utils.
      {
        files: ["src/types.ts", "src/schema.ts"],
        rules: {
          "no-restricted-imports": [
            "error",
            { patterns: [relativeImport, featureImport, componentImport] },
          ],
        },
      },
      // utils/: logic alone. No component, no feature, no state, nothing outside the function.
      {
        files: ["src/utils/**"],
        rules: {
          "no-restricted-imports": [
            "error",
            { paths: impureImports, patterns: [relativeImport, featureImport, componentImport] },
          ],
          "no-restricted-globals": ["error", ...outsideWorld],
        },
      },
      // components/: pure components. No feature, no state, nothing outside the function.
      {
        files: ["src/components/**"],
        rules: {
          "no-restricted-imports": [
            "error",
            { paths: impureImports, patterns: [relativeImport, featureImport] },
          ],
          "no-restricted-globals": ["error", ...outsideWorld],
        },
      },
      // components/ui/: the parts with one job. No other component either.
      {
        files: ["src/components/ui/**"],
        rules: {
          "no-restricted-imports": [
            "error",
            {
              paths: impureImports,
              patterns: [relativeImport, featureImport, otherComponentImport],
            },
          ],
        },
      },
      // A part's test sits beside it: it imports the part, and the parts shown with it, by `./`.
      {
        files: ["src/components/ui/**/*.test.tsx"],
        rules: {
          "no-restricted-imports": [
            "error",
            { paths: impureImports, patterns: [relativeImport, featureImport, componentImport] },
          ],
        },
      },
      // A test builds the props a framework would hand it, which takes an assertion, and nests
      // a callback deeper: describe, test, and a map inside a map.
      {
        files: ["**/*.test.ts", "**/*.test.tsx"],
        rules: {
          "typescript/consistent-type-assertions": "off",
          "typescript/no-unsafe-type-assertion": "off",
          "typescript/no-unnecessary-type-parameters": "off",
          "max-nested-callbacks": ["error", { max: 4 }],
        },
      },
      // A component's defaulted props and `??` each count as a branch.
      {
        files: ["**/*.tsx"],
        rules: { complexity: ["error", { max: 25 }] },
      },
      // A component test branches on what was rendered and keeps its helpers beside the cases.
      {
        files: ["**/*.test.ts", "**/*.test.tsx"],
        rules: {
          "vitest/no-conditional-in-test": "off",
          "unicorn/consistent-function-scoping": "off",
        },
      },
    ],
  },
});
