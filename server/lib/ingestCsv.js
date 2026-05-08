/**
 * CSV → PostgreSQL ingestion
 *
 * What it does:
 * 1. Open CSV file and converts each line into a JavaScript object where each key is a column header
 * 2. Each row in the DB is validated with `mapRow` and collected into a buffer
 * 3. When the buffer hits 500 rows, all 500 rows are insereted into the database
 * 4. Any lefltover rows are inserted at the end.
 *
 * Why the promise `chain` exists:
 * - Prevents multiple queries on the same client at once (pg deprecation warning)
 */

import { createReadStream } from "fs";
import { parse } from "csv-parse";

// Runs one INSERT statement for many rows: placeholders come from buildQuery,
// and pg expects a flat array of values [$1,$2,…,$7, $8,…] matching those placeholders.
const insertBatch = async (client, buildQuery, batch) => {
  if (batch.length === 0) return;
  await client.query(buildQuery(batch), batch.flat());
};

/**
 * @param {import("pg").PoolClient} client - One pooled connection for the whole import
 * @param {object} options
 * @param {string} options.filePath - Path to the CSV file
 * @param {(rows: unknown[][]) => string} options.buildQuery - VALUES ($1..$n), ($n+1..)…
 * @param {(row: Record<string, string>) => unknown[] | null} options.mapRow - null = skip row
 * @param {number} [options.batchSize=500]
 * @param {string} [options.label='CSV'] - Log prefix
 * @param {(args: { inserted: number; skipped: number }) => void} [options.onDone] - Final summary
 */
export const ingestCsv = (client, options) => {
  const {
    filePath,
    buildQuery,
    mapRow,
    batchSize = 500,
    label = "CSV",
    onDone,
  } = options;

  return new Promise((resolve, reject) => {
    console.log(`Ingesting ${label}...`);

    let batch = [];
    let totalInserted = 0;
    let totalSkipped = 0;

    // ------ Serialized async pipeline (one query at a time on this client) ---------------
    let chain = Promise.resolve();

    // Flag that prevents Promise from being resolved/rejected more than once
    let settled = false;

    const fail = (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    };

    const ok = () => {
      if (settled) return;
      settled = true;
      resolve();
    };

    // Open CSV file and read it line by line
    const parser = createReadStream(filePath).pipe(
      parse({ columns: true, skip_empty_lines: true, trim: true }),
    );

    parser.on("data", (row) => {
      chain = chain.then(async () => {
        if (settled) return;

        let mapped;

        try {
          mapped = mapRow(row);
        } catch (error) {
          fail(error);
          throw error;
        }

        if (mapped === null) {
          totalSkipped++;
          return;
        }

        batch.push(mapped);

        // Full batch: pull rows off the front of `batch`, insert, leave remainder for later rows.
        if (batch.length >= batchSize) {
          const currentBatch = batch.splice(0, batchSize);
          try {
            await insertBatch(client, buildQuery, currentBatch);
            totalInserted += currentBatch.length;
            console.log(`${label} inserted: ${totalInserted}`);
          } catch (error) {
            console.error("Batch insert failed:", error);
            fail(error);
            throw error;
          }
        }
      });
    });

    // `"end"` can emit while the last few `"data"` callbacks are still scheduled on `chain`.
    // Always wait: after `chain` settles, any partial `batch` is safe to flush once.
    parser.on("end", () => {
      void chain
        .then(async () => {
          if (settled) return;

          if (batch.length > 0) {
            try {
              await insertBatch(client, buildQuery, batch);
              totalInserted += batch.length;
            } catch (error) {
              console.error("Batch insert failed:", error);
              fail(error);
              return;
            }
          }

          if (settled) return;

          if (onDone) {
            onDone({ inserted: totalInserted, skipped: totalSkipped });
          } else {
            console.log(
              `${label} done. Total inserted: ${totalInserted}` +
                (totalSkipped > 0 ? `, skipped: ${totalSkipped}` : ""),
            );
          }
        })
        .then(() => {
          if (!settled) ok();
        })
        .catch(fail);
    });

    parser.on("error", fail);
  });
};
