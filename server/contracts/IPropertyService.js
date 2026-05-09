/**
 * Service interface for property operations.
 */

export class IPropertyService {
  async getPropertyByAddress(_address) {
    throw new Error(
      "IPropertyService.getPropertyByAddress must be implemented",
    );
  }

  async getPropertySummary(_address, _requestedFields) {
    throw new Error("IPropertyService.getPropertySummary must be implemented");
  }

  async getScofflawViolationsSince(_since) {
    throw new Error(
      "IPropertyService.getScofflawViolationsSince must be implemented",
    );
  }
}

export function assertPropertyServiceInterface(service) {
  if (
    !service ||
    typeof service.getPropertyByAddress !== "function" ||
    typeof service.getPropertySummary !== "function" ||
    typeof service.getScofflawViolationsSince !== "function"
  ) {
    throw new TypeError(
      "Injected propertyService must implement getPropertyByAddress(address), getPropertySummary(address, requestedFields), and getScofflawViolationsSince(since)",
    );
  }
}
