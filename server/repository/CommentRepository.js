/**
 * Repository Layer: Data access only.
 * Handles all SQL queries for comments.
 */

import { ICommentRepository } from "../contracts/ICommentRepository.js";

export class CommentRepository extends ICommentRepository {
  constructor(pool) {
    super();
    this.pool = pool;
  }

  /**
   * Create a comment for a property address.
   * Uses atomic INSERT...WHERE EXISTS to ensure the address has violations or is a scofflaw.
   */
  async createComment(address, author, comment) {
    const result = await this.pool.query(
      `INSERT INTO comments (address, author, comment)
       SELECT $1, $2, $3
       WHERE EXISTS (
         SELECT 1 FROM violations WHERE address = $1 LIMIT 1
       )
       OR EXISTS (
         SELECT 1 FROM scofflaws WHERE address = $1 LIMIT 1
       )
       RETURNING *`,
      [address, author, comment],
    );
    return result.rows.length > 0 ? result.rows[0] : null;
  }
}
