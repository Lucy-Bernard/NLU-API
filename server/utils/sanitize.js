/**
 * Flexible data sanitization utility.
 *
 * Usage:
 *   sanitize("  Hello  ") — trims by default
 *   sanitize("  Hello  ", { trim: true, lowercase: true }) — trim + lowercase
 *   sanitize("test@example.com", { trim: true }) — just trim
 */

export const sanitize = (value, options = {}) => {
  // provide defaults for common use cases
  const { trim = true, lowercase = false, nullIfEmpty = true } = options;

  if (value === null || value === undefined) {
    return nullIfEmpty ? null : "";
  }

  let result = String(value);

  if (trim) {
    result = result.trim();
  }

  if (lowercase) {
    result = result.toLowerCase();
  }

  if (nullIfEmpty && result === "") {
    return null;
  }

  return result;
};

/**
 * Sanitization presets for convenience.
 */

export const sanitizeAddress = (address) =>
  sanitize(address, { trim: true, lowercase: true });

export const sanitizeAuthor = (author) =>
  sanitize(author, { trim: true, nullIfEmpty: true });

export const sanitizeComment = (comment) =>
  sanitize(comment, { trim: true, nullIfEmpty: true });

export const sanitizeDate = (dateStr) =>
  sanitize(dateStr, { trim: true, lowercase: false, nullIfEmpty: true });
