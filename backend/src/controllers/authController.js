import mongoose from "mongoose";
import { z } from "zod";
import { User, AuditLog } from "../models/index.js";
import { auth, hash, issue } from "../security.js";
async function register(req, res) {
  const b = z
    .object({
      name: z.string().min(2).max(80),
      email: z.string().trim().email().transform((value) => value.toLowerCase()),
      password: z.string().min(8).max(72),
    })
    .parse(req.body);
  let u;
  try {
    u = await User.create({
      name: b.name.trim(),
      email: b.email,
      passwordHash: await hash(b.password),
      role: "buyer",
    });
  } catch (error) {
    if (error?.code === 11000)
      return res.status(409).json({
        success: false,
        data: null,
        meta: null,
        error: { message: "An account with this email already exists" },
      });
    throw error;
  }
  return res.locals.ok(await issue(u), null, 201);
}
async function login(req, res) {
  const b = z
    .object({ email: z.string().trim().email().transform((value) => value.toLowerCase()), password: z.string() })
    .parse(req.body);
  const u = await User.findOne({ email: b.email }).select(
    "+passwordHash",
  );
  if (!u || !(await auth(b.password, u.passwordHash)))
    return res.status(401).json({
      success: false,
      data: null,
      meta: null,
      error: { message: "Email or password is incorrect" },
    });
  return res.locals.ok(await issue(u));
}
async function me(req, res) {
  return res.locals.ok(
    await User.findById(req.user.id).select("-passwordHash"),
  );
}

async function listUsers(req, res) {
  const users = await User.find().select("name email role createdAt").sort({ createdAt: -1 }).limit(500).lean();
  return res.locals.ok(users);
}

async function updateUserRole(req, res) {
  const id = z.string().regex(/^[a-f\d]{24}$/i, "Invalid user id").parse(req.params.id);
  const { role } = z.object({ role: z.enum(["buyer", "organizer", "admin"]) }).parse(req.body);
  if (id === req.user.id && role !== "admin")
    throw Object.assign(new Error("Sign in with another admin before changing your own access"), { status: 409 });
  const session = await mongoose.startSession();
  let user;
  try {
    await session.withTransaction(async () => {
      user = await User.findById(id).session(session);
      if (!user) throw Object.assign(new Error("User not found"), { status: 404 });
      user.role = role;
      await user.save({ session });
      await AuditLog.create([{ actorId: req.user.id, action: "user.role.updated", entityType: "User", entityId: user._id, metadata: { role } }], { session });
    });
  } finally {
    await session.endSession();
  }
  user = await User.findById(id).select("name email role createdAt");
  return res.locals.ok(user);
}

export { register, login, me, listUsers, updateUserRole };
