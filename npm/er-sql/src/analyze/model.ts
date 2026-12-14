// The shapes of an analysis: what `analyze` hands back for every statement, and the schema it
// reads. The public face of the package.
import type { Range } from "../ast.js";
import type { Dialect } from "../types.js";

export type SchemaColumn = {
  readonly name: string;
  readonly dataType: string;
  readonly nullable: boolean;
};

export type SchemaTable = {
  readonly name: string;
  readonly columns: readonly SchemaColumn[];
};

export type AnalysisSchema = {
  readonly dialect: Dialect;
  readonly tables: readonly SchemaTable[];
};

export type NodeKind =
  | "table"
  | "cte"
  | "subquery"
  | "values"
  | "function"
  | "join"
  | "filter"
  | "aggregate"
  | "having"
  | "project"
  | "distinct"
  | "sort"
  | "limit"
  | "union"
  | "insert"
  | "update"
  | "delete"
  | "returning";

export type NodeColumn = {
  readonly name: string;
  readonly dataType: string | null;
  readonly used: boolean;
};

export type GraphNode = {
  readonly id: string;
  readonly kind: NodeKind;
  readonly label: string;
  readonly details: readonly string[];
  readonly range: Range | null;
  readonly scope: string;
  readonly columns: readonly NodeColumn[];
};

export type GraphEdge = {
  readonly id: string;
  readonly source: string;
  readonly target: string;
  readonly label: string | null;
  readonly kind: "flow" | "lookup";
};

export type ColumnSource = { readonly table: string; readonly column: string };

export type OutputColumn = {
  readonly name: string;
  readonly expression: string;
  readonly dataType: string | null;
  readonly tsType: string;
  readonly nullable: boolean | null;
  readonly sources: readonly ColumnSource[];
};

export type TableRef = {
  readonly nodeId: string;
  readonly name: string;
  readonly alias: string | null;
  readonly scope: string;
  readonly known: boolean;
  readonly columnsUsed: readonly string[];
  readonly range: Range;
};

export type Parameter = {
  readonly index: number;
  readonly placeholder: string;
  readonly dataType: string | null;
  readonly tsType: string;
  readonly nullable: boolean | null;
  readonly context: string;
};

export type Diagnostic = {
  readonly severity: "error" | "warning" | "info";
  readonly message: string;
  readonly range: Range | null;
};

export type StatementKind = "select" | "insert" | "update" | "delete" | "other" | "invalid";

export type StatementAnalysis = {
  readonly kind: StatementKind;
  readonly text: string;
  readonly range: Range;
  readonly nodes: readonly GraphNode[];
  readonly edges: readonly GraphEdge[];
  readonly tables: readonly TableRef[];
  readonly columns: readonly OutputColumn[];
  readonly parameters: readonly Parameter[];
  readonly diagnostics: readonly Diagnostic[];
  readonly rowType: string;
  readonly paramsType: string;
};

export type Analysis = { readonly statements: readonly StatementAnalysis[] };
