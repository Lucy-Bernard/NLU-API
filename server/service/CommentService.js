/**
 * Service Layer: Business logic only.
 * Orchestrates data access and business rules for comments.
 */

export class CommentService {
  constructor(commentRepository) {
    this.commentRepository = commentRepository;
  }

  /**
   * Create a comment for a property address.
   * Returns the created comment or null if address doesn't exist.
   */
  async createComment(address, author, comment) {
    return await this.commentRepository.createComment(address, author, comment);
  }
}
