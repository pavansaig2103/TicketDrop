import { Router } from "express";
import {
  listEvents,
  getEvent,
  getSeats,
  managedEvents,
  createManagedEvent,
  updateManagedEvent,
} from "../controllers/eventController.js";
import { protect, allow } from "../security.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
const router = Router();
router.get("/manage", protect, allow("organizer", "admin"), asyncHandler(managedEvents));
router.post("/", protect, allow("organizer", "admin"), asyncHandler(createManagedEvent));
router.patch("/:id", protect, allow("organizer", "admin"), asyncHandler(updateManagedEvent));
router.get("/", asyncHandler(listEvents));
router.get("/:id/seats", asyncHandler(getSeats));
router.get("/:id", asyncHandler(getEvent));
export { router as eventRoutes };
