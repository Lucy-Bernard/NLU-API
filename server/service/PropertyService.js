/**
 * Service Layer: Business logic only.
 * Orchestrates data access and business rules for properties.
 */

import {
  IPropertyService,
  assertPropertyServiceInterface,
} from "../contracts/IPropertyService.js";
import { assertPropertyRepositoryInterface } from "../contracts/IPropertyRepository.js";

export class PropertyService extends IPropertyService {
  constructor(propertyRepository, formatDate, formatViolation, buildOneLiner) {
    super();
    assertPropertyServiceInterface(this);
    assertPropertyRepositoryInterface(propertyRepository);

    if (
      typeof formatDate !== "function" ||
      typeof formatViolation !== "function" ||
      typeof buildOneLiner !== "function"
    ) {
      throw new TypeError(
        "PropertyService dependencies formatDate, formatViolation, and buildOneLiner must be functions",
      );
    }

    this.propertyRepository = propertyRepository;
    this.formatDate = formatDate;
    this.formatViolation = formatViolation;
    this.buildOneLiner = buildOneLiner;
  }

  /**
   * Get a property with all violations, formatted for the client.
   */
  async getPropertyByAddress(address) {
    const violations =
      await this.propertyRepository.getViolationsByAddress(address);

    if (violations.length === 0) {
      return null;
    }

    const isScofflaw = violations[0].scofflaw;

    const lastViolationDate = violations.reduce((latest, v) => {
      if (!v.violation_date) return latest;
      return !latest || new Date(v.violation_date) > new Date(latest)
        ? v.violation_date
        : latest;
    }, null);

    return {
      address,
      last_violation_date: this.formatDate(lastViolationDate),
      total_violation_count: violations.length,
      scofflaw: isScofflaw,
      violations: violations.map((v) => this.formatViolation(v)),
    };
  }

  /**
   * Get a property summary with compliance statistics.
   */
  async getPropertySummary(address, requestedFields = []) {
    const violations =
      await this.propertyRepository.getViolationsByAddress(address);

    if (violations.length === 0) {
      return null;
    }

    const isScofflaw = violations[0].scofflaw;

    // Split violations into open and closed
    const openViolations = violations.filter(
      (v) => v.violation_status === "OPEN",
    );
    const closedViolations = violations.filter(
      (v) => v.violation_status !== "OPEN",
    );

    const openCount = openViolations.length;
    const closedCount = closedViolations.length;
    const totalCount = violations.length;

    // Most recent violation date (also the most recent inspection)
    const lastViolationDate = violations.reduce((latest, v) => {
      if (!v.violation_date) return latest;
      return !latest || new Date(v.violation_date) > new Date(latest)
        ? v.violation_date
        : latest;
    }, null);

    // Percentage of violations that were resolved
    const complianceRatio =
      totalCount > 0 ? Math.round((closedCount / totalCount) * 100) : 0;

    // All available fields
    const fullData = {
      address,
      scofflaw: isScofflaw,
      one_liner: this.buildOneLiner(openCount, totalCount, isScofflaw),
      open_count: openCount,
      closed_count: closedCount,
      total_count: totalCount,
      compliance_ratio: complianceRatio,
      last_violation_date: this.formatDate(lastViolationDate),
      last_inspection_date: this.formatDate(lastViolationDate),
      open_violations: openViolations.map((v) => this.formatViolation(v)),
      violations: violations.map((v) => this.formatViolation(v)),
    };

    // If client requested specific fields, filter to only those
    if (requestedFields.length > 0) {
      return Object.fromEntries(
        requestedFields
          .filter((f) => f in fullData)
          .map((f) => [f, fullData[f]]),
      );
    }

    return fullData;
  }

  /**
   * Get scofflaw violations since a given date.
   */
  async getScofflawViolationsSince(since) {
    const rows =
      await this.propertyRepository.getScofflawViolationsSince(since);
    return {
      since,
      count: rows.length,
      addresses: rows.map((row) => row.address),
    };
  }
}
