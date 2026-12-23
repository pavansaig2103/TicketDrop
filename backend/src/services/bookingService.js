import mongoose from "mongoose";
import QRCode from "qrcode";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { Event, Seat, Booking, AuditLog } from "../models/index.js";
async function acquireSeats(eventId, userId, ids) {
  const event = await Event.findOne({ _id: eventId, status: "published" });
  if (!event)
    throw Object.assign(new Error("Event is unavailable"), { status: 404 });
  if (new Set(ids).size !== ids.length)
    throw Object.assign(new Error("Duplicate seats"), { status: 400 });
  const expires = new Date(Date.now() + 300000),
    claimed = [];
  for (const id of ids) {
    const seat = await Seat.findOneAndUpdate(
      { _id: id, eventId, status: "available" },
      { $set: { status: "locked", lockedBy: userId, lockExpiresAt: expires } },
      { new: true },
    );
    if (!seat) {
      const expired = await Seat.findOneAndUpdate(
        {
          _id: id,
          eventId,
          status: "locked",
          lockExpiresAt: { $lte: new Date() },
        },
        { $set: { lockedBy: userId, lockExpiresAt: expires } },
        { new: true },
      );
      if (!expired) {
        await Seat.updateMany(
          { _id: { $in: claimed }, lockedBy: userId, status: "locked" },
          {
            $set: { status: "available" },
            $unset: { lockedBy: 1, lockExpiresAt: 1 },
          },
        );
        throw Object.assign(
          new Error("A selected seat is no longer available"),
          { status: 409 },
        );
      }
    }
    claimed.push(id);
  }
  return { seatIds: claimed, lockExpiresAt: expires };
}
async function releaseSeat(id, userId) {
  const seat = await Seat.findOneAndUpdate(
    { _id: id, status: "locked", lockedBy: userId },
    {
      $set: { status: "available" },
      $unset: { lockedBy: 1, lockExpiresAt: 1 },
    },
    { new: true },
  );
  if (!seat)
    throw Object.assign(new Error("Lock is no longer yours"), { status: 409 });
  return { released: true };
}
async function confirmBooking(eventId, userId, ids, buyerDetails = {}) {
  const session = await mongoose.startSession();
  let booking;
  try {
    await session.withTransaction(async () => {
      const seats = await Seat.find({
        _id: { $in: ids },
        eventId,
        status: "locked",
        lockedBy: userId,
        lockExpiresAt: { $gt: new Date() },
      }).session(session);
      if (seats.length !== ids.length)
        throw Object.assign(
          new Error(
            "One or more seat locks expired. Please select seats again.",
          ),
          { status: 409 },
        );
      const event = await Event.findOne({
        _id: eventId,
        status: "published",
      }).session(session);
      if (!event)
        throw Object.assign(new Error("Event unavailable"), { status: 409 });
      [booking] = await Booking.create(
        [
          {
            bookingCode: `TD-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
            eventId,
            userId,
            buyerDetails,
            seats: seats.map((s) => ({
              seatId: s._id,
              seatNumber: s.seatNumber,
              tier: s.tier,
              price: s.price,
            })),
            totalAmount: seats.reduce((n, s) => n + s.price, 0),
            status: "confirmed",
          },
        ],
        { session },
      );
      await Seat.updateMany(
        {
          _id: { $in: ids },
          eventId,
          lockedBy: userId,
          status: "locked",
          lockExpiresAt: { $gt: new Date() },
        },
        {
          $set: { status: "booked" },
          $unset: { lockedBy: 1, lockExpiresAt: 1 },
        },
        { session },
      );
      await AuditLog.create(
        [
          {
            actorId: userId,
            action: "booking.confirmed",
            entityType: "Booking",
            entityId: booking._id,
          },
        ],
        { session },
      );
    });
  } finally {
    await session.endSession();
  }
  const dir = join(process.cwd(), "uploads", "tickets");
  mkdirSync(dir, { recursive: true });
  const path = join(dir, `${booking.bookingCode}.png`);
  await QRCode.toFile(
    path,
    JSON.stringify({ bookingCode: booking.bookingCode }),
    { width: 420, margin: 2 },
  );
  booking.ticketFilePath = path;
  await booking.save();
  return booking;
}

export { acquireSeats, releaseSeat, confirmBooking };
