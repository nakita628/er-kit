import { describe, expect, test } from "vite-plus/test";

import type { CanvasRelation, CanvasSchema } from "../../types.js";
import { cardAnchor, relationsOf } from "./list.js";

function relation(id: string, from: [string, string], to: [string, string]): CanvasRelation {
  return {
    id,
    origin: "inferred",
    onDelete: "Cascade",
    from: { model: from[0], field: from[1], cardinality: "one" },
    to: { model: to[0], field: to[1], cardinality: "zero-many" },
  };
}

function model(name: string) {
  return { name, dbName: null, primaryKey: null, fields: [] };
}

const schema: CanvasSchema = {
  models: [model("User"), model("Post"), model("Comment")],
  enums: [],
  relations: [
    relation("Post.authorId->User.id", ["User", "id"], ["Post", "authorId"]),
    relation("Comment.postId->Post.id", ["Post", "id"], ["Comment", "postId"]),
    relation("Comment.parentId->Comment.id", ["Comment", "id"], ["Comment", "parentId"]),
    relation("Ghost.userId->User.id", ["User", "id"], ["Ghost", "userId"]),
    {
      ...relation("Post.tags<->User.posts", ["Post", "tags"], ["User", "posts"]),
      origin: "implicit-many-to-many",
    },
  ],
};

describe("relationsOf", () => {
  test("lists the keys a model holds first, then the relations that point at it", () => {
    expect(
      relationsOf(schema, "Post").map(({ direction, other, field }) => [direction, other, field]),
    ).toStrictEqual([
      ["to", "User", "authorId"],
      ["from", "Comment", "id"],
      ["both", "User", "tags"],
    ]);
  });

  test("lists a self relation once", () => {
    expect(
      relationsOf(schema, "Comment").map(({ direction, other }) => [direction, other]),
    ).toStrictEqual([
      ["to", "Post"],
      ["self", "Comment"],
    ]);
  });

  test("says each relation the way the diagram captions it", () => {
    expect(relationsOf(schema, "User")[0]?.caption).toStrictEqual([
      "one to many",
      "on delete cascade",
    ]);
  });

  test("leaves out a relation to a model the schema does not have", () => {
    expect(relationsOf(schema, "User").map((entry) => entry.other)).toStrictEqual(["Post", "Post"]);
  });

  test("lists a many-to-many both ways, from either end", () => {
    expect(
      relationsOf(schema, "User")
        .filter((entry) => entry.direction === "both")
        .map(({ other, field }) => [other, field]),
    ).toStrictEqual([["Post", "posts"]]);
  });
});

describe("cardAnchor", () => {
  test("makes an id a fragment link can name, unique to the canvas", () => {
    expect([cardAnchor("erk-r1", "User"), cardAnchor("erk-r1", "order item")]).toStrictEqual([
      "erk-r1-card-User",
      "erk-r1-card-order_item",
    ]);
  });
});
