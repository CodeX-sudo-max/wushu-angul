export function createAuditQueryService({ auditService }) {
  return {
    listLogs({ actor, action, from, to, limit }) {
      return auditService.query({ actor, action, from, to, limit });
    },
  };
}
