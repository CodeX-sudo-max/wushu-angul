function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

export function createAuditRepository(ctx) {
  return {
    async appendAuditLog(entry) {
      const state = await ctx.getState();
      const retentionDays = Math.max(1, Number(state.settings?.auditRetentionDays || 365));
      const cutoffIso = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000).toISOString();

      const prevLogs = state.auditLogs;
      const nextLogs = [entry, ...prevLogs].filter((l) => l.timestamp >= cutoffIso);
      if (nextLogs.length > 5000) {
        nextLogs.length = 5000;
      }

      await ctx.persistChange(
        () => {
          state.auditLogs = nextLogs;
        },
        async () => {
          await ctx.models.AuditLogModel.create(entry);
          await ctx.models.AuditLogModel.deleteMany({ timestamp: { $lt: cutoffIso } });
        },
        () => {
          state.auditLogs = prevLogs;
        },
      );
      return clone(entry);
    },

    async queryAuditLogs({ actor, action, from, to, limit = 100 } = {}) {
      const state = await ctx.getState();
      const cappedLimit = Math.min(Math.max(1, Number(limit) || 100), 500);

      if (ctx.isMongoBackend()) {
        if (!ctx.isLiveDbConnected()) {
          throw ctx.createDbError('MongoDB connection lost while querying audit logs.');
        }
        const filter = {};
        if (actor) {
          const rx = new RegExp(String(actor).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
          filter.$or = [{ actorEmail: rx }, { actorId: rx }];
        }
        if (action) {
          filter.action = new RegExp(String(action).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        }
        if (from || to) {
          filter.timestamp = {};
          if (from) filter.timestamp.$gte = from;
          if (to) filter.timestamp.$lte = `${to}T23:59:59.999Z`;
        }
        try {
          const rows = await ctx.models.AuditLogModel.find(filter)
            .sort({ timestamp: -1 })
            .limit(cappedLimit)
            .lean();
          return rows.map(({ _id, __v, ...rest }) => rest);
        } catch (cause) {
          throw ctx.createDbError(cause?.message || 'Audit log query failed.', cause);
        }
      }

      let logs = state.auditLogs;
      if (actor) {
        const q = String(actor).toLowerCase();
        logs = logs.filter(
          (l) =>
            (l.actorEmail || '').toLowerCase().includes(q) ||
            (l.actorId || '').toLowerCase().includes(q),
        );
      }
      if (action) {
        const q = String(action).toLowerCase();
        logs = logs.filter((l) => (l.action || '').toLowerCase().includes(q));
      }
      if (from) {
        logs = logs.filter((l) => l.timestamp >= from);
      }
      if (to) {
        logs = logs.filter((l) => l.timestamp <= `${to}T23:59:59.999Z`);
      }
      return clone(logs.slice(0, cappedLimit));
    },
  };
}
