// ─── Login.jsx ────────────────────────────────────────────────────────────────
import { useState } from 'react'

const FEATURES = [
  { icon: 'fa-map-location-dot', label: 'GIS Hazard Mapping — OpenStreetMap + Leaflet' },
  { icon: 'fa-bell',             label: 'Real-Time Alert Broadcast System' },
  { icon: 'fa-house-chimney',    label: 'Evacuation Center Management' },
  { icon: 'fa-shield-halved',    label: 'Risk Intelligence Engine' },
  { icon: 'fa-users',            label: 'Resident & Vulnerability Database' },
  { icon: 'fa-file-pdf',         label: 'Branded PDF Report Export' },
]

export default function Login({ onLogin }) {
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [error,    setError]    = useState('')
  const [loading,  setLoading]  = useState(false)

  const usingSupabase = Boolean(import.meta.env.VITE_SUPABASE_URL)

  const submit = async (e) => {
    e.preventDefault()
    if (!email.trim() || !password) { setError('Enter email and password.'); return }
    setError('')
    setLoading(true)
    try {
      const res = await onLogin(email.trim(), password)
      if (!res.success) setError(res.error || 'Login failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-pg">

      {/* ── Left Panel ── */}
      <div className="login-left">
        <div className="login-left-inner">
          <div className="login-logo">
            <i className="fa-solid fa-shield-heart"></i>
          </div>
          <div className="login-title">IDRMS</div>
          <div className="login-sub">Intelligent Disaster Risk Management System</div>
          <div className="login-brgy">
            <i className="fa-solid fa-location-dot"></i> Barangay Kauswagan, Cagayan de Oro City
          </div>

          <div className="login-features">
            {FEATURES.map(f => (
              <div key={f.label} className="login-feature-item">
                <div className="login-feature-ico">
                  <i className={`fa-solid ${f.icon}`}></i>
                </div>
                <span>{f.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right Panel ── */}
      <div className="login-right">
        <div className="login-card">
          <div className="login-card-title">Admin Login</div>
          <div className="login-card-sub">Sign in with your IDRMS credentials</div>

          <form className="login-form" onSubmit={submit}>
            <div className="login-field">
              <label className="login-lbl">Email Address</label>
              <div className="login-inp-wrap">
                <i className="fa-solid fa-envelope login-inp-ico"></i>
                <input className="login-inp" type="text" value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="admin@kauswagan.gov.ph" autoComplete="email" required />
              </div>
            </div>

            <div className="login-field">
              <label className="login-lbl">Password</label>
              <div className="login-inp-wrap">
                <i className="fa-solid fa-lock login-inp-ico"></i>
                <input className="login-inp login-inp-pass" type={showPass ? 'text' : 'password'} value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••" autoComplete="current-password" required />
                <button type="button" className="login-eye" onClick={() => setShowPass(p => !p)}>
                  <i className={`fa-solid ${showPass ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                </button>
              </div>
            </div>

            {error && <div className="login-err">⚠ {error}</div>}

            <button className="btn btn-primary login-btn" type="submit" disabled={loading}>
              {loading
                ? <><i className="fa-solid fa-spinner fa-spin"></i> Signing in...</>
                : <><i className="fa-solid fa-right-to-bracket"></i> Sign In</>}
            </button>
          </form>

          <div className="login-hint">
            <i className="fa-solid fa-circle-info" style={{ color:'var(--blue)', marginRight:5 }}></i>
            <strong>Default credentials:</strong><br />
            <span style={{ color:'var(--blue)' }}>admin@kauswagan.gov.ph</span><br />
            <span style={{ color:'var(--blue)' }}>admin123</span>
          </div>

          <div style={{ marginTop:14, textAlign:'center', fontSize:10.5, color:'var(--t3)' }}>
            IDRMS v3.0 · {usingSupabase ? 'Supabase Connected' : 'Local Mode (No Database Required)'}
          </div>
        </div>
      </div>

    </div>
  )
}