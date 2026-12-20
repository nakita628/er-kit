// The shapes the studio's parts are handed: where a link leads, a field as the studios show
// it, and a query's run as a studio's server sends it.
import type { SchemaField } from "er-chart-react";
import type { ReactNode } from "react";

// Where a link in the studio leads, said without a router: the host turns each target into its own
// route (TanStack Router, a hash, a callback) through the `LinkRenderer` it hands the components.
export type StudioTarget =
  | { readonly kind: "model"; readonly name: string; readonly field?: string }
  | { readonly kind: "enum"; readonly name: string }
  /** One of the host's own pages, by the id the host gave it. */
  | { readonly kind: "page"; readonly id: string; readonly hash?: string };

export type LinkProps = {
  readonly target: StudioTarget;
  readonly className: string;
  readonly children: ReactNode;
  readonly title?: string;
  readonly "aria-label"?: string;
};

/** The host's link: an anchor (or a router's Link) to the target, with these classes and children. */
export type LinkRenderer = (props: LinkProps) => ReactNode;

/** A field with what the studios show beside it: its attributes and the annotations on it. */
export type StudioField = SchemaField & {
  readonly attributes: readonly string[];
  readonly annotations?: readonly string[];
};

// A query page's run, whatever the ORM: what came back, and the statements the ORM sent for
// it. The language, the completion and the running are each studio's; these shapes are what
// its server hands the page.
export type Dialect = "postgresql" | "mysql" | "sqlite";

/** One statement the ORM sent to the database. */
export type SentStatement = {
  /** As the driver received it. */
  readonly sql: string;
  /** Laid out a clause per line, when the server formats it. */
  readonly formatted?: string;
  readonly params: readonly unknown[];
  readonly durationMs: number;
  /** The rows it returned or changed, when the driver says. */
  readonly rowCount?: number | null;
};

/** What a run came back with. */
export type RunResult = {
  /** The value the call returned: rows, one row, a count, null. */
  readonly result: unknown;
  /** How many rows there were in all (the server may send only the first); null for one value. */
  readonly rowCount: number | null;
  readonly durationMs: number;
  readonly statements: readonly SentStatement[];
};

/** The SQL the text in the editor sends, as it is typed. */
export type SqlPreview = {
  readonly data: {
    readonly statements: readonly SentStatement[];
    readonly durationMs: number;
  } | null;
  /** Why reading it failed, as the host words it. */
  readonly error: string | null;
  /** Why the text shows no SQL as it stands (a write, a problem), when it does not. */
  readonly note: string | null;
  /** Whether `data` is an earlier text's, kept in view under the note. */
  readonly stale: boolean;
  readonly updating: boolean;
};
