import { useCallback, useEffect, useMemo, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { api } from '../../services/api.js';
import ConfirmDialog from './ConfirmDialog.jsx';
import { hasPermission } from './cmsConfig.js';

const PAGE_SIZE = 10;

function MessagesPanel({ user }) {
  const [messages, setMessages] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteKind, setDeleteKind] = useState('message');
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const canDelete = hasPermission(user, 'messages.delete');

  const load = useCallback(async () => {
    try {
      const [mRes, nRes] = await Promise.all([api.listMessages(), api.listNewsletter()]);
      setMessages(mRes.items || []);
      setSubscribers(nRes.items || []);
    } catch (err) {
      setErrorMsg(err.message);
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
        if (active) setErrorMsg(err.message);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredMessages = useMemo(() => {
    const q = search.trim().toLowerCase();
    return messages.filter((m) => {
      if (sourceFilter !== 'all' && m.sourceType !== sourceFilter) return false;
      if (!q) return true;
      return [m.fullName, m.email, m.phone, m.subject, m.message, m.dojoName, m.dojoLocation, m.queryType]
        .some((v) => String(v || '').toLowerCase().includes(q));
    });
  }, [messages, search, sourceFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredMessages.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedMessages = filteredMessages.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  async function confirmDelete() {
    if (!deleteTarget) return;
    setConfirmBusy(true);
    setErrorMsg('');
    setStatus('');
    try {
      if (deleteKind === 'newsletter') {
        await api.deleteNewsletterSubscriber(deleteTarget.id);
        setStatus('Newsletter subscriber removed.');
      } else {
        await api.deleteMessage(deleteTarget.id);
        if (selectedMessage?.id === deleteTarget.id) setSelectedMessage(null);
        setStatus('Visitor message deleted.');
      }
      setDeleteTarget(null);
      await load();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setConfirmBusy(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {status && <div className="admin-banner admin-banner--success" role="status">{status}</div>}
      {errorMsg && <div className="admin-banner admin-banner--error" role="alert">{errorMsg}</div>}

      <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <h2 className="t-headline-md" style={{ textTransform: 'uppercase', margin: 0 }}>
            Visitor Enquiries &amp; Questions ({messages.length})
          </h2>
          <p className="t-body-md text-muted" style={{ margin: '4px 0 0' }}>
            Visitor submissions are read-only and preserved verbatim. Staff may inspect or delete spam/resolved entries according to permissions.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, email, phone, dojo, or subject..."
            aria-label="Search visitor messages"
            className="field-input"
            style={{ flex: '1 1 220px' }}
          />
          <select
            aria-label="Filter by source form"
            value={sourceFilter}
            onChange={(e) => {
              setSourceFilter(e.target.value);
              setPage(1);
            }}
            className="field-select"
            style={{ width: 190 }}
          >
            <option value="all">All Form Sources</option>
            <option value="contact">Contact Enquiry</option>
            <option value="faq">FAQ Question</option>
            <option value="dojo-owner">Dojo Listing Enquiry</option>
          </select>
        </div>

        {filteredMessages.length === 0 ? (
          <p className="t-body-md text-muted" style={{ margin: 0 }}>
            {messages.length === 0 ? 'No visitor submissions received yet.' : 'No messages match your search filter.'}
          </p>
        ) : (
          <>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Form</th>
                    <th>Sender</th>
                    <th>Summary</th>
                    <th>Submitted</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedMessages.map((m) => (
                    <tr key={m.id}>
                      <td>
                        <span className="pill-badge">{m.sourceType}</span>
                      </td>
                      <td>
                        <strong>{m.fullName}</strong>
                        <div className="t-label-sm text-muted">
                          {[m.email, m.phone, m.contactInfo].filter(Boolean).join(' • ')}
                        </div>
                      </td>
                      <td>
                        {m.subject && <div><strong>{m.subject}</strong></div>}
                        <div className="text-muted">
                          {String(m.message || m.dojoName || '').slice(0, 120)}
                          {String(m.message || '').length > 120 ? '...' : ''}
                        </div>
                      </td>
                      <td className="t-label-sm text-muted tabular-nums">
                        {m.submittedAt || m.createdAt
                          ? new Date(m.submittedAt || m.createdAt).toLocaleDateString()
                          : '—'}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn btn--surface btn--xs"
                            onClick={() => setSelectedMessage(m)}
                          >
                            <Icon name="visibility" size={14} />
                            <span>View</span>
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              className="btn btn--surface btn--xs"
                              onClick={() => {
                                setDeleteKind('message');
                                setDeleteTarget(m);
                              }}
                            >
                              <Icon name="delete" size={14} />
                              <span>Delete</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <span className="t-label-sm text-muted tabular-nums">
                  Page {safePage} of {totalPages} ({filteredMessages.length} total)
                </span>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn--surface btn--xs"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    className="btn btn--surface btn--xs"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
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
              <span key={s.id} className="pill-badge" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span>{s.email}</span>
                {canDelete && (
                  <button
                    type="button"
                    aria-label={`Remove ${s.email}`}
                    onClick={() => {
                      setDeleteKind('newsletter');
                      setDeleteTarget(s);
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      color: 'inherit',
                    }}
                  >
                    <Icon name="close" size={12} />
                  </button>
                )}
              </span>
            ))}
          </div>
        )}
      </div>

      {selectedMessage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="msg-detail-title"
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedMessage(null);
          }}
        >
          <div className="modal-panel" style={{ maxWidth: 600, padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--outline)', paddingBottom: 10 }}>
              <div>
                <span className="pill-badge">{selectedMessage.sourceType}</span>
                <h3 id="msg-detail-title" className="t-title-lg" style={{ margin: '6px 0 0' }}>
                  {selectedMessage.subject || `Submission from ${selectedMessage.fullName}`}
                </h3>
              </div>
              <button type="button" className="btn btn--icon" aria-label="Close message details" onClick={() => setSelectedMessage(null)}>
                <Icon name="close" size={18} />
              </button>
            </div>

            <div className="grid-2" style={{ gap: 10 }}>
              <div>
                <span className="field-label">Sender Name</span>
                <p className="t-body-md" style={{ margin: 0 }}>{selectedMessage.fullName}</p>
              </div>
              <div>
                <span className="field-label">Submitted At</span>
                <p className="t-body-md" style={{ margin: 0 }}>
                  {selectedMessage.submittedAt || selectedMessage.createdAt
                    ? new Date(selectedMessage.submittedAt || selectedMessage.createdAt).toLocaleString()
                    : '—'}
                </p>
              </div>
              {selectedMessage.email && (
                <div>
                  <span className="field-label">Email</span>
                  <p className="t-body-md" style={{ margin: 0 }}>{selectedMessage.email}</p>
                </div>
              )}
              {(selectedMessage.phone || selectedMessage.contactInfo) && (
                <div>
                  <span className="field-label">Phone / Contact</span>
                  <p className="t-body-md" style={{ margin: 0 }}>
                    {selectedMessage.phone || selectedMessage.contactInfo}
                  </p>
                </div>
              )}
              {selectedMessage.queryType && (
                <div>
                  <span className="field-label">Query Type</span>
                  <p className="t-body-md" style={{ margin: 0 }}>{selectedMessage.queryType}</p>
                </div>
              )}
            </div>

            {(selectedMessage.dojoName || selectedMessage.dojoLocation || selectedMessage.headCoach || selectedMessage.approxStudents || selectedMessage.socialLink) && (
              <div style={{ padding: 12, borderRadius: 8, background: 'var(--surface-low)', border: '1px solid var(--outline-variant)' }}>
                <span className="field-label">Dojo Details</span>
                <div className="t-body-md" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {selectedMessage.dojoName && <div><strong>Dojo:</strong> {selectedMessage.dojoName}</div>}
                  {selectedMessage.dojoLocation && <div><strong>Location:</strong> {selectedMessage.dojoLocation}</div>}
                  {selectedMessage.headCoach && <div><strong>Head Coach:</strong> {selectedMessage.headCoach}</div>}
                  {selectedMessage.approxStudents && <div><strong>Approx. Students:</strong> {selectedMessage.approxStudents}</div>}
                  {selectedMessage.socialLink && <div><strong>Link:</strong> {selectedMessage.socialLink}</div>}
                </div>
              </div>
            )}

            <div>
              <span className="field-label">Message</span>
              <p className="t-body-md" style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
                {selectedMessage.message || '—'}
              </p>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, paddingTop: 8 }}>
              {canDelete && (
                <button
                  type="button"
                  className="btn btn--surface btn--xs"
                  onClick={() => {
                    setDeleteKind('message');
                    setDeleteTarget(selectedMessage);
                  }}
                >
                  <Icon name="delete" size={14} />
                  <span>Delete Message</span>
                </button>
              )}
              <button type="button" className="btn btn--primary btn--xs" onClick={() => setSelectedMessage(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteKind === 'newsletter' ? 'Remove Subscriber?' : 'Delete Visitor Message?'}
        message={
          deleteKind === 'newsletter'
            ? `Remove "${deleteTarget?.email}" from newsletter subscribers?`
            : `Delete the message from "${deleteTarget?.fullName}"? This cannot be undone.`
        }
        confirmLabel="Delete"
        busy={confirmBusy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

export default MessagesPanel;
