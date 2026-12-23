import { Schema, model } from "mongoose";
const schema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      lowercase: true,
      unique: true,
      index: true,
    },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ["buyer", "organizer", "admin"],
      default: "buyer",
      required: true,
    },
  },
  { timestamps: true },
);
const User = model("User", schema);

export { User };
