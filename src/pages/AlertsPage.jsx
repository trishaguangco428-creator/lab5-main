import { useState } from 'react'
import { ConfirmModal } from '../components/Shared'
import { useApp } from '../context/AppContext'

const ALL_ZONES = ['All Zones','Zone 1','Zone 2','Zone 3','Zone 4','Zone 5','Zone 6']
const LVL_COLOR = { Danger:'var(--red)', Warning:'var(--orange)', Advisory:'var(--blue)', Resolved:'var(--green)' }
const LVL_BG    = { Danger:'rgba(232,72,85,.07)', Warning:'rgba(244,163,90,.07)', Advisory:'rgba(91,192,235,.07)', Resolved:'rgba(0,214,143,.07)' }
const LVL_CLS   = { Danger:'bd-danger', Warning:'bd-warning', Advisory:'bd-info', Resolved:'bd-success' }

const QUICK = [
  { label:'Flood Warning',    zone:'Zone 3',    level:'Danger',   msg:'FLOOD WARNING: Water level critically high in Zone 3. Immediate evacuation required.' },
  { label:'Evacuation Order', zone:'All Zones', level:'Danger',   msg:'MANDATORY EVACUATION: All residents in high-risk zones must proceed to nearest evacuation center immediately.' },
  { label:'Storm Advisory',   zone:'All Zones', level:'Advisory', msg:'STORM ADVISORY: Prepare emergency kits. Strong winds and heavy rain expected within 12 hours.' },
  { label:'All Clear',        zone:'All Zones', level:'Resolved', msg:'ALL CLEAR: The threat has passed. Residents may return home. Exercise caution with debris and damaged structures.' },
]

export default function AlertsPage() {
  const { alerts, addAlert, deleteAlert } = useApp()
  const [showModal, setShowModal] = useState(false)
  const [form,      setForm]      = useState({ level:'Advisory', zone:'All Zones', message:'' })
  const [sending,   setSending]   = useState(false)
  const [sent,      setSent]      = useState(false)
  const [deleteId,  setDeleteId]  = useState(null)
  const [sendErr,   setSendErr]   = useState('')

  const openModal = () => { setForm({ level:'Advisory', zone:'All Zones', message:'' }); setSent(false); setSendErr(''); setShowModal(true) }
  const openQuick = q => { setForm({ level:q.level, zone:q.zone, message:q.msg }); setSent(false); setSendErr(''); setShowModal(true) }

  const handleSend = async () => {
    if (!form.message.trim()) { setSendErr('Message is required.'); return }
    setSendErr('')
    setSending(true)
    try {
      await addAlert({ ...form, title: form.level + ' Alert — ' + form.zone })
      setSent(true)
      setTimeout(() => { setShowModal(false); setSent(false) }, 1800)
    } catch(e) { setSendErr(e.message) }
    setSending(false)
  }

  return (
    <div>
      <div className="page-hdr">
        <div>
          <div className="page-title">Alert System</div>
          <div className="page-sub">Broadcast emergency alerts across barangay zones — saved in real-time</div>
        </div>
        <button className="btn btn-primary" onClick={openModal} type="button">
          <i className="fa-solid fa-bullhorn"></i> Send Alert
        </button>
      </div>

      {/* Stats */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12, marginBottom:20 }}>
        {[
          ['Total Sent',  alerts.length,                                 'var(--blue)'],
          ['Danger',      alerts.filter(a=>a.level==='Danger').length,   'var(--red)'],
          ['Warning',     alerts.filter(a=>a.level==='Warning').length,  'var(--orange)'],
          ['Advisory',    alerts.filter(a=>a.level==='Advisory').length, 'var(--blue)'],
        ].map(([l,v,c]) => (
          <div key={l} className="card" style={{ textAlign:'center', padding:14 }}>
            <div style={{ fontSize:26, fontWeight:800, color:c, fontFamily:'var(--disp)' }}>{v}</div>
            <div style={{ fontSize:11, color:'var(--t2)', marginTop:2, textTransform:'uppercase', letterSpacing:.5 }}>{l}</div>
          </div>
        ))}
      </div>

      {/* Quick broadcast */}
      <div className="card" style={{ marginBottom:20 }}>
        <div className="sec-title"><i className="fa-solid fa-bolt"></i> Quick Emergency Broadcast</div>
        <div style={{ display:'flex', gap:9, flexWrap:'wrap' }}>
          {QUICK.map(q => (
            <button key={q.label} className="btn btn-secondary" onClick={() => openQuick(q)} type="button">
              <i className={'fa-solid ' + (q.level==='Resolved'?'fa-circle-check':'fa-triangle-exclamation')}></i>
              {q.label}
            </button>
          ))}
        </div>
      </div>

      {/* History */}
      <div className="sec-title"><i className="fa-solid fa-clock-rotate-left"></i> Alert History ({alerts.length})</div>
      {alerts.length === 0 ? (
        <div className="empty"><i className="fa-solid fa-bell-slash"></i><p>No alerts sent yet.</p></div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:9 }}>
          {alerts.map(a => (
            <div key={a.id} style={{ background:LVL_BG[a.level]||'var(--bg-card)', border:'1px solid var(--border)', borderRadius:10, padding:14, position:'relative' }}>
              <div style={{ display:'flex', alignItems:'flex-start', gap:11, paddingRight:40 }}>
                <i className="fa-solid fa-bell" style={{ color:LVL_COLOR[a.level]||'var(--blue)', marginTop:2 }}></i>
                <div style={{ flex:1 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:8, flexWrap:'wrap', marginBottom:4 }}>
                    <span className={'badge ' + LVL_CLS[a.level]}>{a.level}</span>
                    <strong style={{ fontSize:13 }}>{a.title || a.level + ' Alert'}</strong>
                    <span style={{ fontSize:11, color:'var(--t3)' }}>{a.zone}</span>
                  </div>
                  <div style={{ fontSize:13, color:'var(--t2)', lineHeight:1.5 }}>{a.message}</div>
                  <div style={{ fontSize:11, color:'var(--t3)', marginTop:6, display:'flex', gap:10, flexWrap:'wrap' }}>
                    <span><i className="fa-solid fa-user"></i> {a.sentBy}</span>
                    <span><i className="fa-solid fa-users"></i> {a.recipientsCount} recipients</span>
                    <span><i className="fa-solid fa-clock"></i> {a.sentAt ? new Date(a.sentAt).toLocaleString('en-PH',{month:'short',day:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit'}) : '—'}</span>
                  </div>
                </div>
              </div>
              <button type="button" onClick={() => setDeleteId(a.id)}
                style={{ position:'absolute', top:12, right:12, background:'rgba(232,72,85,.1)', color:'var(--red)', border:'1px solid rgba(232,72,85,.22)', borderRadius:6, padding:'4px 9px', fontSize:12, cursor:'pointer' }}>
                <i className="fa-solid fa-trash"></i>
              </button>
            </div>
          ))}
        </div>
      )}

      {deleteId && (
        <ConfirmModal title="Delete Alert" message="Remove this alert from history?"
          onConfirm={async () => { await deleteAlert(deleteId); setDeleteId(null) }}
          onCancel={() => setDeleteId(null)} />
      )}

      {showModal && (
        <div className="modal-ov" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-hdr">
              <h3><i className="fa-solid fa-bullhorn" style={{ color:'var(--red)', marginRight:8 }}></i>Send Emergency Alert</h3>
              <button className="modal-x" onClick={() => setShowModal(false)} type="button"><i className="fa-solid fa-xmark"></i></button>
            </div>
            {sent ? (
              <div style={{ textAlign:'center', padding:'32px 0' }}>
                <i className="fa-solid fa-circle-check" style={{ fontSize:52, color:'var(--green)', display:'block', marginBottom:14 }}></i>
                <h3 style={{ marginBottom:6 }}>Alert Sent!</h3>
                <p style={{ color:'var(--t2)', fontSize:13 }}>Broadcast to <strong>{form.zone}</strong></p>
              </div>
            ) : (
              <div>
                <div className="form-2">
                  <div className="form-grp">
                    <label>Alert Level</label>
                    <select className="form-ctrl" value={form.level} onChange={e => setForm({...form, level:e.target.value})}>
                      <option>Advisory</option><option>Warning</option><option>Danger</option><option>Resolved</option>
                    </select>
                  </div>
                  <div className="form-grp">
                    <label>Target Zone</label>
                    <select className="form-ctrl" value={form.zone} onChange={e => setForm({...form, zone:e.target.value})}>
                      {ALL_ZONES.map(z => <option key={z}>{z}</option>)}
                    </select>
                  </div>
                  <div className="form-grp full">
                    <label>Alert Message *</label>
                    <textarea className="form-ctrl" rows={4} placeholder="e.g. FLOOD WARNING: Water level critically high..." value={form.message} onChange={e => setForm({...form, message:e.target.value})}></textarea>
                  </div>
                </div>
                {sendErr && <div style={{ color:'var(--red)', fontSize:12.5, margin:'6px 0', background:'rgba(232,72,85,.08)', padding:'7px 11px', borderRadius:6 }}>{sendErr}</div>}
                <div style={{ marginTop:14, display:'flex', gap:8, justifyContent:'flex-end' }}>
                  <button className="btn btn-secondary" onClick={() => setShowModal(false)} type="button">Cancel</button>
                  <button className="btn btn-primary" onClick={handleSend} disabled={sending} type="button">
                    {sending ? <><i className="fa-solid fa-spinner fa-spin"></i> Sending...</> : <><i className="fa-solid fa-paper-plane"></i> Send Alert</>}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
