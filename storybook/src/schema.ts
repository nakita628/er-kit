import type { CanvasSchema, SchemaField } from "er-diagram-react";

function field(name: string, type: string, extra: Partial<SchemaField> = {}): SchemaField {
  return {
    name,
    kind: "scalar",
    type,
    isList: false,
    isRequired: true,
    isId: false,
    isForeignKey: false,
    documentation: null,
    ...extra,
  };
}

/** A small blog: what any of the three front ends would hand the canvas. */
export const SCHEMA: CanvasSchema = {
  models: [
    {
      name: "User",
      dbName: "users",
      primaryKey: null,
      documentation: "Someone who can sign in",
      fields: [
        field("id", "Int", { isId: true, attributes: ["@default(autoincrement())"] }),
        field("email", "String", { isUnique: true }),
        field("name", "String", { isRequired: false, documentation: "Shown on posts" }),
        field("role", "Role", { kind: "enum" }),
      ],
    },
    {
      name: "Post",
      dbName: "posts",
      primaryKey: null,
      fields: [
        field("id", "Int", { isId: true }),
        field("title", "String"),
        field("body", "String"),
        field("authorId", "Int", { isForeignKey: true }),
        field("status", "Status", { kind: "enum" }),
      ],
      indexes: [{ type: "normal", fields: ["authorId", "status"] }],
    },
    {
      name: "Comment",
      dbName: null,
      primaryKey: null,
      fields: [
        field("id", "Int", { isId: true }),
        field("postId", "Int", { isForeignKey: true }),
        field("authorId", "Int", { isForeignKey: true }),
        field("parentId", "Int", { isForeignKey: true, isRequired: false }),
        field("body", "String"),
      ],
    },
    {
      name: "Tag",
      dbName: null,
      primaryKey: null,
      fields: [field("id", "Int", { isId: true }), field("label", "String", { isUnique: true })],
    },
  ],
  relations: [
    {
      id: "Post.authorId->User.id",
      origin: "inferred",
      onDelete: "Cascade",
      from: { model: "User", field: "id", cardinality: "one" },
      to: { model: "Post", field: "authorId", cardinality: "zero-many" },
    },
    {
      id: "Comment.postId->Post.id",
      origin: "inferred",
      onDelete: "Cascade",
      from: { model: "Post", field: "id", cardinality: "one" },
      to: { model: "Comment", field: "postId", cardinality: "zero-many" },
    },
    {
      id: "Comment.authorId->User.id",
      origin: "annotated",
      onDelete: null,
      from: { model: "User", field: "id", cardinality: "one" },
      to: { model: "Comment", field: "authorId", cardinality: "zero-many" },
    },
    {
      id: "Comment.parentId->Comment.id",
      origin: "inferred",
      onDelete: "SetNull",
      from: { model: "Comment", field: "id", cardinality: "zero-one" },
      to: { model: "Comment", field: "parentId", cardinality: "zero-many" },
    },
    {
      id: "Post<->Tag",
      origin: "implicit-many-to-many",
      onDelete: null,
      from: { model: "Post", field: "tags", cardinality: "zero-many" },
      to: { model: "Tag", field: "posts", cardinality: "zero-many" },
    },
  ],
  enums: [
    {
      name: "Role",
      dbName: null,
      values: [
        { name: "ADMIN", dbName: null },
        { name: "MEMBER", dbName: null },
      ],
    },
    {
      name: "Status",
      dbName: null,
      values: [
        { name: "DRAFT", dbName: "draft" },
        { name: "PUBLISHED", dbName: "published" },
      ],
    },
  ],
};
