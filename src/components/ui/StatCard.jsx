// ─── StatCard ─────────────────────────────────────────────────────────────────
// KPI / metric card used on Dashboard and summary sections.

export default function StatCard({ icon, value, label, color, sub }) {
  return (
    <div className="stat-card">
      <div className="stat-ico" style={{ background: color + '1a' }}>
        <i className={`fa-solid ${icon}`} style={{ color, fontSize: 18 }}></i>
      </div>
      <div>
        <div className="stat-val" style={{ color }}>{value}</div>
        <div className="stat-lbl">{label}</div>
        {sub && <div style={{ fontSize: 10, color: 'var(--t3)', marginTop: 2 }}>{sub}</div>}
      </div>
    </div>
  )
}
