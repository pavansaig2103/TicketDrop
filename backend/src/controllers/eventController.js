import mongoose from "mongoose";
import { Event, Seat, Booking, AuditLog } from "../models/index.js";
import { z } from "zod";

const tierInput = z.object({
  name: z.string().trim().min(2).max(60),
  price: z.coerce.number().min(0).max(1000000),
  totalSeats: z.coerce.number().int().min(1).max(5000),
});
const eventFields = {
  title: z.string().trim().min(3).max(120),
  eventType: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().min(20).max(3000),
  city: z.string().trim().min(2).max(100),
  venue: z.string().trim().min(3).max(180),
  genre: z.string().trim().min(2).max(80),
  eventDate: z.coerce.date(),
  duration: z.string().trim().min(2).max(40),
  tiers: z.array(tierInput).min(1).max(8),
};
const createEventSchema = z.object(eventFields);
const updateEventSchema = z.object({
  title: eventFields.title.optional(),
  eventType: eventFields.eventType.optional(),
  description: eventFields.description.optional(),
  city: eventFields.city.optional(),
  venue: eventFields.venue.optional(),
  genre: eventFields.genre.optional(),
  eventDate: eventFields.eventDate.optional(),
  duration: eventFields.duration.optional(),
  tiers: eventFields.tiers.optional(),
  status: z.enum(["draft", "pending", "published", "cancelled"]).optional(),
}).refine((value) => Object.keys(value).length > 0, "Provide at least one event field");

function makeSeats(eventId, tiers) {
  return tiers.flatMap((tier, tierIndex) =>
    Array.from({ length: tier.totalSeats }, (_, index) => ({
      eventId,
      seatNumber: `${String.fromCharCode(65 + tierIndex)}-${String(index + 1).padStart(3, "0")}`,
      tier: tier.name,
      price: tier.price,
      status: "available",
    })),
  );
}
async function listEvents(req, res) {
  const q = z
    .object({
      search: z.string().optional(),
      city: z.string().optional(),
      genre: z.string().optional(),
      sort: z.enum(["date", "price"]).default("date"),
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(48).default(24),
    })
    .parse(req.query);
  const filter = { status: "published" };
  if (q.search)
    filter.$or = ["title", "venue", "description"].map((key) => ({
      [key]: { $regex: q.search, $options: "i" },
    }));
  if (q.city) filter.city = q.city;
  if (q.genre) filter.genre = q.genre;
  const [data, total] = await Promise.all([
    Event.find(filter)
      .sort(q.sort === "price" ? { "tiers.price": 1 } : { eventDate: 1 })
      .skip((q.page - 1) * q.limit)
      .limit(q.limit),
    Event.countDocuments(filter),
  ]);
  return res.locals.ok(data, { page: q.page, limit: q.limit, total });
}
async function getEvent(req, res) {
  const event = await Event.findOne({
    _id: req.params.id,
    status: "published",
  });
  if (!event)
    return res.status(404).json({
      success: false,
      data: null,
      meta: null,
      error: { message: "Event not found" },
    });
  return res.locals.ok(event);
}
async function getSeats(req, res) {
  return res.locals.ok(
    await Seat.find({ eventId: req.params.id })
      .select("seatNumber tier price status lockExpiresAt")
      .lean(),
  );
}

async function managedEvents(req, res) {
  const filter = req.user.role === "admin" ? {} : { organizerId: req.user.id };
  const [events, sales] = await Promise.all([
    Event.find(filter).sort({ updatedAt: -1 }).lean(),
    Booking.aggregate([
      { $match: { status: "confirmed" } },
      { $group: { _id: "$eventId", bookings: { $sum: 1 }, tickets: { $sum: { $size: "$seats" } }, gross: { $sum: "$totalAmount" } } },
    ]),
  ]);
  const totals = new Map(sales.map((row) => [String(row._id), row]));
  return res.locals.ok(events.map((event) => ({
    ...event,
    sales: totals.get(String(event._id)) || { bookings: 0, tickets: 0, gross: 0 },
  })));
}

async function createManagedEvent(req, res) {
  const input = createEventSchema.parse(req.body);
  if (new Set(input.tiers.map((tier) => tier.name.toLowerCase())).size !== input.tiers.length)
    throw Object.assign(new Error("Ticket category names must be unique"), { status: 400 });
  const session = await mongoose.startSession();
  let event;
  try {
    await session.withTransaction(async () => {
      [event] = await Event.create([{
        ...input,
        organizerId: req.user.id,
        demo: false,
        status: req.user.role === "admin" ? "published" : "pending",
      }], { session });
      await Seat.insertMany(makeSeats(event._id, input.tiers), { session, ordered: true });
      await AuditLog.create([{
        actorId: req.user.id,
        action: "event.created",
        entityType: "Event",
        entityId: event._id,
        metadata: { title: event.title, status: event.status },
      }], { session });
    });
  } finally {
    await session.endSession();
  }
  return res.locals.ok(event, null, 201);
}

async function updateManagedEvent(req, res) {
  const input = updateEventSchema.parse(req.body);
  if (req.user.role !== "admin" && input.status !== undefined)
    throw Object.assign(new Error("Only admins can change event review status"), { status: 403 });
  const session = await mongoose.startSession();
  let event;
  try {
    await session.withTransaction(async () => {
      event = await Event.findById(req.params.id).session(session);
      if (!event) throw Object.assign(new Error("Event not found"), { status: 404 });
      if (req.user.role === "organizer" && String(event.organizerId) !== req.user.id)
        throw Object.assign(new Error("You can only edit your own events"), { status: 403 });
      if (input.tiers) {
        const oldNames = event.tiers.map((tier) => tier.name).sort();
        const newNames = input.tiers.map((tier) => tier.name).sort();
        if (oldNames.length !== newNames.length || oldNames.some((name, index) => name !== newNames[index]))
          throw Object.assign(new Error("Keep existing ticket category names when editing capacity or price"), { status: 409 });
        const now = new Date();
        for (const next of input.tiers) {
          const currentCount = await Seat.countDocuments({ eventId: event._id, tier: next.name }).session(session);
          if (next.totalSeats < currentCount) {
            const protectedCount = await Seat.countDocuments({ eventId: event._id, tier: next.name, $or: [
              { status: "booked" },
              { status: "locked", lockExpiresAt: { $gt: now } },
            ] }).session(session);
            if (next.totalSeats < protectedCount)
              throw Object.assign(new Error(`Capacity for ${next.name} cannot go below its ${protectedCount} booked or actively held seats`), { status: 409 });
            let remaining = currentCount - next.totalSeats;
            const available = await Seat.find({ eventId: event._id, tier: next.name, status: "available" })
              .sort({ seatNumber: -1 }).limit(remaining).select("_id").session(session).lean();
            const removeIds = available.map((seat) => seat._id);
            remaining -= removeIds.length;
            if (remaining > 0) {
              const expired = await Seat.find({ eventId: event._id, tier: next.name, status: "locked", lockExpiresAt: { $lte: now } })
                .sort({ seatNumber: -1 }).limit(remaining).select("_id").session(session).lean();
              removeIds.push(...expired.map((seat) => seat._id));
              remaining -= expired.length;
            }
            if (remaining > 0)
              throw Object.assign(new Error(`Capacity for ${next.name} cannot be reduced while seats are in use`), { status: 409 });
            await Seat.deleteMany({ _id: { $in: removeIds }, status: { $in: ["available", "locked"] } }).session(session);
          } else if (next.totalSeats > currentCount) {
            const latest = await Seat.findOne({ eventId: event._id, tier: next.name })
              .sort({ seatNumber: -1 }).select("seatNumber").session(session).lean();
            const lastNumber = Number(latest?.seatNumber.match(/(\d+)$/)?.[1] || 0);
            const tierIndex = event.tiers.findIndex((tier) => tier.name === next.name);
            const prefix = latest?.seatNumber.split("-")[0] || String.fromCharCode(65 + tierIndex);
            const additions = Array.from({ length: next.totalSeats - currentCount }, (_, index) => ({
              eventId: event._id,
              seatNumber: `${prefix}-${String(lastNumber + index + 1).padStart(3, "0")}`,
              tier: next.name,
              price: next.price,
              status: "available",
            }));
            await Seat.insertMany(additions, { session, ordered: true });
          }
          await Seat.updateMany({ eventId: event._id, tier: next.name }, { $set: { price: next.price } }, { session });
        }
      }
      const fields = { ...input };
      delete fields.tiers;
      Object.assign(event, fields);
      if (input.tiers) event.tiers = input.tiers;
      await event.save({ session });
      await AuditLog.create([{
        actorId: req.user.id,
        action: input.status ? `event.${input.status}` : "event.updated",
        entityType: "Event",
        entityId: event._id,
        metadata: { fields: Object.keys(input) },
      }], { session });
    });
  } finally {
    await session.endSession();
  }
  return res.locals.ok(event);
}

export { listEvents, getEvent, getSeats, managedEvents, createManagedEvent, updateManagedEvent };
