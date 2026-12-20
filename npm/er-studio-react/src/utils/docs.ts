// The generated documentation of a schema's client API, as the studios' servers send it, and the
// anchors its sections are found by. Pure.

/** Where a referenced type is declared: scalars and field references have no section of their own. */
export type TypeLocation =
  | "scalar"
  | "inputObjectTypes"
  | "outputObjectTypes"
  | "enumTypes"
  | "fieldRefTypes";

export type DocsTypeRef = {
  readonly type: string;
  readonly isList: boolean;
  readonly location: TypeLocation;
};

export type DocsType = {
  readonly name: string;
  readonly fields: readonly {
    readonly name: string;
    readonly types: readonly DocsTypeRef[];
    readonly nullable: boolean;
  }[];
};

export type DocsEnum = { readonly name: string; readonly values: readonly string[] };

export type DocsField = {
  readonly name: string;
  readonly type: string;
  readonly bareTypeName: string;
  readonly kind: "scalar" | "object" | "enum" | "unsupported";
  readonly directives: readonly string[];
  readonly documentation: string | null;
  readonly required: boolean;
};

export type DocsOperation = {
  readonly name: string;
  readonly description: string;
  /** An example call, as code. */
  readonly usage: string;
  readonly inputs:
    | readonly {
        readonly name: string;
        readonly types: readonly DocsTypeRef[];
        readonly required: boolean;
      }[]
    | null;
  readonly output: {
    readonly type: string | null;
    readonly required: boolean;
    readonly list: boolean;
  };
};

export type DocsModel = {
  readonly name: string;
  readonly documentation: string | null;
  readonly directives: readonly { readonly name: string; readonly values: readonly string[] }[];
  readonly fields: readonly DocsField[];
  readonly operations: readonly DocsOperation[];
};

export type Docs = {
  readonly models: readonly DocsModel[];
  readonly inputTypes: readonly DocsType[];
  readonly outputTypes: readonly DocsType[];
  readonly enumTypes: readonly DocsEnum[];
};

export type SectionKind = "inputType" | "outputType" | "enum";

/** The element id of an input type, output type or enum section. */
export function typeSectionId(kind: SectionKind, name: string): string {
  return `type-${kind}-${name}`;
}

const REF_SECTIONS: Readonly<Record<TypeLocation, SectionKind | null>> = {
  inputObjectTypes: "inputType",
  outputObjectTypes: "outputType",
  enumTypes: "enum",
  scalar: null,
  fieldRefTypes: null,
};

/** The anchor a type reference links to; null for a scalar or a field reference, shown as text. */
export function typeRefAnchor(ref: Pick<DocsTypeRef, "type" | "location">): string | null {
  const kind = REF_SECTIONS[ref.location];
  return kind === null ? null : `#${typeSectionId(kind, ref.type)}`;
}

const FIELD_SECTIONS: Readonly<Record<DocsField["kind"], SectionKind | null>> = {
  object: "outputType",
  enum: "enum",
  scalar: null,
  unsupported: null,
};

/** The anchor a model field's type links to: a relation opens the model's output type, an enum its section. */
export function fieldTypeAnchor(field: Pick<DocsField, "bareTypeName" | "kind">): string | null {
  const kind = FIELD_SECTIONS[field.kind];
  return kind === null ? null : `#${typeSectionId(kind, field.bareTypeName)}`;
}

/** `Int[]` for a list. */
export function refLabel(ref: Pick<DocsTypeRef, "type" | "isList">): string {
  return `${ref.type}${ref.isList ? "[]" : ""}`;
}
