// Routes for property-related API endpoints.
import { Router } from "express";
import {
  createGetPropertyByAddressHandler,
  createGetPropertySummaryHandler,
  createPostCommentHandler,
  createGetScofflawViolationsHandler,
} from "../controller/propertiesController.js";
import { container } from "../config/container.js";

const propertiesRouter = Router();
const propertyService = container.getPropertyService();
const commentService = container.getCommentService();
const sanitizers = container.getSanitizers();

// GET /api/properties/scofflaws/violations?since=<yyyy-mm-dd>
propertiesRouter.get(
  "/scofflaws/violations",
  createGetScofflawViolationsHandler(propertyService),
);

// GET /api/properties/:address/summary?fields=<field1,field2,...>
propertiesRouter.get(
  "/:address/summary",
  createGetPropertySummaryHandler(propertyService, sanitizers.address),
);

// POST /api/properties/:address/comments
propertiesRouter.post(
  "/:address/comments",
  createPostCommentHandler(
    commentService,
    sanitizers.address,
    sanitizers.author,
    sanitizers.comment,
  ),
);

// GET /api/properties/:address
propertiesRouter.get(
  "/:address",
  createGetPropertyByAddressHandler(propertyService, sanitizers.address),
);

export default propertiesRouter;
