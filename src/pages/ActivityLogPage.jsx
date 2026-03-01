import { useApp } from '../context/AppContext'

const TYPE_CLS = { Alert:'bd-danger', Incident:'bd-warning', Evacuation:'bd-success', Resource:'bd-info', Resident:'bd-purple', User:'bd-neutral', System:'bd-neutral' }

export default function ActivityLogPage() {
  const { actLog } = useApp()

  const handleExport = () => {
    const rows = [
      'Log ID,Action,Type,User,Urgent,Timestamp',
      ...actLog.map(l => `"${l.id}","${l.action}","${l.type}","${l.userName}","${l.urgent?'Yes':'No'}","${l.createdAt}"`)
    ].join('\n')
    const url = URL.createObjectURL(new Blob([rows], { type:'text/csv' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `IDRMS_ActivityLog_${new Date().toISOString().slice(0,10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div>
      <div className="page-hdr">
        <div>
          <div className="page-title">Activity Log</div>
          <div className="page-sub">Complete audit trail — all actions recorded in real-time</div>
        </div>
        <button className="btn btn-secondary" onClick={handleExport} type="button">
          <i className="fa-solid fa-download"></i> Export CSV
        </button>
      </div>

      <div className="card" style={{ padding:0 }}>
        <div className="tbl-wrap">
          <table>
            <thead>
              <tr><th>Log ID</th><th>Action</th><th>Type</th><th>User</th><th>Priority</th><th>Timestamp</th></tr>
            </thead>
            <tbody>
              {actLog.map((log, i) => (
                <tr key={log.id || i}>
                  <td><span style={{ fontFamily:'monospace', fontSize:11 }}>{String(log.id||'—').slice(0,8)}</span></td>
                  <td style={{ maxWidth:320 }}>{log.action}</td>
                  <td><span className={'badge ' + (TYPE_CLS[log.type]||'bd-neutral')}>{log.type}</span></td>
                  <td>
                    <div style={{ display:'flex', alignItems:'center', gap:7 }}>
                      <div style={{ width:24, height:24, background:'var(--bg-el)', borderRadius:6, display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:700, color:'var(--blue)', flexShrink:0 }}>
                        {(log.userName||'S')[0].toUpperCase()}
                      </div>
                      {log.userName}
                    </div>
                  </td>
                  <td>
                    {log.urgent
                      ? <span className="badge bd-danger"><i className="fa-solid fa-circle-exclamation"></i> Urgent</span>
                      : <span style={{ fontSize:11, color:'var(--t3)' }}>Normal</span>}
                  </td>
                  <td style={{ fontSize:12, color:'var(--t3)', whiteSpace:'nowrap' }}>
                    {log.createdAt ? new Date(log.createdAt).toLocaleString('en-PH',{month:'short',day:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit'}) : '—'}
                  </td>
                </tr>
              ))}
              {actLog.length === 0 && (
                <tr><td colSpan={6}><div className="empty"><i className="fa-solid fa-clock"></i><p>No activity yet. Actions will appear here in real-time.</p></div></td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}