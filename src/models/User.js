const mongoose = require('mongoose');
const tenantPlugin = require('../plugins/tenantPlugin');

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    name: { type: String, required: true },
    role: { type: String, enum: ['admin', 'agent', 'customer'], required: true },
    refreshTokenHash: { type: String, default: null },
  },
  { timestamps: true }
);

userSchema.index({ tenantId: 1, email: 1 }, { unique: true });
userSchema.plugin(tenantPlugin);

module.exports = mongoose.model('User', userSchema);