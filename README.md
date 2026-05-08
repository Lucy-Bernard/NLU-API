# NLU API

A Node.js + Express + PostgreSQL API for querying Chicago building violations and scofflaw status by property address. Built as a take-home project for NLU Evaluation.

---

## Overview

This API surfaces building violation and scofflaw data from two City of Chicago public datasets:

- [Building Violations](https://data.cityofchicago.org/Buildings/Building-Violations/22u3-xenr) — 2M+ violation records, filtered to January 1, 2024 onward (~79k records)
- [Building Code Scofflaw List](https://data.cityofchicago.org/Buildings/Building-Code-Scofflaw-List/crg5-4zyp) — buildings with serious and chronic code violations

### Use Case

This API was designed around a specific type of user who needs a straight answer about a building before signing a lease, making an offer, or showing up to a hearing. That framing drove every endpoint and response shape decision.

Target consumers: renters vetting a building, buyers or agents doing due diligence, attorneys or housing advocates pulling evidence for a case, and city inspectors needing a quick property summary before a hearing.

---

## Tech Stack

- Node.js + Express
- PostgreSQL
- `pg` — PostgreSQL client
- `csv-parse` — streaming CSV ingestion
- Postman — API testing

---

## Project Structure

```
server/
  server.js                   # app entry point — mounts routes, starts server
  routes/
    properties.js             # maps URLs to controller handler factories
  controllers/
    propertiesController.js   # factory functions — HTTP only, no business logic
  service/
    PropertyService.js        # business logic
    CommentService.js         # comment creation logic
  repository/
    PropertyRepository.js     # all SQL queries for violations and scofflaws
    CommentRepository.js      # all SQL queries for comments
  config/
    database.js               # shared pg connection pool
    container.js              # dependency injection — wires all layers together
    setup.js                  # one-time script: drops tables, runs schema, ingests CSVs
    schema.js                 # SQL schema string (tables + indexes)
  lib/
    ingestCsv.js              # reusable streaming CSV ingestion with batching + serialization
  utils/
    sanitize.js               # address/input sanitization helpers
    format.js                 # date formatting and response shaping helpers
  data/
    violations.csv            # City of Chicago building violations (filtered to 2024+)
    scofflaws.csv             # City of Chicago building code scofflaw list
  tests/
    nlu api.postman_collection.json  # Postman collection for manual testing
```

---

## Architecture

This project follows a strict four-layer architecture with dependency injection. Every layer has exactly one job.

```
Request → Route → Controller → Service → Repository → Database
```

**Routes** ([routes/properties.js](./server/routes/properties.js)) — URL mapping only. Pulls wired dependencies from the container and passes them into controller factory functions. No logic.

**Controllers** ([controller/propertiesController.js](./server/controller/propertiesController.js)) — HTTP only. Each controller is a function that takes its dependencies (service, sanitizers) as arguments and returns an Express handler. The handler extracts request data, validates inputs, calls the service, and sends JSON back. No Business Logic.

**Services** ([service/PropertyService.js](./server/service/PropertyService.js), [service/CommentService.js](./server/service/CommentService.js)) — business logic only. Calculates compliance ratios, finds the most recent violation date, separates open from closed violations, and builds plain language summaries. Receives raw data from the repository and shapes it for the client. No SQL, no HTTP.

**Repositories** ([repository/PropertyRepository.js](./server/repository/PropertyRepository.js), [repository/CommentRepository.js](./server/repository/CommentRepository.js)) — SQL only. Returns raw database rows.

**Container** ([config/container.js](./server/config/container.js)) — wires everything together. Instantiates the pool, creates repositories with the pool, creates services with repositories and utility functions, and exports a singleton. Swapping a dependency (e.g. replacing a repository with a mock for testing) is one line change here.

This separation means each layer can be tested in isolation, changed without touching other layers, and reasoned about independently.

---

## Prerequisites

- Node.js 18 or newer
- A PostgreSQL database (local or hosted — Render recommended)

---

## Render Setup

If connecting to a Render-hosted database:

1. Create a free account at [render.com](https://render.com)
2. Create a new **PostgreSQL** database instance
3. From the database info page, copy the connection values into your `.env` file
4. Here is where to find your environment variables on Render: [Example Image](https://i.imgur.com/BSpFnLS.png)

---

## Installation

From the `server/` directory:

```bash
npm install
```

## Environment Variables

Create a `.env` file in `server/` with the following:

```env
PGDATABASE={Database}
PGHOST={Hostname}.oregon-postgres.render.com
PGPASSWORD={Password}
PGPORT={Port}
PGUSER={Username}
```

Example:

```env
PGDATABASE=happydata
PGHOST=ahostname.oregon-postgres.render.com
PGPASSWORD=supersecretpassword
PGPORT=1234
PGUSER=MisterHappy
```

Notes:

- `PGDATABASE` must point to an existing database before running the setup script
- The database does not need any pre-existing tables — the setup script creates everything
- If `PORT` is omitted the server defaults to `3000`

## Database Setup

Run once to drop existing tables, recreate the schema, and ingest the CSV data:

```bash
npm run setup
```

This script:

- Drops `comments`, `violations`, and `scofflaws` tables if they exist
- Recreates all three tables with appropriate indexes
- Streams `data/violations.csv` into the violations table, skipping records before January 1, 2024
- Streams `data/scofflaws.csv` into the scofflaws table

## Run the API

```bash
npm start
```

Server runs at `http://localhost:3000` by default.

---

## API Endpoints

For complete API endpoint documentation, see [API.md](./server/API.md)

### `GET /api/properties/:address`

Returns violation history and scofflaw status for a property address.

**Response fields:**
| Field | Type | Description |
|---|---|---|
| `address` | string | Sanitized address |
| `last_violation_date` | string | Most recent violation date (YYYY-MM-DD) |
| `total_violation_count` | number | Total number of violations |
| `scofflaw` | boolean | Whether address is on the scofflaw list |
| `violations` | array | All violations with date, code, status, description, inspector_comments |

**Example:**

```bash
GET http://localhost:3000/api/properties/7120 S ROCKWELL ST
```

**Responses:** `200 OK` with payload, `404` if address not found

---

### `GET /api/properties/:address/summary?fields=...`

Returns a configurable summary for a property. Designed to serve multiple consumer types from a single endpoint — pass a `fields` query parameter to request only the fields you need.

**Available fields:**
| Field | Type | Description |
|---|---|---|
| `address` | string | Sanitized address |
| `scofflaw` | boolean | Scofflaw list status |
| `one_liner` | string | Plain language summary for low-literacy users |
| `open_count` | number | Number of unresolved violations |
| `closed_count` | number | Number of resolved violations |
| `total_count` | number | Total violations |
| `compliance_ratio` | number | Percentage of violations resolved (0-100) |
| `last_violation_date` | string | Most recent violation date |
| `last_inspection_date` | string | Most recent inspection date |
| `open_violations` | array | Only unresolved violations |
| `violations` | array | All violations |

If no `fields` param is provided, all fields are returned.

**Use case examples:**

```bash
# Renter view — plain language, no jargon
GET .../summary?fields=scofflaw,one_liner,open_count,last_violation_date

# Attorney view — evidence focused
GET .../summary?fields=total_count,open_count,closed_count,compliance_ratio,scofflaw,violations

# Full summary
GET .../summary
```

**Responses:** `200 OK` with requested fields, `404` if address not found

---

### `POST /api/properties/:address/comments`

Creates a public comment tied to a known property address.

**Request body:**

```json
{
  "author": "Lucy Bernard",
  "comment": "I live near here and wanted to flag this."
}
```

**Notes:**

- Both fields are required and must be non-empty after trimming
- Address must exist in the violations or scofflaws table — returns 404 otherwise
- `created_at` is set automatically by the database
- Comments are intentionally public and anonymous per the project spec. In a production system this would require authentication and expose PUT/DELETE endpoints scoped to the comment owner.

**Responses:** `201 Created` with the saved comment, `400` for missing fields, `404` for unknown address

---

### `GET /api/properties/scofflaws/violations?since=YYYY-MM-DD`

Returns unique addresses that are on the scofflaw list AND had at least one violation on or after the given date.

**Query parameter:** `since` (required) — date in `YYYY-MM-DD` format

**Example:**

```bash
GET http://localhost:3000/api/properties/scofflaws/violations?since=2024-01-01
```

**Responses:** `200 OK` with `{ since, count, addresses[] }`, `400` for missing or invalid date

---

## Manual Testing

A Postman collection is included at:

```
server/tests/nlu api.postman_collection.json
```

Import it into Postman, make sure the server is running, and use the Collection Runner to run all requests in sequence. Each request has test scripts that validate status codes, response shapes, and field-level assertions.

---

## Design Decisions and Considerations

### Framework — Express

I chose Node.js and Express because:

- I'm most comfortable with JavaScript, so development is faster and lower risk.
- Express is a strong backend framework for this project scope.
- It is async by default, handles concurrent requests well, and performs reliably for this API.
- FastAPI would also have worked and offers built-in docs and Pydantic validation, but those benefits do not outweigh working in a language I know well.
- .NET was not a fit here because it is better suited to larger Microsoft ecosystem applications than a lightweight API service.

**Trade-off noted:** Express has no built-in database layer, so `pg` is brought in separately as the PostgreSQL client. Express also has no opinions about route registration order, meaning specific routes must be defined before wildcard routes to avoid incorrect handlers being triggered.

### Database — PostgreSQL

Any relational database would work here. The intended use case depends on concurrency (renters, attorneys, and city inspectors all querying the API in real time). PostgreSQL offers connection pooling and concurrent write support. I also chose it because I'm already familiar with setting it up, writing queries against it, and deploying it on Render.

Non-relational databses were ruled out due to the use case relying heavily on the joining of data sets. SQLite was ruled out because it locks the entire database file on every write, making it unsuitable for concurrent access.

### Data Ingestion — Batched Streaming

I considered three approaches:

**Docker + local PostgreSQL + COPY** — I considered containerizing the app so the database runs locally and PostgreSQL's native COPY command becomes available. Decided against it because it introduces Docker setup assumptions, version compatibility risks, and added complexity. Documenting it as a future consideration felt stronger than building it for this scope.

**City of Chicago API** — the datasets are available via API. Decided against it because it creates a live dependency on an external service at setup time. A network failure or rate limit during setup would leave the database in a partial state. The CSV files are a more reliable source for a one-time ingestion.

**Chosen approach: batched streaming inserts** — stream the CSV file row by row using `csv-parse`, buffer rows into groups of 500, and insert each batch in a single parameterized `INSERT` statement. This avoids loading the entire file into memory and keeps round trips manageable (~140 for the violations file).

A batch size of 500 was chosen because it stays well under PostgreSQL's parameter limit, keeps failed batches small and recoverable, and larger batches wouldn't meaningfully improve speed since the bottleneck is network latency, not query count.

### Pagination

The violations endpoint returns all violations for a single address. In practice, one address rarely has more than a few dozen violations. The scofflaws+date endpoint is bounded by the scofflaw list size (~659 buildings). Offset pagination is documented as a future improvement if the dataset grows significantly.

### API Gateway

The API is designed as a standalone microservice. In a production system serving multiple consumer types (a law firm using buildings data alongside court records, permitting, and tax data), an API gateway would sit in front to handle routing, rate limiting, and authentication across services. Building one for a single service would be over-engineering for this scope.

### Caching

I considered storing property data in a dictionary keyed by address, where each entry would hold its associated violations and scofflaw records so the server could return data directly from memory instead of querying the database. I decided against it because the dataset is static, the indexed database queries are already fast enough, and maintaining an in-memory structure adds complexity without a meaningful gain for this scope.

### JOIN Deduplication

The scofflaws table contains multiple records per address because the city publishes the list twice yearly. A naive LEFT JOIN between violations and scofflaws multiplies violation rows by the number of matching scofflaw records. The queries use either `LIMIT 1` on a subquery (for existence checks) or `INTERSECT` (for the scofflaws+date endpoint) to avoid this multiplication.

### Owner Portfolio Endpoint

I considered adding `GET /api/owners/:owner/properties` which would return all addresses associated with a given owner name from the scofflaws table. The use case is meaningful — a tenant renting from "Apex Property Management LLC" has no way of knowing that same owner controls a dozen other buildings with the same chronic violation patterns. I decided not to build it because owner names in the dataset are not standardized. "Apex LLC", "APEX LLC", and "Apex Property Management LLC" could all refer to the same owner but would return as separate results. Without a normalization step, the endpoint would produce unreliable results. It is noted as a future improvement.

---

## Future Considerations

- **Cursor pagination** — upgrade from offset if dataset or traffic grows
- **API gateway** — add when more services join the system
- **Response caching** — cache frequently queried addresses
- **Unit tests** — add Jest coverage for service logic. Current Postman tests only cover the endpoints at a functional integration level.
- **Authentication (Tentative)** — comment authors are currently anonymous strings; real auth would tie comments to verified accounts and enable edit/delete
- **Table partitioning** — partition violations by date if dataset grows significantly
- **Owner portfolio endpoint** — requires owner name normalization or fuzzy matching before it can produce reliable results
- **Comments GET endpoint** — read back community comments for a given address
- **Exetend GET properties/address/summary endpoint (Tentative)** - extend params to include all columns of the two data sets
