// A schema with more to it than the blog: a facility-reservation service of sixteen models and
// five enums. It has what trips a diagram up — a hub every table points at, two relations between
// the same pair, a tree, a composite key, a many-to-many with no join model, relations nothing
// backs, a table on its own, long names, and notes in Japanese.
import type { CanvasSchema, SchemaField } from "er-diagram-react";

type Model = CanvasSchema["models"][number];
type Relation = CanvasSchema["relations"][number];
type Extra = Partial<SchemaField>;

function field(name: string, type: string, extra: Extra = {}): SchemaField {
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

const id = () => field("id", "String", { isId: true, attributes: ["@default(cuid())"] });
const ref = (name: string, extra: Extra = {}) =>
  field(name, "String", { isForeignKey: true, ...extra });
const kind = (name: string, type: string) => field(name, type, { kind: "enum" });
const stamps = () => [
  field("createdAt", "DateTime", { attributes: ["@default(now())"] }),
  field("updatedAt", "DateTime", { attributes: ["@updatedAt"] }),
];

function model(
  name: string,
  dbName: string | null,
  fields: readonly SchemaField[],
  extra: Partial<Model> = {},
): Model {
  return { name, dbName, primaryKey: null, fields, ...extra };
}

/** A foreign key: one `parent` row for any number of `child` rows, through `child.column`. */
function owns(
  parent: string,
  child: string,
  column: string,
  extra: Partial<Relation> = {},
): Relation {
  return {
    id: `${child}.${column}->${parent}.id`,
    origin: "inferred",
    onDelete: "Cascade",
    from: { model: parent, field: "id", cardinality: "one" },
    to: { model: child, field: column, cardinality: "zero-many" },
    ...extra,
  };
}

export const COMPLEX_SCHEMA: CanvasSchema = {
  models: [
    model("Organization", "organizations", [
      id(),
      field("name", "String", { documentation: "組織の表示名" }),
      field("slug", "String", { isUnique: true }),
      kind("plan", "Plan"),
      ...stamps(),
    ]),
    model(
      "Operator",
      "operators",
      [
        id(),
        ref("organizationId"),
        field("displayName", "String"),
        field("loginId", "String"),
        kind("role", "OperatorRole"),
        field("isActive", "Boolean", { attributes: ["@default(true)"] }),
        ref("invitedById", { isRequired: false, documentation: "招待したオペレーター" }),
        ...stamps(),
      ],
      {
        indexes: [
          { type: "unique", fields: ["organizationId", "loginId"] },
          { type: "normal", fields: ["organizationId", "role"] },
        ],
      },
    ),
    model(
      "Facility",
      "facilities",
      [
        id(),
        ref("organizationId"),
        ref("categoryId", { isRequired: false }),
        field("code", "String"),
        field("name", "String"),
        kind("status", "FacilityStatus"),
        field("deletedAt", "DateTime", { isRequired: false }),
        ...stamps(),
      ],
      {
        documentation: "予約できる施設",
        indexes: [
          { type: "unique", fields: ["organizationId", "code"] },
          { type: "normal", fields: ["organizationId", "status", "createdAt"] },
        ],
      },
    ),
    model("Category", "categories", [
      id(),
      ref("parentId", { isRequired: false }),
      field("name", "String"),
      field("sortOrder", "Int", { attributes: ["@default(0)"] }),
    ]),
    model("Tag", null, [id(), field("label", "String", { isUnique: true })]),
    model(
      "Space",
      "spaces",
      [
        id(),
        ref("facilityId"),
        field("code", "String"),
        field("capacity", "Int"),
        field("isAvailable", "Boolean", { attributes: ["@default(true)"] }),
        field("equipment", "String", { isList: true }),
      ],
      { indexes: [{ type: "unique", fields: ["facilityId", "code"] }] },
    ),
    model("Customer", "customers", [
      id(),
      ref("organizationId"),
      field("email", "String", { isUnique: true }),
      field("fullName", "String"),
      field("phoneNumber", "String", { isRequired: false }),
      ...stamps(),
    ]),
    model(
      "Reservation",
      "reservations",
      [
        id(),
        ref("organizationId"),
        ref("facilityId"),
        ref("spaceId"),
        ref("customerId"),
        ref("createdById", { documentation: "受け付けたオペレーター" }),
        ref("cancelledById", { isRequired: false }),
        field("reservationNo", "String"),
        kind("status", "ReservationStatus"),
        field("startsAt", "DateTime"),
        field("endsAt", "DateTime"),
        field("version", "Int", { attributes: ["@default(1)"] }),
        ...stamps(),
      ],
      {
        indexes: [
          { type: "unique", fields: ["organizationId", "reservationNo"] },
          { type: "normal", fields: ["organizationId", "status", "startsAt"] },
          { type: "normal", fields: ["spaceId", "startsAt"] },
        ],
      },
    ),
    model(
      "ReservationItem",
      "reservation_items",
      [
        ref("reservationId", { isId: true }),
        field("lineNo", "Int", { isId: true }),
        field("description", "String"),
        field("quantity", "Int"),
        field("unitPrice", "Decimal", { attributes: ["@db.Decimal(10, 2)"] }),
      ],
      {
        primaryKey: ["reservationId", "lineNo"],
        indexes: [{ type: "id", fields: ["reservationId", "lineNo"] }],
      },
    ),
    model("Payment", "payments", [
      id(),
      ref("reservationId", { isUnique: true }),
      field("amount", "Decimal", { attributes: ["@db.Decimal(10, 2)"] }),
      kind("method", "PaymentMethod"),
      field("paidAt", "DateTime", { isRequired: false }),
    ]),
    model(
      "Announcement",
      "announcements",
      [
        id(),
        ref("organizationId"),
        ref("createdById"),
        field("title", "String"),
        field("body", "String"),
        field("publishAt", "DateTime", { isRequired: false }),
        ...stamps(),
      ],
      { indexes: [{ type: "normal", fields: ["organizationId", "publishAt"] }] },
    ),
    model(
      "AuditEvent",
      "audit_events",
      [
        id(),
        ref("organizationId"),
        ref("actorId"),
        field("action", "String"),
        field("targetType", "String"),
        field("targetId", "String", { documentation: "対象の ID。型は targetType による" }),
        field("happenedAt", "DateTime"),
      ],
      { indexes: [{ type: "normal", fields: ["organizationId", "happenedAt"] }] },
    ),
    model("ImportJob", "import_jobs", [
      id(),
      ref("organizationId"),
      ref("startedById"),
      field("totalRows", "Int"),
      field("acceptedRows", "Int"),
      field("rejectedRows", "Int"),
      field("completedAt", "DateTime", { isRequired: false }),
    ]),
    model("ImportJobRowValidationFailure", "import_job_row_validation_failures", [
      id(),
      ref("importJobId"),
      field("rowNumber", "Int"),
      field("columnNameInTheUploadedSpreadsheet", "String"),
      field("message", "String"),
    ]),
    model("NotificationPreference", "notification_preferences", [
      id(),
      ref("operatorId", { isUnique: true }),
      field("emailOnReservation", "Boolean"),
      field("emailOnCancellation", "Boolean"),
      field("digestHour", "Int", { isRequired: false }),
    ]),
    // On its own: nothing points at it and it points at nothing.
    model("FeatureFlag", "feature_flags", [
      field("key", "String", { isId: true }),
      field("enabled", "Boolean"),
      field("note", "String", { isRequired: false }),
    ]),
  ],
  relations: [
    owns("Organization", "Operator", "organizationId"),
    owns("Organization", "Facility", "organizationId"),
    owns("Organization", "Customer", "organizationId"),
    owns("Organization", "Reservation", "organizationId"),
    owns("Organization", "Announcement", "organizationId"),
    owns("Organization", "AuditEvent", "organizationId"),
    owns("Organization", "ImportJob", "organizationId"),
    // A tree, and an operator who invited another: two models that come back into themselves.
    owns("Category", "Category", "parentId", {
      onDelete: "SetNull",
      from: { model: "Category", field: "id", cardinality: "zero-one" },
    }),
    owns("Operator", "Operator", "invitedById", {
      onDelete: "SetNull",
      from: { model: "Operator", field: "id", cardinality: "zero-one" },
    }),
    owns("Category", "Facility", "categoryId", {
      onDelete: "SetNull",
      from: { model: "Category", field: "id", cardinality: "zero-one" },
    }),
    owns("Facility", "Space", "facilityId"),
    owns("Facility", "Reservation", "facilityId", { onDelete: "Restrict" }),
    owns("Space", "Reservation", "spaceId", { onDelete: "Restrict" }),
    owns("Customer", "Reservation", "customerId", { onDelete: "Restrict" }),
    // Two relations between the same pair, told apart by their names.
    owns("Operator", "Reservation", "createdById", { onDelete: "Restrict", name: "created" }),
    owns("Operator", "Reservation", "cancelledById", {
      onDelete: "SetNull",
      name: "cancelled",
      from: { model: "Operator", field: "id", cardinality: "zero-one" },
    }),
    owns("Reservation", "ReservationItem", "reservationId"),
    // One to one.
    owns("Reservation", "Payment", "reservationId", {
      to: { model: "Payment", field: "reservationId", cardinality: "zero-one" },
    }),
    owns("Operator", "NotificationPreference", "operatorId", {
      to: { model: "NotificationPreference", field: "operatorId", cardinality: "zero-one" },
    }),
    owns("Operator", "Announcement", "createdById", { onDelete: "Restrict" }),
    // Declared in the schema only: no constraint in the database behind them.
    owns("Operator", "AuditEvent", "actorId", { origin: "annotated", onDelete: null }),
    owns("Operator", "ImportJob", "startedById", { origin: "annotated", onDelete: null }),
    owns("ImportJob", "ImportJobRowValidationFailure", "importJobId"),
    {
      id: "Facility<->Tag",
      origin: "implicit-many-to-many",
      onDelete: null,
      from: { model: "Facility", field: "tags", cardinality: "zero-many" },
      to: { model: "Tag", field: "facilities", cardinality: "zero-many" },
    },
  ],
  enums: [
    { name: "Plan", dbName: null, values: values("FREE", "TEAM", "ENTERPRISE") },
    {
      name: "OperatorRole",
      dbName: "operator_role",
      values: values("OWNER", "ADMIN", "STAFF"),
    },
    {
      name: "FacilityStatus",
      dbName: null,
      values: values("DRAFT", "OPEN", "SUSPENDED", "CLOSED"),
    },
    {
      name: "ReservationStatus",
      dbName: null,
      values: values("REQUESTED", "CONFIRMED", "CHECKED_IN", "COMPLETED", "CANCELLED", "NO_SHOW"),
    },
    {
      name: "PaymentMethod",
      dbName: null,
      values: values("CARD", "BANK_TRANSFER", "ON_SITE"),
    },
  ],
};

function values(...names: readonly string[]) {
  return names.map((name) => ({ name, dbName: null }));
}
