/**
 * Repository Layer: Data access only.
 * Handles all SQL queries for properties and violations.
 */

import { IPropertyRepository } from "../contracts/IPropertyRepository.js";

export class PropertyRepository extends IPropertyRepository {
  constructor(pool) {
    super();
    this.pool = pool;
  }

  /**
   * Get violations for a property address.
   * Returns raw violation data with scofflaw indicator.
   */
  async getViolationsByAddress(address) {
    const result = await this.pool.query(
      `SELECT
        v.violation_date,
        v.violation_code,
        v.violation_status,
        v.description,
        v.inspector_comments,
        CASE WHEN s.address IS NOT NULL THEN true ELSE false END AS scofflaw
       FROM violations v
       LEFT JOIN (
         SELECT address FROM scofflaws WHERE address = $1 LIMIT 1
       ) s ON v.address = s.address
       WHERE v.address = $1`,
      [address],
    );
    return result.rows;
  }

  /**
   * Get scofflaw violations since a given date.
   * Returns addresses that have violations AND are marked as scofflaws.
   */
  async getScofflawViolationsSince(since) {
    const result = await this.pool.query(
      `SELECT address FROM violations
       WHERE violation_date >= $1
       INTERSECT
       SELECT address FROM scofflaws
       ORDER BY address`,
      [since],
    );
    return result.rows;
  }
}
