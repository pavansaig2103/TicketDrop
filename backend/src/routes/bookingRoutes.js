import { Router } from "express";
import { Booking, Event } from "../models/index.js";
import { protect, allow } from "../security.js";
import {
  lock,
  release,
  confirm,
  myBookings,
  bookingDetail,
} from "../controllers/bookingController.js";
import { createReadStream } from "node:fs";
import { asyncHandler } from "../middleware/asyncHandler.js";
const router = Router();
router.use(protect);
router.post("/events/:id/locks", asyncHandler(lock));
router.delete("/locks/:seatId", asyncHandler(release));
router.post("/events/:id/bookings", asyncHandler(confirm));
router.get("/bookings", asyncHandler(myBookings));
router.get("/bookings/:id", asyncHandler(bookingDetail));
router.get(
  "/bookings/:id/ticket.png",
  asyncHandler(async (req, res, next) => {
    const b = await Booking.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });
    if (!b?.ticketFilePath)
      return res.status(404).json({
        success: false,
        data: null,
        meta: null,
        error: { message: "Ticket file missing" },
      });
    const s = createReadStream(b.ticketFilePath);
    s.on("error", next);
    res
      .type("png")
      .setHeader(
        "Content-Disposition",
        `attachment; filename="${b.bookingCode}.png"`,
      );
    s.pipe(res);
  }),
);
router.get(
  "/events/:id/manifest.csv",
  allow("organizer", "admin"),
  asyncHandler(async (req, res) => {
    if (
      req.user.role === "organizer" &&
      !(await Event.exists({ _id: req.params.id, organizerId: req.user.id }))
    )
      return res.sendStatus(403);
    res
      .type("text/csv")
      .setHeader("Content-Disposition", 'attachment; filename="attendees.csv"');
    res.write("booking_code,seat,event\r\n");
    for await (const b of Booking.find({
      eventId: req.params.id,
      status: "confirmed",
    }).cursor()) {
      const row =
        [
          b.bookingCode,
          b.seats.map((s) => s.seatNumber).join(" "),
          req.params.id,
        ]
          .map(
            (v) =>
              `"${v
                .replace(/[\r\n]/g, " ")
                .replace(/"/g, '""')
                .replace(/^([=+@-])/, " $1")}"`,
          )
          .join(",") + "\r\n";
      if (!res.write(row)) await new Promise((ok) => res.once("drain", ok));
    }
    res.end();
  }),
);
export { router as bookingRoutes };
