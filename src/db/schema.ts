import {
  boolean,
  customType,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return "bytea";
  },
});

/** Nominees. Each entry is an individual record with its own unique id. */
export const candidates = pgTable("candidates", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  /** Disambiguation label (e.g. surname initial) for repeated names. */
  label: text("label"),
  /** "boy" | "girl" — which list the nominee belongs to. */
  grp: text("grp").notNull(),
  active: boolean("active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  photo: bytea("photo"),
  photoMime: text("photo_mime"),
  photoVersion: integer("photo_version").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Registered groupmates who may vote. Access is gated by a personal code. */
export const voters = pgTable("voters", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  label: text("label"),
  codeHash: text("code_hash"),
  codeIssuedAt: timestamp("code_issued_at", { withTimezone: true }),
  failedAttempts: integer("failed_attempts").notNull().default(0),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
  firstLoginAt: timestamp("first_login_at", { withTimezone: true }),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** One completed ballot per voter (unique voter_id). Immutable once written. */
export const ballots = pgTable("ballots", {
  id: serial("id").primaryKey(),
  voterId: integer("voter_id")
    .notNull()
    .unique()
    .references(() => voters.id, { onDelete: "restrict" }),
  submittedAt: timestamp("submitted_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Individual vote allocations. Immutable once written. */
export const votes = pgTable(
  "votes",
  {
    id: serial("id").primaryKey(),
    ballotId: integer("ballot_id")
      .notNull()
      .references(() => ballots.id, { onDelete: "restrict" }),
    voterId: integer("voter_id")
      .notNull()
      .references(() => voters.id, { onDelete: "restrict" }),
    candidateId: integer("candidate_id")
      .notNull()
      .references(() => candidates.id, { onDelete: "restrict" }),
    /** "boy" | "girl" | "student" */
    category: text("category").notNull(),
    votes: integer("votes").notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique("votes_voter_category_candidate_uq").on(t.voterId, t.category, t.candidateId),
    index("votes_category_candidate_idx").on(t.category, t.candidateId),
  ],
);

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const auditLog = pgTable("audit_log", {
  id: serial("id").primaryKey(),
  at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
  actor: text("actor").notNull(),
  action: text("action").notNull(),
  detail: jsonb("detail"),
});
