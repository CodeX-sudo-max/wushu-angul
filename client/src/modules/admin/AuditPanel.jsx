import { useEffect, useState } from 'react';
import { api } from '../../services/api.js';

export function AuditPanel() {
  const [logs, setLogs] = useState([]);
  const [actor, setActor] = useState('');
  const [action, setAction] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [expandedId, setExpandedId] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  async function load(e) {
    if (e) e.preventDefault();
    setErrorMsg('');
    try {
      const res = await api.getAuditLogs({ actor, action, from, to, limit: 100 });
      setLogs(res.logs || []);
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  useEffect(() => {
    let active = true;
    api
      .getAuditLogs({ limit: 100 })
      .then((res) => {
        if (active) setLogs(res.logs || []);
      })
      .catch((err) => {
        if (active) setErrorMsg(err.message);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <h2 className="t-headline-md" style={{ textTransform: 'uppercase', margin: 0 }}>
          Append-Only Audit Log
        </h2>
        <p className="t-body-md text-muted" style={{ margin: '4px 0 0' }}>
          Permanent immutable record of logins, content updates, permission changes, and visitor
          submissions.
        </p>
      </div>

      <form
        onSubmit={load}
        style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}
      >
        <input
          value={actor}
          onChange={(e) => setActor(e.target.value)}
          placeholder="Filter by actor email..."
          className="field-input"
          style={{ width: 200 }}
        />
        <input
          value={action}
          onChange={(e) => setAction(e.target.value)}
          placeholder="Filter by action..."
          className="field-input"
          style={{ width: 180 }}
        />
        <input
          type="date"
          aria-label="From date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="field-input"
          style={{ width: 155 }}
        />
        <input
          type="date"
          aria-label="To date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="field-input"
          style={{ width: 155 }}
        />
        <button type="submit" className="btn btn--primary btn--xs">
          Apply Filter
        </button>
      </form>

      {errorMsg && <div className="admin-banner admin-banner--error">{errorMsg}</div>}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Time</th>
              <th>Actor</th>
              <th>Action</th>
              <th>Summary</th>
              <th>Status</th>
              <th>Diff</th>
            </tr>
          </thead>
          <tbody>
            {logs.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-muted">
                  No matching audit entries recorded.
                </td>
              </tr>
            ) : (
              logs.map((log) => {
                const hasDiff = log.before !== null || log.after !== null;
                const isOpen = expandedId === log.id;
                return (
                  <tr key={log.id}>
                    <td className="tabular-nums">{new Date(log.timestamp).toLocaleString()}</td>
                    <td>
                      <div>{log.actorEmail}</div>
                      <div className="t-label-sm text-muted">{log.actorRole}</div>
                    </td>
                    <td>
                      <code>{log.action}</code>
                    </td>
                    <td>
                      <div>{log.summary}</div>
                      {isOpen && hasDiff && (
                        <pre
                          style={{
                            margin: '8px 0 0',
                            padding: 8,
                            borderRadius: 6,
                            background: 'var(--surface-low)',
                            fontSize: 11,
                            overflowX: 'auto',
                            maxWidth: 420,
                          }}
                        >
                          {JSON.stringify({ before: log.before, after: log.after }, null, 2)}
                        </pre>
                      )}
                    </td>
                    <td>
                      <span className="pill-badge">{log.status}</span>
                    </td>
                    <td>
                      {hasDiff && (
                        <button
                          type="button"
                          className="btn btn--surface btn--xs"
                          onClick={() => setExpandedId(isOpen ? '' : log.id)}
                        >
                          {isOpen ? 'Hide' : 'View'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
