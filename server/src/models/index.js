import mongoose from 'mongoose';

const RoleSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true, unique: true },
    description: { type: String, default: '' },
    isSystem: { type: Boolean, default: false },
    permissions: [{ type: String }],
  },
  { timestamps: true },
);

const UserSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    roleId: { type: String, default: '', index: true },
    roleIds: { type: [String], default: [], index: true },
    passwordHash: { type: String, required: true },
    isActive: { type: Boolean, default: true },
    passwordChangedAt: { type: String, default: '' },
    failedLoginCount: { type: Number, default: 0 },
    lockUntil: { type: String, default: '' },
    resetTokenHash: { type: String, default: '' },
    resetTokenExpiresAt: { type: String, default: '' },
  },
  { timestamps: true },
);

const StateSnapshotSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    payload: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true },
);

const AuditLogSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    actorId: { type: String, default: 'anonymous', index: true },
    actorEmail: { type: String, default: 'anonymous' },
    actorRole: { type: String, default: 'Visitor' },
    action: { type: String, required: true, index: true },
    resourceType: { type: String, required: true, index: true },
    resourceId: { type: String, default: '' },
    summary: { type: String, default: '' },
    status: { type: String, enum: ['success', 'failure'], default: 'success' },
    ip: { type: String, default: '' },
    userAgent: { type: String, default: '' },
    before: { type: mongoose.Schema.Types.Mixed, default: null },
    after: { type: mongoose.Schema.Types.Mixed, default: null },
    timestamp: { type: String, required: true, index: true },
  },
  { versionKey: false },
);

export const RoleModel = mongoose.models.Role || mongoose.model('Role', RoleSchema);
export const UserModel = mongoose.models.User || mongoose.model('User', UserSchema);
export const StateSnapshotModel =
  mongoose.models.StateSnapshot || mongoose.model('StateSnapshot', StateSnapshotSchema);
export const AuditLogModel = mongoose.models.AuditLog || mongoose.model('AuditLog', AuditLogSchema);
