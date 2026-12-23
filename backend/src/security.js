import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
const secret = () => {
  if (process.env.NODE_ENV === "production" && (process.env.JWT_SECRET || "").length < 32)
    throw new Error("JWT_SECRET must contain at least 32 characters in production");
  return (
    process.env.JWT_SECRET ||
    "ticketdrop-development-only-secret-change-before-deploying"
  );
};
async function issue(user) {
  const token = jwt.sign({ id: String(user._id), role: user.role }, secret(), {
    expiresIn: "7d",
  });
  return {
    token,
    user: {
      id: String(user._id),
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
}
async function hash(password) {
  return bcrypt.hash(password, 12);
}
async function auth(password, encoded) {
  return bcrypt.compare(password, encoded);
}
function protect(req, res, next) {
  try {
    const value = req.headers.authorization || "";
    if (!value.startsWith("Bearer "))
      return res.status(401).json({
        success: false,
        data: null,
        meta: null,
        error: { message: "Sign in required" },
      });
    req.user = jwt.verify(value.slice(7), secret());
    next();
  } catch {
    return res.status(401).json({
      success: false,
      data: null,
      meta: null,
      error: { message: "Invalid or expired session" },
    });
  }
}
function allow(...roles) {
  return (req, res, next) =>
    roles.includes(req.user?.role)
      ? next()
      : res.status(403).json({
          success: false,
          data: null,
          meta: null,
          error: { message: "You do not have permission" },
        });
}

export { issue, hash, auth, protect, allow };
