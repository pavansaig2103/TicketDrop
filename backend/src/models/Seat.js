import { Schema, model } from "mongoose";
const schema = new Schema(
  {
    eventId: { type: Schema.Types.ObjectId, ref: "Event", required: true },
    seatNumber: { type: String, required: true },
    tier: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ["available", "locked", "booked"],
      default: "available",
      index: true,
    },
    lockedBy: { type: Schema.Types.ObjectId, ref: "User" },
    lockExpiresAt: Date,
  },
  { timestamps: true },
);
schema.index({ eventId: 1, seatNumber: 1 }, { unique: true });
const Seat = model("Seat", schema);

export { Seat };
