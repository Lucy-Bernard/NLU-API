/**
 * Controller Layer: HTTP handlers only.
 * Each handler is a factory function that receives dependencies.
 * Controllers delegate to services; services delegate to repositories.
 */

// ─── GET /api/properties/:address ─────────────────────────────────────────────

export const createGetPropertyByAddressHandler = (
  propertyService,
  sanitizeAddress,
) => {
  return async (req, res) => {
    try {
      const address = sanitizeAddress(req.params.address);
      const property = await propertyService.getPropertyByAddress(address);

      if (!property) {
        return res.status(404).json({
          error: `No violations found for address: ${address}`,
        });
      }

      res.status(200).json(property);
    } catch (error) {
      console.error("Error fetching property:", error.message);
      res.status(500).json({ error: "Failed to fetch property" });
    }
  };
};

// ─── GET /api/properties/:address/summary ─────────────────────────────────────

export const createGetPropertySummaryHandler = (
  propertyService,
  sanitizeAddress,
) => {
  return async (req, res) => {
    try {
      const address = sanitizeAddress(req.params.address);

      // parse requested fields from query param
      const requestedFields = req.query.fields
        ? req.query.fields
            .split(",")
            .map((f) => f.trim())
            .filter(Boolean)
        : [];

      const summary = await propertyService.getPropertySummary(
        address,
        requestedFields,
      );

      if (!summary) {
        return res.status(404).json({
          error: `No violations found for address: ${address}`,
        });
      }

      res.status(200).json(summary);
    } catch (error) {
      console.error("Error fetching property summary:", error.message);
      res.status(500).json({ error: "Failed to fetch property summary" });
    }
  };
};

// ─── POST /api/properties/:address/comments ───────────────────────────────────

export const createPostCommentHandler = (
  commentService,
  sanitizeAddress,
  sanitizeAuthor,
  sanitizeComment,
) => {
  return async (req, res) => {
    try {
      const address = sanitizeAddress(req.params.address);
      const { author, comment } = req.body;

      if (!author || !comment) {
        return res
          .status(400)
          .json({ error: "author and comment are required" });
      }

      const sanitizedAuthor = sanitizeAuthor(author);
      const sanitizedComment = sanitizeComment(comment);

      if (!sanitizedAuthor || !sanitizedComment) {
        return res
          .status(400)
          .json({ error: "author and comment cannot be empty" });
      }

      const createdComment = await commentService.createComment(
        address,
        sanitizedAuthor,
        sanitizedComment,
      );

      if (!createdComment) {
        return res
          .status(404)
          .json({ error: `No property found for address: ${address}` });
      }

      res.status(201).json({
        message: "Comment created successfully",
        comment: {
          id: createdComment.id,
          address: createdComment.address,
          author: createdComment.author,
          comment: createdComment.comment,
          created_at: createdComment.created_at,
        },
      });
    } catch (error) {
      console.error("Error posting comment:", error.message);
      res.status(500).json({ error: "Failed to post comment" });
    }
  };
};

// ─── GET /api/properties/scofflaws/violations ─────────────────────────────────

export const createGetScofflawViolationsHandler = (propertyService) => {
  return async (req, res) => {
    try {
      const { since } = req.query;

      if (!since) {
        return res.status(400).json({
          error: "Missing required query parameter: since (yyyy-mm-dd)",
        });
      }

      const sinceDate = new Date(since);
      if (isNaN(sinceDate.getTime())) {
        return res
          .status(400)
          .json({ error: "Invalid date format. Use yyyy-mm-dd" });
      }

      const result = await propertyService.getScofflawViolationsSince(since);
      res.status(200).json(result);
    } catch (error) {
      console.error("Error fetching scofflaw violations:", error.message);
      res.status(500).json({ error: "Failed to fetch scofflaw violations" });
    }
  };
};
