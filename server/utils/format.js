/**
 * Shared formatting helpers for API responses.
 */

export const formatDate = (date) =>
  date ? new Date(date).toISOString().split("T")[0] : null;

export const formatViolation = (violation) => ({
  date: formatDate(violation.violation_date),
  code: violation.violation_code,
  status: violation.violation_status,
  description: violation.description,
  inspector_comments: violation.inspector_comments,
});

// Builds a plain language one-liner from violation counts and scofflaw status.
export const buildOneLiner = (openCount, totalCount, isScofflaw) => {
  const parts = [];

  if (openCount === 0) {
    parts.push("No open violations.");
  } else {
    parts.push(
      `${openCount} unresolved violation${openCount === 1 ? "" : "s"} out of ${totalCount} total.`,
    );
  }

  if (isScofflaw) {
    parts.push(
      "This building is on the Chicago Building Code Scofflaw List, meaning it has a history of serious and chronic code violations.",
    );
  }

  return parts.join(" ");
};
