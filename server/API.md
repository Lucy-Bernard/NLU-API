# API Endpoint Documentation

Base URL: `http://localhost:3000`

---

## GET /api/properties/:address

Returns violation history and scofflaw status for a property address.

**Request URL:** `http://localhost:3000/api/properties/7120 S ROCKWELL ST`

**Request Method:** `GET`

**Request Payload:** None

**Response Code:** `200 OK`

**Response Payload:**

```json
{
  "address": "string",
  "last_violation_date": "string (YYYY-MM-DD) | null",
  "total_violation_count": "number",
  "scofflaw": "boolean",
  "violations": [
    {
      "date": "string (YYYY-MM-DD) | null",
      "code": "string | null",
      "status": "string | null",
      "description": "string | null",
      "inspector_comments": "string | null"
    }
  ]
}
```

**Error Responses:**

`404 Not Found`

```json
{ "error": "No violations found for address: <address>" }
```

`500 Internal Server Error`

```json
{ "error": "Failed to fetch property" }
```

---

## GET /api/properties/:address/summary

Returns a configurable summary for a property. Pass a comma-separated `fields` query parameter to request only the fields you need. If no `fields` param is provided, all fields are returned.

**Request URL:** `http://localhost:3000/api/properties/7120 S ROCKWELL ST/summary?fields=scofflaw,one_liner,open_count`

**Request Method:** `GET`

**Request Payload:** None

**Query Parameters:**

| Parameter | Required | Description                                                          |
| --------- | -------- | -------------------------------------------------------------------- |
| `fields`  | No       | Comma-separated list of fields to return. Omit to return all fields. |

**Available fields:** `address`, `scofflaw`, `one_liner`, `open_count`, `closed_count`, `total_count`, `compliance_ratio`, `last_violation_date`, `last_inspection_date`, `open_violations`, `violations`

**Response Code:** `200 OK`

**Response Payload (all fields):**

```json
{
  "address": "string",
  "scofflaw": "boolean",
  "one_liner": "string",
  "open_count": "number",
  "closed_count": "number",
  "total_count": "number",
  "compliance_ratio": "number (0-100)",
  "last_violation_date": "string (YYYY-MM-DD) | null",
  "last_inspection_date": "string (YYYY-MM-DD) | null",
  "open_violations": [
    {
      "date": "string (YYYY-MM-DD) | null",
      "code": "string | null",
      "status": "string | null",
      "description": "string | null",
      "inspector_comments": "string | null"
    }
  ],
  "violations": [
    {
      "date": "string (YYYY-MM-DD) | null",
      "code": "string | null",
      "status": "string | null",
      "description": "string | null",
      "inspector_comments": "string | null"
    }
  ]
}
```

**Response Payload (example with ?fields=scofflaw,one_liner,open_count):**

```json
{
  "scofflaw": "boolean",
  "one_liner": "string",
  "open_count": "number"
}
```

**Error Responses:**

`404 Not Found`

```json
{ "error": "No violations found for address: <address>" }
```

`500 Internal Server Error`

```json
{ "error": "Failed to fetch property summary" }
```

---

## POST /api/properties/:address/comments

Creates a public comment tied to a known property address. The address must exist in either the violations or scofflaws table.

**Request URL:** `http://localhost:3000/api/properties/7120 S ROCKWELL ST/comments`

**Request Method:** `POST`

**Request Payload:**

```json
{
  "author": "string",
  "comment": "string"
}
```

| Field     | Type   | Required | Description                                        |
| --------- | ------ | -------- | -------------------------------------------------- |
| `author`  | string | Yes      | Author name - can be any non-empty string          |
| `comment` | string | Yes      | Comment content - must be non-empty after trimming |

**Response Code:** `201 Created`

**Response Payload:**

```json
{
  "message": "string",
  "comment": {
    "id": "number",
    "address": "string",
    "author": "string",
    "comment": "string",
    "created_at": "string (ISO 8601 timestamp)"
  }
}
```

**Error Responses:**

`400 Bad Request` - missing or empty fields

```json
{ "error": "author and comment are required" }
```

`404 Not Found` - address does not exist in violations or scofflaws

```json
{ "error": "No property found for address: <address>" }
```

`500 Internal Server Error`

```json
{ "error": "Failed to post comment" }
```

---

## GET /api/properties/scofflaws/violations

Returns unique property addresses that are on the scofflaw list AND had at least one violation on or after the given date.

**Request URL:** `http://localhost:3000/api/properties/scofflaws/violations?since=2024-01-01`

**Request Method:** `GET`

**Request Payload:** None

**Query Parameters:**

| Parameter | Required | Description                                                                                |
| --------- | -------- | ------------------------------------------------------------------------------------------ |
| `since`   | Yes      | Filter date in YYYY-MM-DD format. Returns addresses with violations on or after this date. |

**Response Code:** `200 OK`

**Response Payload:**

```json
{
  "since": "string (YYYY-MM-DD)",
  "count": "number",
  "addresses": ["string", "string", "..."]
}
```

**Error Responses:**

`400 Bad Request` - missing since parameter

```json
{ "error": "Missing required query parameter: since (yyyy-mm-dd)" }
```

`400 Bad Request` - invalid date format

```json
{ "error": "Invalid date format. Use yyyy-mm-dd" }
```

`500 Internal Server Error`

```json
{ "error": "Failed to fetch scofflaw violations" }
```
