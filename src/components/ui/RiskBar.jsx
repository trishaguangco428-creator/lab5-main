// ─── RiskBar ──────────────────────────────────────────────────────────────────
// Horizontal progress bar used in Risk Intelligence, Evacuation, and Map pages.

export default function RiskBar({ value, max = 100, color, label, showValue = true }) {
  const pct = Math.min(Math.round((value / Math.max(max, 1)) * 100), 100)
  return (
    <div className="risk-bar-wrap">
      {label && <span style={{ fontSize: 12, color: 'var(--t2)', width: 60, flexShrink: 0 }}>{label}</span>}
      <div className="risk-bar-track">
        <div className="risk-bar-fill" style={{ width: `${pct}%`, background: color || 'var(--blue)' }} />
      </div>
      {showValue && <span style={{ fontSize: 12, fontWeight: 700, color, flexShrink: 0, width: 32, textAlign: 'right' }}>{value}</span>}
    </div>
  )
}
