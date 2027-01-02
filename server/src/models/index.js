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
    mustChangePassword: { type: Boolean, default: false },
    passwordChangedAt: { type: String, default: '' },
    failedLoginCount: { type: Number, default: 0 },
    lockUntil: { type: String, default: '' },
    resetTokenHash: { type: String, default: '' },
    resetTokenExpiresAt: { type: String, default: '' },
  },
  { timestamps: true },
);

const ContentItemSchema = new mongoose.Schema(
  {
    section: { type: String, required: true, index: true },
    itemId: { type: String, required: true, unique: true },
    data: { type: mongoose.Schema.Types.Mixed, required: true },
    isVisible: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);
ContentItemSchema.index({ section: 1, order: 1, createdAt: -1 });

const SiteSectionSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    data: { type: mongoose.Schema.Types.Mixed, required: true },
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
export const ContentItemModel =
  mongoose.models.ContentItem || mongoose.model('ContentItem', ContentItemSchema);
export const SiteSectionModel =
  mongoose.models.SiteSection || mongoose.model('SiteSection', SiteSectionSchema);
export const AuditLogModel = mongoose.models.AuditLog || mongoose.model('AuditLog', AuditLogSchema);
