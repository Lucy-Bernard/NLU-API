/**
 * Dependency Injection Container (config/container.js)
 * Centralizes dependency management and wires all layers together.
 * Controllers receive all dependencies through the container instead of creating them.
 */

import pool from "./database.js";
import { PropertyRepository } from "../repository/PropertyRepository.js";
import { CommentRepository } from "../repository/CommentRepository.js";
import { PropertyService } from "../service/PropertyService.js";
import { CommentService } from "../service/CommentService.js";
import { formatDate, formatViolation, buildOneLiner } from "../utils/format.js";
import {
  sanitizeAddress,
  sanitizeAuthor,
  sanitizeComment,
} from "../utils/sanitize.js";

export class Container {
  constructor() {
    // Repositories
    this.propertyRepository = new PropertyRepository(pool);
    this.commentRepository = new CommentRepository(pool);

    // Services
    this.propertyService = new PropertyService(
      this.propertyRepository,
      formatDate,
      formatViolation,
      buildOneLiner,
    );
    this.commentService = new CommentService(this.commentRepository);

    // Sanitizers (re-exported for convenience)
    this.sanitizeAddress = sanitizeAddress;
    this.sanitizeAuthor = sanitizeAuthor;
    this.sanitizeComment = sanitizeComment;
  }

  /**
   * Get the property service instance.
   */
  getPropertyService() {
    return this.propertyService;
  }

  /**
   * Get the comment service instance.
   */
  getCommentService() {
    return this.commentService;
  }

  /**
   * Get the sanitize helper functions.
   */
  getSanitizers() {
    return {
      address: this.sanitizeAddress,
      author: this.sanitizeAuthor,
      comment: this.sanitizeComment,
    };
  }
}

// Export a singleton instance
export const container = new Container();
