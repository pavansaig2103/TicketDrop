import { Schema, model } from "mongoose";
const schema = new Schema(
  {
    bookingCode: { type: String, required: true, unique: true },
    eventId: {
      type: Schema.Types.ObjectId,
      ref: "Event",
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    buyerDetails: { name: String, email: String, phone: String },
    seats: [
      {
        seatId: Schema.Types.ObjectId,
        seatNumber: String,
        tier: String,
        price: Number,
      },
    ],
    totalAmount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ["confirmed", "cancelled"],
      default: "confirmed",
    },
    ticketFilePath: String,
    demo: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);
const Booking = model("Booking", schema);

export { Booking };
