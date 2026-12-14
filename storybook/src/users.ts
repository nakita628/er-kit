import type { DataField, DataRow } from "er-data-react";

/** The columns of the `users` table, as a front end would describe them to the data views. */
export const USER_FIELDS: readonly DataField[] = [
  { name: "id", input: "integer", isRequired: true, isId: true, isGenerated: true },
  { name: "email", input: "text", isRequired: true, isId: false, documentation: "Unique" },
  { name: "name", input: "text", isRequired: false, isId: false },
  { name: "role", input: "enum", isRequired: true, isId: false, options: ["ADMIN", "MEMBER"] },
  { name: "score", input: "number", isRequired: false, isId: false },
  { name: "active", input: "boolean", isRequired: true, isId: false },
];

const NAMES = ["Alice", "Bob", "Carol", "Dave", "Erin", "Frank", "Grace", "Heidi", "Ivan", "Judy"];

/** A `users` table of `count` rows, the way a demo database would have it. */
export function makeUsers(count: number): readonly DataRow[] {
  return Array.from({ length: count }, (_, index) => {
    const name = NAMES[index % NAMES.length] ?? "User";
    return {
      id: index + 1,
      email: `${name.toLowerCase()}${index + 1}@example.com`,
      name: index % 7 === 3 ? null : name,
      role: index % 5 === 0 ? "ADMIN" : "MEMBER",
      score: index % 4 === 2 ? null : Math.round(((index * 37) % 1000) / 10) / 10,
      active: index % 3 !== 1,
    };
  });
}
