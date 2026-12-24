import { Schema, model } from "mongoose";
const schema = new Schema(
  {
    title: { type: String, required: true },
    eventType: { type: String, trim: true, maxlength: 100 },
    description: { type: String, required: true },
    city: { type: String, required: true, index: true },
    venue: { type: String, required: true },
    genre: { type: String, required: true, index: true },
    eventDate: { type: Date, required: true, index: true },
    duration: { type: String, default: "3 hours" },
    bannerPath: String,
    posterKey: { type: String, trim: true, maxlength: 100 },
    organizerId: { type: Schema.Types.ObjectId, ref: "User" },
    demo: { type: Boolean, default: false },
    tiers: [
      {
        name: { type: String, required: true },
        price: { type: Number, min: 0, required: true },
        totalSeats: { type: Number, min: 1, required: true },
      },
    ],
    status: {
      type: String,
      enum: ["draft", "pending", "published", "cancelled"],
      default: "published",
      index: true,
    },
  },
  { timestamps: true },
);
const Event = model("Event", schema);

export { Event };
