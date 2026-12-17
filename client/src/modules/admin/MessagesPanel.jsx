import { useCallback, useEffect, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { api } from '../../services/api.js';
import { hasPermission } from './cmsConfig.js';

function MessagesPanel({ user }) {
  const [messages, setMessages] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [status, setStatus] = useState('');

  const canDelete = hasPermission(user, 'messages.delete');

  const load = useCallback(async () => {
    try {
      const [mRes, nRes] = await Promise.all([api.listMessages(), api.listNewsletter()]);
      setMessages(mRes.items || []);
      setSubscribers(nRes.items || []);
    } catch (err) {
      setStatus(err.message);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([api.listMessages(), api.listNewsletter()])
      .then(([mRes, nRes]) => {
        if (!active) return;
        setMessages(mRes.items || []);
        setSubscribers(nRes.items || []);
      })
      .catch((err) => {
        if (active) setStatus(err.message);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleStatus(id, nextStatus) {
    try {
      await api.updateMessageStatus(id, nextStatus);
      await load();
    } catch (err) {
      setStatus(err.message);
    }
  }

  async function handleDelete(id) {
    try {
      await api.deleteMessage(id);
      await load();
    } catch (err) {
      setStatus(err.message);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {status && <p className="t-body-md text-orange">{status}</p>}

      <div className="surface-card">
        <h2 className="t-headline-md" style={{ textTransform: 'uppercase', marginBottom: 12 }}>
          Visitor Enquiries &amp; Questions ({messages.length})
        </h2>

        {messages.length === 0 ? (
          <p className="t-body-md text-muted" style={{ margin: 0 }}>
            No visitor submissions received yet.
          </p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Source</th>
                  <th>Sender</th>
                  <th>Details</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {messages.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <span className="pill-badge">{m.sourceType}</span>
                    </td>
                    <td>
                      <strong>{m.fullName}</strong>
                      <div className="t-label-sm text-muted">{m.email || m.phone}</div>
                    </td>
                    <td>
                      {m.subject && <div><strong>{m.subject}</strong></div>}
                      <div className="text-muted">{m.message || m.dojoName}</div>
                      {(m.dojoName || m.dojoLocation || m.headCoach || m.approxStudents || m.socialLink) && (
                        <div className="t-label-sm text-muted" style={{ marginTop: 4 }}>
                          {[
                            m.dojoName && `Dojo: ${m.dojoName}`,
                            m.dojoLocation && `Location: ${m.dojoLocation}`,
                            m.headCoach && `Coach: ${m.headCoach}`,
                            m.approxStudents && `Students: ${m.approxStudents}`,
                            m.socialLink && `Link: ${m.socialLink}`,
                          ]
                            .filter(Boolean)
                            .join(' • ')}
                        </div>
                      )}
                    </td>
                    <td>
                      <select
                        aria-label="Submission status"
                        value={m.status || 'new'}
                        onChange={(e) => handleStatus(m.id, e.target.value)}
                        className="field-select"
                        style={{ width: 120, padding: '6px 10px' }}
                      >
                        <option value="new">New</option>
                        <option value="reviewed">Reviewed</option>
                        <option value="resolved">Resolved</option>
                      </select>
                    </td>
                    <td>
                      {canDelete && (
                        <button
                          type="button"
                          className="btn btn--surface btn--xs"
                          onClick={() => handleDelete(m.id)}
                        >
                          <Icon name="delete" size={14} />
                          <span>Delete</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="surface-card">
        <h3 className="t-title-lg" style={{ textTransform: 'uppercase', marginBottom: 10 }}>
          Newsletter Subscribers ({subscribers.length})
        </h3>
        {subscribers.length === 0 ? (
          <p className="t-body-md text-muted" style={{ margin: 0 }}>
            No newsletter subscribers yet.
          </p>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {subscribers.map((s) => (
              <span key={s.id} className="pill-badge">
                {s.email}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default MessagesPanel;
