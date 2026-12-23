import { Booking } from "../models/index.js";
import {
  acquireSeats,
  releaseSeat,
  confirmBooking,
} from "../services/bookingService.js";
import { z } from "zod";
async function lock(req, res) {
  const seatIds = z.array(z.string()).min(1).max(12).parse(req.body.seatIds);
  return res.locals.ok(await acquireSeats(req.params.id, req.user.id, seatIds));
}
async function release(req, res) {
  return res.locals.ok(await releaseSeat(req.params.seatId, req.user.id));
}
async function confirm(req, res) {
  const body = z
    .object({
      seatIds: z.array(z.string()).min(1).max(12),
      buyerDetails: z
        .object({
          name: z.string().min(2),
          email: z.string().email(),
          phone: z.string().min(8).max(20),
        })
        .optional(),
    })
    .parse(req.body);
  return res.locals.ok(
    await confirmBooking(
      req.params.id,
      req.user.id,
      body.seatIds,
      body.buyerDetails,
    ),
    null,
    201,
  );
}
async function myBookings(req, res) {
  return res.locals.ok(
    await Booking.find({ userId: req.user.id }).populate("eventId"),
  );
}
async function bookingDetail(req, res) {
  const item = await Booking.findOne({
    _id: req.params.id,
    userId: req.user.id,
  }).populate("eventId");
  if (!item)
    return res.status(404).json({
      success: false,
      data: null,
      meta: null,
      error: { message: "Booking not found" },
    });
  return res.locals.ok(item);
}

export { lock, release, confirm, myBookings, bookingDetail };
