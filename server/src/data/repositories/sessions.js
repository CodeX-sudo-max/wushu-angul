function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

export function createSessionsRepository(ctx) {
  return {
    async saveSession(sid, sessionData) {
      const state = await ctx.getState();
      if (!state.sessions) state.sessions = {};
      state.sessions[sid] = sessionData;
      if (!ctx.isMongoBackend()) {
        await ctx.persistFile();
      }
    },

    async getSession(sid) {
      const state = await ctx.getState();
      return state.sessions?.[sid] ? clone(state.sessions[sid]) : null;
    },

    async deleteSession(sid) {
      const state = await ctx.getState();
      if (state.sessions?.[sid]) {
        delete state.sessions[sid];
        if (!ctx.isMongoBackend()) {
          await ctx.persistFile();
        }
      }
    },

    async deleteUserSessions(userId) {
      const state = await ctx.getState();
      if (!state.sessions) return;
      let changed = false;
      for (const [sid, s] of Object.entries(state.sessions)) {
        if (s.userId === userId) {
          delete state.sessions[sid];
          changed = true;
        }
      }
      if (changed && !ctx.isMongoBackend()) {
        await ctx.persistFile();
      }
    },
  };
}
