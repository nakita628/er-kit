// What the data views are told of a table's columns: enough to show a cell, edit it and check what
// was typed. Each front end (Prisma, Django, Drizzle) maps its own types onto `input`, so the views
// know a number from a text without knowing any ORM's names for them.

/** How a column is typed in: what an editor offers, and how the text becomes a value. */
export type FieldInput = "text" | "number" | "integer" | "boolean" | "enum";

/** A column of the table being edited. */
export type DataField = {
  readonly name: string;
  readonly input: FieldInput;
  /** NOT NULL: an empty input is a mistake rather than NULL. */
  readonly isRequired: boolean;
  /** Part of the primary key. */
  readonly isId: boolean;
  /** Filled in by the database when left out of an insert (an autoincrement, a default). */
  readonly isGenerated?: boolean;
  readonly isForeignKey?: boolean;
  /** The values an `enum` column takes. */
  readonly options?: readonly string[];
  readonly documentation?: string | null;
};

/** The texts of a row being typed in, by column. */
export type Draft = Readonly<Record<string, string>>;
