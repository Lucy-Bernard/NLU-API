/**
 * Service interface for comment operations.
 */

export class ICommentService {
  async createComment(_address, _author, _comment) {
    throw new Error("ICommentService.createComment must be implemented");
  }
}

export function assertCommentServiceInterface(service) {
  if (!service || typeof service.createComment !== "function") {
    throw new TypeError(
      "Injected commentService must implement createComment(address, author, comment)",
    );
  }
}
