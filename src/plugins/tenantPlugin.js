const mongoose = require('mongoose');

module.exports = function tenantPlugin(schema) {
  schema.add({
    tenantId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  });

  const methods = [
    'find', 'findOne', 'countDocuments', 'updateOne', 'updateMany',
    'deleteOne', 'deleteMany', 'findOneAndUpdate', 'findOneAndDelete',
  ];

  methods.forEach((m) => {
    schema.pre(m, function () {
      if (this.options && this.options.bypassTenant) return;
      const ctx = this.options && this.options.tenantContext;
      if (!ctx || !ctx.tenantId) {
        throw new Error(`Tenant context missing for ${m}`);
      }
      this.where({ tenantId: ctx.tenantId });
    });
  });

  schema.pre('save', function (next) {
    if (this.$options && this.$options.bypassTenant) return next();
    const ctx = this.$options && this.$options.tenantContext;
    if (ctx && ctx.tenantId) this.tenantId = ctx.tenantId;
    if (!this.tenantId) return next(new Error('tenantId missing on save'));
    next();
  });
};