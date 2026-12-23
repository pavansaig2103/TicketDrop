import { Seat } from "../models/index.js";
function startLockCleanup() {
  return setInterval(
    () =>
      Seat.updateMany(
        { status: "locked", lockExpiresAt: { $lte: new Date() } },
        {
          $set: { status: "available" },
          $unset: { lockedBy: 1, lockExpiresAt: 1 },
        },
      ).catch((e) => console.error("Lock cleanup failed", e.message)),
    30000,
  );
}

export { startLockCleanup };
