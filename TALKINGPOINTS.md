# THOUGHT PROCESS BEHIND TWO DECISIONS: INGEST.CSV/SETUP.JS and ENDPOINT

**API Functionality**: Ingests CSV data, processes it, loads it into a database, and exposes endpoints that clients can call to request violation and scofflaw data.

## MAIN QUESTION

How to provide violation and scofflaw list data to client?

## MAIN DESIGN QUESTIONS

- How will the data move between systems/etc.?
- What will I do with the data once its processed?

### API | FILE STREAM + BATCHED INSERTS | FILE STREAM + COPY

- COPY
  - Disk -> DB

## properties/summary Endoint

- unpredictable response shape
- can be joined witht get PropertyByAddress
- /properties/:address/summary?fields=x,y,z
- /properties/:address/details?fields=a,b,c,d

PG deprecation warning - No Chain:

````javascript
    const insertBatch = async (client, buildQuery, batch) => {
      if (batch.length === 0) return;
      await client.query(buildQuery(batch), batch.flat());
    };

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

        const parser = createReadStream(filePath).pipe(
          parse({ columns: true, skip_empty_lines: true, trim: true }),
        );

        ⚠️
        parser.on("data", async (row) => {
          const mapped = mapRow(row);

          if (mapped === null) {
            totalSkipped++;
            return;
          }

          batch.push(mapped);

          if (batch.length >= batchSize) {
            const currentBatch = batch.splice(0, batchSize);

            ⚠️
            await insertBatch(client, buildQuery, currentBatch);
            totalInserted += currentBatch.length;
            console.log(`${label} inserted: ${totalInserted}`);
          }
        });

        parser.on("end", async () => {
          ⚠️
          if (batch.length > 0) {
            await insertBatch(client, buildQuery, batch);
            totalInserted += batch.length;
          }
          if (onDone) {
            onDone({ inserted: totalInserted, skipped: totalSkipped });
          }
          resolve();
        });

        parser.on("error", reject);
      });
    };```
````
