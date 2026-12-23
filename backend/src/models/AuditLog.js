import { Schema, model } from "mongoose";
const schema = new Schema(
  {
    actorId: { type: Schema.Types.ObjectId, ref: "User" },
    action: { type: String, required: true },
    entityType: String,
    entityId: Schema.Types.ObjectId,
    metadata: Schema.Types.Mixed,
  },
  { timestamps: true },
);
schema.index({ actorId: 1, createdAt: -1 });
const AuditLog = model("AuditLog", schema);

export { AuditLog };
