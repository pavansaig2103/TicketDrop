import "dotenv/config";
import mongoose from "mongoose";
import { User } from "../src/models/User.js";
import { hash } from "../src/security.js";

const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
const name = process.env.BOOTSTRAP_ADMIN_NAME?.trim();
const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI must be configured");
if (!email || !name || !password || password.length < 12)
  throw new Error("Set BOOTSTRAP_ADMIN_EMAIL, BOOTSTRAP_ADMIN_NAME, and a BOOTSTRAP_ADMIN_PASSWORD with at least 12 characters");

try {
  await mongoose.connect(process.env.MONGODB_URI);
  if (await User.exists({ email })) throw new Error("An account already exists for that email; no role was changed");
  await User.create({ name, email, passwordHash: await hash(password), role: "admin" });
  console.log(`Admin account created for ${email}`);
} finally {
  await mongoose.disconnect();
}
