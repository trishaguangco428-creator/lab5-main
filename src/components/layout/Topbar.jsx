import { useState } from 'react'
import { useApp } from '../../context/AppContext'
import { useWeatherData } from '../../context/WeatherContext'
import { useClock } from '../../hooks/useClock'

const PAGE_NAMES = {
  dashboard: 'Dashboard', map: 'GIS Hazard Map', incidents: 'Incidents',
  alerts: 'Alerts', evacuation: 'Evacuation Centers', residents: 'Residents',
  resources: 'Resources', reports: 'Reports', intelligence: 'Risk Intelligence',
  users: 'User Management', activity: 'Activity Log',
}
const LVL_COLOR = { Danger: '#e84855', Warning: '#f4a35a', Advisory: '#5bc0eb', Resolved: '#00d68f' }

export default function Topbar({ activePage, currentUser, onLogout }) {
  const { alerts } = useApp()
  const weather = useWeatherData()
  const { date, time } = useClock()
  const [showNotifs,   setShowNotifs]   = useState(false)
  const [showProfile,  setShowProfile]  = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [theme, setTheme] = useState(() => localStorage.getItem('idrms-theme') || 'dark')

  const applyTheme = t => {
    setTheme(t)
    localStorage.setItem('idrms-theme', t)
    document.documentElement.setAttribute('data-theme', t)
  }

  const riskCls = `risk-${(weather.riskLevel || 'low').toLowerCase()}`

  return (
    <div className="topbar">
      <div className="t-left">
        <i className="fa-solid fa-chevron-right" style={{ fontSize: 9, opacity: .3 }}></i>
        <span className="t-page-name">{PAGE_NAMES[activePage] || 'Dashboard'}</span>

        {weather.isSunny && (
          <div className="sunny-chip">
            <i className="fa-solid fa-sun" style={{ color: '#ffb300' }}></i>
            Sunny Day
          </div>
        )}

        <div className="t-weather">
          <i className={'fa-solid ' + (weather.icon || 'fa-cloud')} style={{ color: 'var(--blue)' }}></i>
          <span>{weather.condition}</span>
          <strong>{weather.temp}°C</strong>
          <i className="fa-solid fa-wind" style={{ color: 'var(--t3)' }}></i>
          <span>{weather.windKph} km/h</span>
          <span style={{ color: 'var(--t3)', fontSize: 10 }}>{weather.humidity}%</span>
          <div className={'risk-chip ' + riskCls}>{weather.riskLevel}</div>
        </div>
      </div>

      <div className="t-right">
        <div className="t-clock">
          <div className="t-date">{date}</div>
          <div className="t-time">{time}</div>
        </div>

        {/* Theme */}
        <button className="icon-btn" onClick={() => applyTheme(theme === 'dark' ? 'light' : 'dark')} title="Toggle theme" type="button">
          <i className={'fa-solid ' + (theme === 'dark' ? 'fa-sun' : 'fa-moon')}></i>
        </button>

        {/* Notifications */}
        <div style={{ position: 'relative' }}>
          <button className="icon-btn" onClick={() => { setShowNotifs(p => !p); setShowProfile(false) }} type="button">
            <i className="fa-solid fa-bell"></i>
            {alerts.length > 0 && <span className="notif-badge">{Math.min(alerts.length, 9)}</span>}
          </button>
          {showNotifs && (
            <>
              <div style={{ position: 'fixed', inset: 0, zIndex: 999 }} onClick={() => setShowNotifs(false)} />
              <div style={{ position: 'absolute', right: 0, top: 42, width: 300, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, zIndex: 1000, boxShadow: 'var(--shadow)', overflow: 'hidden' }}>
                <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <strong style={{ fontSize: 13 }}>Active Alerts</strong>
                  <span className="badge bd-danger">{alerts.length}</span>
                </div>
                {alerts.slice(0, 6).map(a => (
                  <div key={a.id} style={{ display: 'flex', gap: 9, padding: '10px 14px', borderBottom: '1px solid var(--border)', alignItems: 'flex-start' }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: LVL_COLOR[a.level] || '#888', flexShrink: 0, marginTop: 5 }} />
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: LVL_COLOR[a.level] || '#888', textTransform: 'uppercase' }}>{a.level}</div>
                      <div style={{ fontSize: 12.5, color: 'var(--t1)', lineHeight: 1.5 }}>{(a.message || a.title || '').slice(0, 70)}</div>
                      <div style={{ fontSize: 10.5, color: 'var(--t3)', marginTop: 2 }}>{a.zone}</div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Profile */}
        <div style={{ position: 'relative' }}>
          <button className="profile-btn" onClick={() => { setShowProfile(p => !p); setShowNotifs(false) }} type="button">
            <div className="p-avatar">{(currentUser?.name || 'A')[0].toUpperCase()}</div>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--t1)' }}>{currentUser?.name}</div>
              <div style={{ fontSize: 10.5, color: 'var(--blue)' }}>{currentUser?.role}</div>
            </div>
            <i className="fa-solid fa-chevron-down" style={{ fontSize: 9, opacity: .5, marginLeft: 4 }}></i>
          </button>
          {showProfile && (
            <>
              <div style={{ position: 'fixed', inset: 0, zIndex: 999 }} onClick={() => setShowProfile(false)} />
              <div style={{ position: 'absolute', right: 0, top: 42, width: 210, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, zIndex: 1000, boxShadow: 'var(--shadow)', overflow: 'hidden' }}>
                <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border)' }}>
                  <strong style={{ display: 'block', fontSize: 13 }}>{currentUser?.name}</strong>
                  <span style={{ fontSize: 11, color: 'var(--t3)' }}>{currentUser?.email}</span>
                </div>
                <div style={{ padding: '5px 6px' }}>
                  <button style={{ width:'100%', display:'flex', alignItems:'center', gap:8, padding:'8px 10px', borderRadius:8, background:'none', border:'none', color:'var(--t2)', fontSize:13, cursor:'pointer', fontFamily:'inherit' }}
                    onMouseEnter={e => e.currentTarget.style.background='var(--bg-el)'}
                    onMouseLeave={e => e.currentTarget.style.background='none'}
                    onClick={() => { setShowProfile(false); setShowSettings(true) }}>
                    <i className="fa-solid fa-gear"></i> Settings
                  </button>
                  <div style={{ height: 1, background: 'var(--border)', margin: '4px 6px' }} />
                  <button style={{ width:'100%', display:'flex', alignItems:'center', gap:8, padding:'8px 10px', borderRadius:8, background:'none', border:'none', color:'var(--red)', fontSize:13, cursor:'pointer', fontFamily:'inherit' }}
                    onMouseEnter={e => e.currentTarget.style.background='rgba(232,72,85,.08)'}
                    onMouseLeave={e => e.currentTarget.style.background='none'}
                    onClick={onLogout}>
                    <i className="fa-solid fa-right-from-bracket"></i> Sign Out
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Settings modal */}
      {showSettings && (
        <div className="modal-overlay" onClick={() => setShowSettings(false)}>
          <div className="modal" style={{ maxWidth: 420 }} onClick={e => e.stopPropagation()}>
            <div className="modal-hdr">
              <h3><i className="fa-solid fa-gear" style={{ color: 'var(--blue)', marginRight: 8 }}></i>Settings</h3>
              <button className="modal-close" onClick={() => setShowSettings(false)} type="button"><i className="fa-solid fa-xmark"></i></button>
            </div>
            <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.5px', color: 'var(--t3)', marginBottom: 10 }}>Appearance</div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border)', marginBottom: 18 }}>
              <div>
                <strong style={{ fontSize: 13 }}>Dark Mode</strong>
                <div style={{ fontSize: 11, color: 'var(--t3)', marginTop: 2 }}>Toggle dark / light interface</div>
              </div>
              <button className={'btn btn-sm ' + (theme === 'dark' ? 'btn-primary' : 'btn-secondary')} onClick={() => applyTheme(theme === 'dark' ? 'light' : 'dark')} type="button">
                <i className={'fa-solid ' + (theme === 'dark' ? 'fa-moon' : 'fa-sun')}></i>
                {theme === 'dark' ? 'Dark' : 'Light'}
              </button>
            </div>
            <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.5px', color: 'var(--t3)', marginBottom: 10 }}>System Info</div>
            {[
              ['Version',   'IDRMS v3.0.0'],
              ['Database',  'Supabase (Live)'],
              ['Weather',   weather.source === 'live' ? 'OpenWeatherMap (Live)' : 'Fallback data'],
              ['Location',  'Brgy. Kauswagan, CDO'],
            ].map(([k, v]) => (
              <div key={k} style={{ display:'flex', justifyContent:'space-between', padding:'7px 0', borderBottom:'1px solid var(--border)', fontSize:13 }}>
                <span style={{ color: 'var(--t2)' }}>{k}</span>
                <span style={{ color: 'var(--green)', fontWeight: 600 }}>{v}</span>
              </div>
            ))}
            <div className="modal-foot"><button className="btn btn-primary" onClick={() => setShowSettings(false)} type="button">Close</button></div>
          </div>
        </div>
      )}
    </div>
  )
}
