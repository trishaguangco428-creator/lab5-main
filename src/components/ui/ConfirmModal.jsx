// ─── ConfirmModal ─────────────────────────────────────────────────────────────
// Generic confirmation dialog for destructive actions.

export default function ConfirmModal({ isOpen, title, message, onConfirm, onCancel, loading }) {
  if (!isOpen) return null
  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal" style={{ maxWidth: 420 }} onClick={e => e.stopPropagation()}>
        <div className="modal-hdr">
          <h3 style={{ color: 'var(--red)' }}>
            <i className="fa-solid fa-triangle-exclamation"></i> {title}
          </h3>
          <button className="modal-close" onClick={onCancel}><i className="fa-solid fa-xmark"></i></button>
        </div>
        <p style={{ fontSize: 13.5, color: 'var(--t2)', lineHeight: 1.7 }}>{message}</p>
        <div className="modal-foot">
          <button className="btn btn-secondary" onClick={onCancel} disabled={loading}>Cancel</button>
          <button className="btn btn-danger" onClick={onConfirm} disabled={loading}>
            {loading ? <><i className="fa-solid fa-spinner fa-spin"></i> Deleting...</> : <><i className="fa-solid fa-trash"></i> Delete</>}
          </button>
        </div>
      </div>
    </div>
  )
}
