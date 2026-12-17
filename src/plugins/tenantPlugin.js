/**
 * Central multi-tenancy enforcement.
 * - Adds tenantId to all queries automatically.
 * - Adds tenantId to documents on save.
 * - Throws if tenantId missing from context.
 */
module.exports = function tenantPlugin(schema) {
  schema.add({ tenantId: { type: require('mongoose').Schema.Types.ObjectId, required: true, index: true } });

  const methods = [
    'find', 'findOne', 'countDocuments', 'updateOne', 'updateMany',
    'deleteOne', 'deleteMany', 'findOneAndUpdate', 'findOneAndDelete',
  ];

  methods.forEach((m) => {
    schema.pre(m, function () {
      const ctx = this.options && this.options.tenantContext;
      if (!ctx || !ctx.tenantId) {
        throw new Error(`Tenant context missing for ${m}`);
      }
      // merge tenantId into filter
      this.where({ tenantId: ctx.tenantId });
    });
  });

  schema.pre('save', function (next) {
    const ctx = this.$options && this.$options.tenantContext;
    if (ctx && ctx.tenantId) this.tenantId = ctx.tenantId;
    if (!this.tenantId) return next(new Error('tenantId missing on save'));
    next();
  });
};