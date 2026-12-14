import type { DataRow } from "er-data-react";

/** What `SELECT id, email, name, role, posts FROM users …` might come back with. */
export const COLUMNS: readonly string[] = ["id", "email", "name", "role", "posts", "created_at"];

export const ROWS: readonly DataRow[] = [
  {
    id: 1,
    email: "alice@example.com",
    name: "Alice",
    role: "ADMIN",
    posts: 12,
    created_at: "2026-01-04",
  },
  {
    id: 2,
    email: "bob@example.com",
    name: "Bob",
    role: "MEMBER",
    posts: 3,
    created_at: "2026-02-11",
  },
  {
    id: 3,
    email: "carol@example.com",
    name: null,
    role: "MEMBER",
    posts: 0,
    created_at: "2026-03-20",
  },
  {
    id: 4,
    email: "dave@example.com",
    name: "Dave",
    role: "MEMBER",
    posts: 27,
    created_at: "2026-04-02",
  },
  {
    id: 5,
    email: "erin@example.com",
    name: "Erin",
    role: "ADMIN",
    posts: 8,
    created_at: "2026-05-15",
  },
  {
    id: 6,
    email: "frank@example.com",
    name: "Frank",
    role: "MEMBER",
    posts: null,
    created_at: "2026-06-30",
  },
];
