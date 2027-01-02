import Icon from '../../components/Icon.jsx';

export function MessageDetailModal({ selectedMessage, canDelete, onClose, onDelete }) {
  if (!selectedMessage) return null;

  const hasDojoDetails =
    selectedMessage.dojoName ||
    selectedMessage.dojoLocation ||
    selectedMessage.headCoach ||
    selectedMessage.approxStudents ||
    selectedMessage.socialLink;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="msg-detail-title"
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-panel"
        style={{
          maxWidth: 600,
          padding: 24,
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '1px solid var(--outline)',
            paddingBottom: 10,
          }}
        >
          <div>
            <span className="pill-badge">{selectedMessage.sourceType}</span>
            <h3 id="msg-detail-title" className="t-title-lg" style={{ margin: '6px 0 0' }}>
              {selectedMessage.subject || `Submission from ${selectedMessage.fullName}`}
            </h3>
          </div>
          <button
            type="button"
            className="btn btn--icon"
            aria-label="Close message details"
            onClick={onClose}
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        <div className="grid-2" style={{ gap: 10 }}>
          <div>
            <span className="field-label">Sender Name</span>
            <p className="t-body-md" style={{ margin: 0 }}>
              {selectedMessage.fullName}
            </p>
          </div>
          <div>
            <span className="field-label">Submitted At</span>
            <p className="t-body-md" style={{ margin: 0 }}>
              {selectedMessage.submittedAt || selectedMessage.createdAt
                ? new Date(
                    selectedMessage.submittedAt || selectedMessage.createdAt,
                  ).toLocaleString()
                : '—'}
            </p>
          </div>
          {selectedMessage.email && (
            <div>
              <span className="field-label">Email</span>
              <p className="t-body-md" style={{ margin: 0 }}>
                {selectedMessage.email}
              </p>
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
              <p className="t-body-md" style={{ margin: 0 }}>
                {selectedMessage.queryType}
              </p>
            </div>
          )}
        </div>

        {hasDojoDetails && (
          <div
            style={{
              padding: 12,
              borderRadius: 8,
              background: 'var(--surface-low)',
              border: '1px solid var(--outline-variant)',
            }}
          >
            <span className="field-label">Dojo Details</span>
            <div className="t-body-md" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {selectedMessage.dojoName && (
                <div>
                  <strong>Dojo:</strong> {selectedMessage.dojoName}
                </div>
              )}
              {selectedMessage.dojoLocation && (
                <div>
                  <strong>Location:</strong> {selectedMessage.dojoLocation}
                </div>
              )}
              {selectedMessage.headCoach && (
                <div>
                  <strong>Head Coach:</strong> {selectedMessage.headCoach}
                </div>
              )}
              {selectedMessage.approxStudents && (
                <div>
                  <strong>Approx. Students:</strong> {selectedMessage.approxStudents}
                </div>
              )}
              {selectedMessage.socialLink && (
                <div>
                  <strong>Link:</strong> {selectedMessage.socialLink}
                </div>
              )}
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
              onClick={() => onDelete(selectedMessage)}
            >
              <Icon name="delete" size={14} />
              <span>Delete Message</span>
            </button>
          )}
          <button type="button" className="btn btn--primary btn--xs" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
