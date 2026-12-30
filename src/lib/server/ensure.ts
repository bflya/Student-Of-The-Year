import { pool } from "@/db";

/**
 * Idempotent database bootstrap, run once per server process:
 *  - hard integrity constraints on votes
 *  - immutability triggers (submitted ballots can never be edited or deleted)
 *  - a deferred constraint trigger which re-validates every ballot in the database itself
 *  - first-run seed of the supplied nominee list and voter registry
 */

// Placeholder names. Rename in the admin panel; never commit real names.
export const BOYS = Array.from({ length: 22 }, (_, i) => `Boy ${i + 1}`);

// Placeholder names. Rename in the admin panel; never commit real names.
export const GIRLS = Array.from({ length: 21 }, (_, i) => `Girl ${i + 1}`);

const SCHEMA_SQL = `
DO $$ BEGIN
  ALTER TABLE votes ADD CONSTRAINT votes_category_chk CHECK (category IN ('boy','girl','student'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE votes ADD CONSTRAINT votes_range_chk CHECK (votes BETWEEN 1 AND 3);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE votes ADD CONSTRAINT votes_student_single_chk CHECK (category <> 'student' OR votes = 1);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE candidates ADD CONSTRAINT candidates_grp_chk CHECK (grp IN ('boy','girl'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE OR REPLACE FUNCTION soty_immutable() RETURNS trigger AS $f$
BEGIN
  RAISE EXCEPTION 'Submitted ballots are immutable and cannot be modified or deleted';
END $f$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS votes_immutable ON votes;
CREATE TRIGGER votes_immutable BEFORE UPDATE OR DELETE ON votes
  FOR EACH ROW EXECUTE FUNCTION soty_immutable();
DROP TRIGGER IF EXISTS ballots_immutable ON ballots;
CREATE TRIGGER ballots_immutable BEFORE UPDATE OR DELETE ON ballots
  FOR EACH ROW EXECUTE FUNCTION soty_immutable();

CREATE OR REPLACE FUNCTION soty_validate_ballot() RETURNS trigger AS $f$
BEGIN
  IF COALESCE((SELECT value FROM settings WHERE key = 'voting_open'), 'false') <> 'true' THEN
    RAISE EXCEPTION 'Voting is closed';
  END IF;
  IF (SELECT count(DISTINCT category) FROM votes WHERE ballot_id = NEW.id) <> 3 THEN
    RAISE EXCEPTION 'A ballot must contain all three categories';
  END IF;
  IF EXISTS (SELECT 1 FROM votes WHERE ballot_id = NEW.id GROUP BY category HAVING sum(votes) <> 3) THEN
    RAISE EXCEPTION 'Each category must contain exactly three votes';
  END IF;
  IF EXISTS (
    SELECT 1 FROM votes v JOIN candidates c ON c.id = v.candidate_id
    WHERE v.ballot_id = NEW.id
      AND ((v.category = 'boy' AND c.grp <> 'boy') OR (v.category = 'girl' AND c.grp <> 'girl') OR c.active = false)
  ) THEN
    RAISE EXCEPTION 'Candidate is not eligible for this category';
  END IF;
  IF EXISTS (SELECT 1 FROM votes WHERE ballot_id = NEW.id AND voter_id <> NEW.voter_id) THEN
    RAISE EXCEPTION 'Vote voter mismatch';
  END IF;
  RETURN NULL;
END $f$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS ballots_validate ON ballots;
CREATE CONSTRAINT TRIGGER ballots_validate AFTER INSERT ON ballots
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION soty_validate_ballot();
`;

async function run() {
  const client = await pool.connect();
  try {
    await client.query("SELECT pg_advisory_lock(918273645)");
    await client.query(SCHEMA_SQL);

    const seeded = await client.query("SELECT 1 FROM settings WHERE key = 'seeded'");
    if (seeded.rowCount === 0) {
      await client.query("BEGIN");
      const seen = new Map<string, number>();
      const all = [
        ...BOYS.map((n) => ({ n, g: "boy" })),
        ...GIRLS.map((n) => ({ n, g: "girl" })),
      ];
      const totals = new Map<string, number>();
      for (const { n } of all) totals.set(n.toLowerCase(), (totals.get(n.toLowerCase()) ?? 0) + 1);
      let order = 0;
      const voterRows: { n: string; l: string | null }[] = [];
      for (const { n, g } of all) {
        const key = n.toLowerCase();
        const idx = (seen.get(key) ?? 0) + 1;
        seen.set(key, idx);
        // Repeated names are preserved as separate records and given a provisional
        // disambiguating label (A, B...) that the administrator can edit.
        const label = (totals.get(key) ?? 1) > 1 ? String.fromCharCode(64 + idx) : null;
        await client.query(
          "INSERT INTO candidates (name, label, grp, sort_order) VALUES ($1,$2,$3,$4)",
          [n, label, g, order++],
        );
        voterRows.push({ n, l: label });
      }
      for (const v of voterRows) {
        await client.query("INSERT INTO voters (name, label) VALUES ($1,$2)", [v.n, v.l]);
      }
      await client.query(
        "INSERT INTO settings (key, value) VALUES ('voting_open','true'),('results_date',''),('seeded','1') ON CONFLICT DO NOTHING",
      );
      await client.query("COMMIT");
    }
  } catch (e) {
    try {
      await client.query("ROLLBACK");
    } catch {}
    throw e;
  } finally {
    try {
      await client.query("SELECT pg_advisory_unlock(918273645)");
    } catch {}
    client.release();
  }
}

const g = globalThis as typeof globalThis & { __sotyEnsure?: Promise<void> };

export function ensureDb(): Promise<void> {
  if (!g.__sotyEnsure) {
    g.__sotyEnsure = run().catch((e) => {
      g.__sotyEnsure = undefined;
      throw e;
    });
  }
  return g.__sotyEnsure;
}
