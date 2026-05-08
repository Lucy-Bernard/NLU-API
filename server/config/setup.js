// Database setup script: recreates schema and ingests CSV data into the database.
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import pool from "./database.js";
import { ingestCsv } from "../lib/ingestCsv.js";
import { sanitizeAddress, sanitizeDate } from "../utils/sanitize.js";
import { schema } from "./schema.js";

// ─── constants ────────────────────────────────────────────────────────────────

// __dirname is not available in ES modules — build it manually from import.meta.url
const __dirname = dirname(fileURLToPath(import.meta.url));
const BATCH_SIZE = 500;
const FILTER_DATE = new Date("2024-01-01");

// ─── query builder ────────────────────────────────────────────────────────────

// builds a parameterized multi-row INSERT for any table
// by deriving placeholder count from the columns array length
// adding or removing a column only requires updating the columns array
const buildQuery = (tableName, columns) => (rows) => {
  const colCount = columns.length;
  const placeholders = rows.map(
    (_, i) =>
      `(${columns.map((_, j) => `$${i * colCount + j + 1}`).join(", ")})`,
  );
  return `
    INSERT INTO ${tableName} (${columns.join(", ")})
    VALUES ${placeholders.join(", ")}
  `;
};

// ─── violations ingestion ─────────────────────────────────────────────────────

const buildViolationsQuery = buildQuery("violations", [
  "violation_id",
  "address",
  "violation_date",
  "violation_code",
  "violation_status",
  "description",
  "inspector_comments",
]);

// maps a raw CSV row object to an array of values matching the columns above
const mapViolationRow = (row) => {
  const dateStr = sanitizeDate(row["VIOLATION DATE"]);

  if (!dateStr || new Date(dateStr) < FILTER_DATE) return null;

  return [
    row["ID"] || null,
    sanitizeAddress(row["ADDRESS"]),
    dateStr,
    row["VIOLATION CODE"] || null,
    row["VIOLATION STATUS"] || null,
    row["VIOLATION DESCRIPTION"] || null,
    row["VIOLATION INSPECTOR COMMENTS"] || null,
  ];
};

// ─── scofflaws ingestion ──────────────────────────────────────────────────────

const buildScofflawsQuery = buildQuery("scofflaws", ["address", "owner"]);

const mapScofflawRow = (row) => [
  sanitizeAddress(row["ADDRESS"]),
  row["DEFENDANT OWNER"] || null,
];

// ─── main ─────────────────────────────────────────────────────────────────────

const setup = async () => {
  const client = await pool.connect();

  try {
    console.log("Creating tables...");
    await client.query(schema);
    console.log("Tables created.");

    await ingestCsv(client, {
      filePath: join(__dirname, "..", "data", "violations.csv"),
      batchSize: BATCH_SIZE,
      buildQuery: buildViolationsQuery,
      mapRow: mapViolationRow,
      label: "Violations",
      onDone: ({ inserted, skipped }) =>
        console.log(
          `Violations done. Total inserted: ${inserted}, skipped (pre-2024): ${skipped}`,
        ),
    });

    await ingestCsv(client, {
      filePath: join(__dirname, "..", "data", "scofflaws.csv"),
      batchSize: BATCH_SIZE,
      buildQuery: buildScofflawsQuery,
      mapRow: mapScofflawRow,
      label: "Scofflaws",
      onDone: ({ inserted }) =>
        console.log(`Scofflaws done. Total inserted: ${inserted}`),
    });

    console.log("Setup complete.");
  } catch (error) {
    console.error("Setup failed:", error);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
};

setup();
