import { describe, expect, test } from "vite-plus/test";

import { MODEL_HANDLE } from "../engine/engine.js";
import {
  buildEdges,
  buildNodes,
  cardinalityMarker,
  loopTargetHandle,
  sourceHandle,
  targetHandle,
  diagramInput,
  highlightEdges,
  markerPrefixFor,
  moveNodes,
  positionsOf,
  samePositions,
} from "./graph.js";

type Field = {
  readonly name: string;
  readonly kind: "scalar" | "object" | "enum" | "unsupported";
  readonly type: string;
  readonly isList: boolean;
  readonly isRequired: boolean;
  readonly isId: boolean;
  readonly isUnique: boolean;
  readonly isForeignKey: boolean;
  readonly documentation: string | null;
};

type Index = {
  readonly type: "id" | "normal" | "unique" | "fulltext";
  readonly fields: readonly string[];
};

type Model = {
  readonly name: string;
  readonly dbName: string | null;
  readonly documentation: string | null;
  readonly primaryKey: readonly string[] | null;
  readonly fields: readonly Field[];
  readonly indexes: readonly Index[];
};

type Cardinality = "zero-one" | "one" | "zero-many" | "many";

type Relation = {
  readonly id: string;
  readonly origin: "inferred" | "annotated" | "implicit-many-to-many";
  readonly onDelete: string | null;
  readonly from: {
    readonly model: string;
    readonly field: string;
    readonly cardinality: Cardinality;
  };
  readonly to: {
    readonly model: string;
    readonly field: string;
    readonly cardinality: Cardinality;
  };
};

type EnumBlock = {
  readonly name: string;
  readonly dbName: string | null;
  readonly documentation: string | null;
  readonly values: readonly { readonly name: string; readonly dbName: string | null }[];
};

type Schema = {
  readonly models: readonly Model[];
  readonly relations: readonly Relation[];
  readonly enums: readonly EnumBlock[];
};

function field(name: string, kind: Field["kind"] = "scalar"): Field {
  return {
    name,
    kind,
    type: "String",
    isList: false,
    isRequired: true,
    isId: name === "id",
    isUnique: false,
    isForeignKey: false,
    documentation: null,
  };
}

function model(name: string, fields: Field[], indexes: Model["indexes"] = []): Model {
  return { name, dbName: null, documentation: null, primaryKey: null, fields, indexes };
}

const inferred: Relation = {
  id: "User.id->Post.authorId",
  origin: "inferred",
  from: { model: "User", field: "id", cardinality: "one" },
  to: { model: "Post", field: "authorId", cardinality: "many" },
  onDelete: "SetNull",
};

const manyToMany: Relation = {
  id: "Post.tags<->Tag.posts",
  origin: "implicit-many-to-many",
  from: { model: "Post", field: "tags", cardinality: "many" },
  to: { model: "Tag", field: "posts", cardinality: "many" },
  onDelete: null,
};

const annotated: Relation = {
  id: "User.id->Post.ghost",
  origin: "annotated",
  from: { model: "User", field: "id", cardinality: "zero-one" },
  to: { model: "Post", field: "ghost", cardinality: "zero-many" },
  onDelete: null,
};

const schema: Schema = {
  enums: [],
  models: [
    model("User", [field("id"), field("posts", "object")]),
    model("Post", [field("id"), field("authorId"), field("tags", "object")]),
    model("Tag", [field("id")]),
  ],
  relations: [inferred, manyToMany, annotated],
};

describe("buildEdges of a self relation", () => {
  test("comes back into the right-hand side of the model it left", () => {
    const edges = buildEdges({
      enums: [],
      models: [model("Category", [field("id"), field("parentId")])],
      relations: [
        {
          id: "Category.id->Category.parentId",
          origin: "inferred",
          from: { model: "Category", field: "id", cardinality: "zero-one" },
          to: { model: "Category", field: "parentId", cardinality: "zero-many" },
          onDelete: null,
        },
      ],
    });
    expect(edges.map((edge) => [edge.sourceHandle, edge.targetHandle])).toStrictEqual([
      [sourceHandle("id"), loopTargetHandle("parentId")],
    ]);
  });
});

describe("buildNodes", () => {
  test("creates one node per model and one per enum, at stored or zero positions", () => {
    const nodes = buildNodes(
      {
        ...schema,
        enums: [{ name: "Role", dbName: null, documentation: null, values: [] }],
      },
      { User: { x: 10, y: 20 } },
    );
    expect(nodes.map((n) => [n.id, n.type, n.position])).toStrictEqual([
      ["User", "model", { x: 10, y: 20 }],
      ["Post", "model", { x: 0, y: 0 }],
      ["Tag", "model", { x: 0, y: 0 }],
      ["Role", "enum", { x: 0, y: 0 }],
    ]);
    const first = nodes[0];
    expect(
      first?.type === "model" ? first.data.fields.map((entry) => entry.name) : [],
    ).toStrictEqual(["id"]);
  });

  test("links an enum-typed field to the card of its enum", () => {
    const withEnum: Schema = {
      relations: [],
      enums: [{ name: "Role", dbName: null, documentation: null, values: [] }],
      models: [model("User", [field("id"), { ...field("role", "enum"), type: "Role" }])],
    };
    expect(
      buildEdges(withEnum).map((edge) => [
        edge.id,
        edge.source,
        edge.sourceHandle,
        edge.target,
        edge.data?.["kind"],
      ]),
    ).toStrictEqual([["User.role->Role", "User", sourceHandle("role"), "Role", "enum"]]);
  });
});

describe("buildEdges", () => {
  test("connects field handles for foreign keys and header handles otherwise", () => {
    expect(
      buildEdges(schema).map((edge) => [
        edge.id,
        edge.source,
        edge.sourceHandle,
        edge.target,
        edge.targetHandle,
        edge.data?.["kind"],
      ]),
    ).toStrictEqual([
      [
        "User.id->Post.authorId",
        "User",
        sourceHandle("id"),
        "Post",
        targetHandle("authorId"),
        "inferred",
      ],
      [
        "Post.tags<->Tag.posts",
        "Post",
        sourceHandle(MODEL_HANDLE),
        "Tag",
        targetHandle(MODEL_HANDLE),
        "implicit-many-to-many",
      ],
      [
        "User.id->Post.ghost",
        "User",
        sourceHandle(MODEL_HANDLE),
        "Post",
        targetHandle(MODEL_HANDLE),
        "annotated",
      ],
    ]);
  });

  test("marks both ends with the IE symbol of their cardinality", () => {
    expect(buildEdges(schema).map((edge) => [edge.markerStart, edge.markerEnd])).toStrictEqual([
      ["erk-one", "erk-many"],
      ["erk-many", "erk-many"],
      ["erk-zero-one", "erk-zero-many"],
    ]);
  });
});

describe("edge captions", () => {
  // The caption travels as lines in the edge data; the label layer draws them over the models.
  test("carries the caption of the relation", () => {
    const captions = buildEdges({
      ...schema,
      relations: [inferred, { ...inferred, id: "User.id->Post.editorId" }],
    }).map((edge) => edge.data?.["caption"]);
    expect(captions).toStrictEqual([
      ["one to many", "on delete set null"],
      ["one to many", "on delete set null"],
    ]);
  });
});

describe("highlightEdges", () => {
  test("leaves the edges untouched when nothing is selected", () => {
    const edges = buildEdges(schema);
    expect(highlightEdges(edges, [])).toStrictEqual(edges);
  });

  test("highlights edges touching a selected model and dims the rest", () => {
    expect(
      highlightEdges(buildEdges(schema), ["Tag"]).map((edge) => [edge.id, edge.data?.["emphasis"]]),
    ).toStrictEqual([
      ["User.id->Post.authorId", "dimmed"],
      ["Post.tags<->Tag.posts", "highlighted"],
      ["User.id->Post.ghost", "dimmed"],
    ]);
  });
});

describe("positionsOf", () => {
  test("reads every card back as the positions a host keeps", () => {
    const nodes = buildNodes(schema, { User: { x: 20, y: 40 }, Post: { x: 400, y: 40 } });
    expect(positionsOf(nodes)).toStrictEqual({
      User: { x: 20, y: 40 },
      Post: { x: 400, y: 40 },
      Tag: { x: 0, y: 0 },
    });
  });
});

describe("diagramInput", () => {
  test("draws the schema with the cards where they are now, in the theme asked for", () => {
    const nodes = buildNodes(schema, { User: { x: 20, y: 40 }, Post: { x: 400, y: 40 } });
    expect(diagramInput(schema, nodes, "dark")).toStrictEqual({
      models: schema.models,
      relations: schema.relations,
      enums: schema.enums,
      positions: { User: { x: 20, y: 40 }, Post: { x: 400, y: 40 }, Tag: { x: 0, y: 0 } },
      theme: "dark",
      wireStyle: "curved",
      palette: {},
    });
  });

  test("draws the wires the way the canvas does", () => {
    const nodes = buildNodes(schema, {});
    expect(diagramInput(schema, nodes, "light", {}, "orthogonal").wireStyle).toBe("orthogonal");
  });

  test("draws with the host’s colours, as the canvas does", () => {
    const nodes = buildNodes(schema, {});
    expect(diagramInput(schema, nodes, "light", { node: "#123456" }).palette).toStrictEqual({
      node: "#123456",
    });
  });
});

describe("moveNodes", () => {
  const nodes = buildNodes(schema, { User: { x: 20, y: 40 }, Post: { x: 400, y: 40 } });

  test("moves every card the layout places, and leaves the rest where they are", () => {
    expect(
      positionsOf(moveNodes(nodes, { User: { x: 0, y: 0 }, Tag: { x: 800, y: 0 } })),
    ).toStrictEqual({ User: { x: 0, y: 0 }, Post: { x: 400, y: 40 }, Tag: { x: 800, y: 0 } });
  });

  test("leaves the cards it was handed as they were", () => {
    moveNodes(nodes, { User: { x: 0, y: 0 } });
    expect(positionsOf(nodes)["User"]).toStrictEqual({ x: 20, y: 40 });
  });
});

describe("samePositions", () => {
  const here = { User: { x: 0, y: 0 }, Post: { x: 400, y: 0 } };

  test("holds for the same cards at the same places", () => {
    expect(samePositions(here, { Post: { x: 400, y: 0 }, User: { x: 0, y: 0 } })).toBe(true);
  });

  test.each([
    ["a card moved", { User: { x: 0, y: 20 }, Post: { x: 400, y: 0 } }],
    ["a card is missing", { User: { x: 0, y: 0 } }],
    ["a card is new", { ...here, Tag: { x: 800, y: 0 } }],
  ])("breaks when %s", (_change, there) => {
    expect(samePositions(here, there)).toBe(false);
  });
});

describe("buildEdges of relations it cannot draw", () => {
  test("leaves out a relation to a model the schema does not have", () => {
    const ghost = {
      ...inferred,
      id: "User.id->Ghost.userId",
      to: { ...inferred.to, model: "Ghost" },
    };
    expect(
      buildEdges({ ...schema, relations: [inferred, ghost] })
        .filter((edge) => edge.data?.["kind"] !== "enum")
        .map((edge) => edge.id),
    ).toStrictEqual([inferred.id]);
  });

  test("draws one edge per relation id", () => {
    expect(
      buildEdges({ ...schema, relations: [inferred, { ...inferred }] })
        .filter((edge) => edge.data?.["kind"] !== "enum")
        .map((edge) => edge.id),
    ).toStrictEqual([inferred.id]);
  });
});

describe("the marker ids", () => {
  test("names a canvas’s markers under its own prefix", () => {
    const [edge] = buildEdges({ ...schema, relations: [inferred] }, "erk-a");
    expect([edge?.markerStart, edge?.markerEnd]).toStrictEqual([
      cardinalityMarker(inferred.from.cardinality, "erk-a"),
      cardinalityMarker(inferred.to.cardinality, "erk-a"),
    ]);
  });

  test("makes a React id fit for url(#…)", () => {
    expect([
      markerPrefixFor("«r1»"),
      markerPrefixFor(":r2:"),
      markerPrefixFor("_r_3_"),
    ]).toStrictEqual(["erk-r1", "erk-r2", "erk-_r_3_"]);
  });
});
