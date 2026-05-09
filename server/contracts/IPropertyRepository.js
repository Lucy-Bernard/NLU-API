/**
 * Repository interface for property operations.
 */

export class IPropertyRepository {
  async getViolationsByAddress(_address) {
    throw new Error(
      "IPropertyRepository.getViolationsByAddress must be implemented",
    );
  }

  async getScofflawViolationsSince(_since) {
    throw new Error(
      "IPropertyRepository.getScofflawViolationsSince must be implemented",
    );
  }
}

export function assertPropertyRepositoryInterface(repository) {
  if (
    !repository ||
    typeof repository.getViolationsByAddress !== "function" ||
    typeof repository.getScofflawViolationsSince !== "function"
  ) {
    throw new TypeError(
      "Injected propertyRepository must implement getViolationsByAddress(address) and getScofflawViolationsSince(since)",
    );
  }
}
