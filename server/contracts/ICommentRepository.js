/**
 * Repository interface for comment operations.
 */

export class ICommentRepository {
  async createComment(_address, _author, _comment) {
    throw new Error("ICommentRepository.createComment must be implemented");
  }
}

export function assertCommentRepositoryInterface(repository) {
  if (!repository || typeof repository.createComment !== "function") {
    throw new TypeError(
      "Injected commentRepository must implement createComment(address, author, comment)",
    );
  }
}
