import { useEffect, useRef, useState } from 'react'
import { useApp } from '../context/AppContext'
import { ZONE_FLOOD_RISK, ZONE_SUBDIVISIONS } from '../data/constants'

const MAP_CENTER = [8.4910, 124.6468]
const INC_COLOR = { Flood:'#5bc0eb', Fire:'#e84855', Earthquake:'#9b72cf', Landslide:'#f4a35a', Storm:'#f7c541' }
const LAYERS = [
  { key:'all',        label:'All Layers',   icon:'fa-layer-group' },
  { key:'evacuation', label:'Evac Centers', icon:'fa-house-flag' },
  { key:'incidents',  label:'Incidents',    icon:'fa-circle-radiation' },
  { key:'residents',  label:'Residents',    icon:'fa-users' },
]

function makePin(L, color, emoji, size = 28) {
  return L.divIcon({
    className: '',
    html: `<div style="width:${size}px;height:${size}px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:${color};border:2px solid rgba(255,255,255,.85);box-shadow:0 3px 10px rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center"><span style="transform:rotate(45deg);font-size:${Math.round(size*.38)}px;line-height:1">${emoji}</span></div>`,
    iconSize:[size,size], iconAnchor:[size/2,size], popupAnchor:[0,-size-4],
  })
}

function makeLbl(L, text, cls) {
  return L.divIcon({ className: cls, html: text, iconSize: null, iconAnchor: null })
}

export default function MapPage() {
  const { evacCenters, incidents, residents } = useApp()
  const mapRef   = useRef(null)
  const mapInst  = useRef(null)
  const dataLG   = useRef({})
  const labelLG  = useRef(null)
  const [filter,        setFilter]        = useState('all')
  const [showPuroks,    setShowPuroks]    = useState(true)
  const [showRings,     setShowRings]     = useState(true)

  const rebuildData = () => {
    if (!mapInst.current || !window.L) return
    const L = window.L; const map = mapInst.current
    Object.values(dataLG.current).forEach(lg => lg && map.removeLayer(lg))
    dataLG.current = {}

    const showEvac = filter === 'all' || filter === 'evacuation'
    const showInc  = filter === 'all' || filter === 'incidents'
    const showRes  = filter === 'all' || filter === 'residents'

    if (showEvac) {
      const lg = L.layerGroup().addTo(map)
      evacCenters.forEach(c => {
        if (!c.lat || !c.lng) return
        const color = c.status==='Open' ? '#00d68f' : c.status==='Full' ? '#f4a35a' : '#e84855'
        L.marker([c.lat,c.lng],{icon:makePin(L,color,'🏠',32)}).addTo(lg)
          .bindPopup(`<b>${c.name}</b><br><span style="color:#5bc0eb">${c.zone}</span> · <b>${c.status}</b><br>👥 ${c.occupancy}/${c.capacity} | Facilities: ${(c.facilitiesAvailable||[]).join(', ')||'—'}`)
      })
      dataLG.current.evacuation = lg
    }

    if (showInc) {
      const lg = L.layerGroup().addTo(map)
      incidents.forEach(inc => {
        if (!inc.lat || !inc.lng) return
        const color = INC_COLOR[inc.type] || '#5bc0eb'
        L.marker([inc.lat,inc.lng],{icon:makePin(L,color,'⚠',26)}).addTo(lg)
          .bindPopup(`<b>${inc.type} Incident</b><br>${inc.zone} — ${inc.location||'—'}<br>Severity: <b>${inc.severity}</b> · Status: <b>${inc.status}</b><br>Reporter: ${inc.reporter||'—'}`)
      })
      dataLG.current.incidents = lg
    }

    if (showRes) {
      const lg = L.layerGroup().addTo(map)
      residents.slice(0,200).forEach(r => {
        if (!r.lat || !r.lng) return
        const color = {Safe:'#00d68f',Evacuated:'#5bc0eb',Unaccounted:'#e84855'}[r.evacuationStatus]||'#5bc0eb'
        L.marker([r.lat,r.lng],{icon:makePin(L,color,'👤',22)}).addTo(lg)
          .bindPopup(`<b>${r.name}</b><br>${r.zone} — ${r.address||'—'}<br>Status: <b>${r.evacuationStatus}</b> · ${r.householdMembers||1} members${(r.vulnerabilityTags||[]).length?'<br>⚠ '+r.vulnerabilityTags.join(', '):''}`)
      })
      dataLG.current.residents = lg
    }
  }

  const rebuildLabels = () => {
    if (!mapInst.current || !window.L) return
    const L = window.L; const map = mapInst.current
    if (labelLG.current) map.removeLayer(labelLG.current)
    const lg = L.layerGroup().addTo(map)

    if (showPuroks) {
      // Purok / subdivision labels
      Object.entries(ZONE_SUBDIVISIONS).forEach(([zoneName, subs]) => {
        // Risk ring
        if (showRings) {
          const riskLevel = ZONE_FLOOD_RISK[zoneName]
          const color = {high:'#e84855',medium:'#f4a35a',low:'#00d68f'}[riskLevel]||'#5bc0eb'
          const center = subs[0]
          L.circle([center.lat, center.lng], { radius:75, color, fillColor:color, fillOpacity:.05, weight:1.5, dashArray:'4 4' }).addTo(lg)
        }
        // Purok labels
        subs.forEach(sub => {
          L.marker([sub.lat, sub.lng], { icon: makeLbl(L, sub.name, 'sub-label'), interactive:false }).addTo(lg)
        })
      })
      // Zone name labels
      ;[
        {name:'ZONE 1', lat:8.4953, lng:124.6413},
        {name:'ZONE 2', lat:8.4936, lng:124.6459},
        {name:'ZONE 3', lat:8.4912, lng:124.6512},
        {name:'ZONE 4', lat:8.4896, lng:124.6476},
        {name:'ZONE 5', lat:8.4874, lng:124.6448},
        {name:'ZONE 6', lat:8.4860, lng:124.6503},
      ].forEach(z => {
        L.marker([z.lat, z.lng], { icon: makeLbl(L, z.name, 'zone-label'), interactive:false }).addTo(lg)
      })
    }
    labelLG.current = lg
  }

  useEffect(() => {
    if (mapInst.current) return
    const init = () => {
      if (!window.L || !mapRef.current || mapInst.current) return
      const L = window.L
      const map = L.map(mapRef.current, { center:MAP_CENTER, zoom:16, minZoom:13, maxZoom:19 })
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution:'© OpenStreetMap contributors', maxZoom:19 }).addTo(map)
      // Barangay Hall marker
      L.marker(MAP_CENTER, { icon: L.divIcon({ className:'', html:`<div style="background:linear-gradient(135deg,#9b72cf,#7050a8);color:#fff;border-radius:8px;padding:4px 11px;font-size:10px;font-weight:800;border:1.5px solid rgba(255,255,255,.7);box-shadow:0 3px 10px rgba(0,0,0,.5);white-space:nowrap">🏛 BRGY HALL</div>`, iconAnchor:[46,14] }) })
        .addTo(map).bindPopup('<b>Barangay Kauswagan Hall</b><br>Command Center<br>Lat: 8.4910°N · Lng: 124.6468°E')
      mapInst.current = map
      rebuildData(); rebuildLabels()
    }
    if (window.L) { init() }
    else { const t=setInterval(()=>{ if(window.L){clearInterval(t);init()} },200); return ()=>clearInterval(t) }
    return () => { if (mapInst.current) { mapInst.current.remove(); mapInst.current = null } }
  }, []) // eslint-disable-line

  useEffect(() => { rebuildData() }, [evacCenters, incidents, residents, filter]) // eslint-disable-line
  useEffect(() => { rebuildLabels() }, [showPuroks, showRings]) // eslint-disable-line

  const activeInc   = incidents.filter(i=>['Active','Pending'].includes(i.status)).length
  const evacuated   = residents.filter(r=>r.evacuationStatus==='Evacuated').length
  const unaccounted = residents.filter(r=>r.evacuationStatus==='Unaccounted').length

  return (
    <div>
      <div className="page-hdr">
        <div>
          <div className="page-title">GIS Hazard Map</div>
          <div className="page-sub">Live situational map — Barangay Kauswagan, CDO · Click any pin for details</div>
        </div>
      </div>

      <div className="map-layout">
        <div className="map-side">
          {/* Layer selector */}
          <div className="card card-sm">
            <div className="sec-title"><i className="fa-solid fa-layer-group"></i> Layers</div>
            <div style={{display:'flex',flexDirection:'column',gap:4}}>
              {LAYERS.map(l=>(
                <button key={l.key} type="button"
                  className={'btn btn-sm '+(filter===l.key?'btn-primary':'btn-secondary')}
                  style={{justifyContent:'flex-start'}} onClick={()=>setFilter(l.key)}>
                  <i className={'fa-solid '+l.icon}></i> {l.label}
                </button>
              ))}
            </div>
          </div>

          {/* Label controls */}
          <div className="card card-sm">
            <div className="sec-title"><i className="fa-solid fa-tag"></i> Map Labels</div>
            {[
              [showPuroks, setShowPuroks, 'Purok / Subdivision Names'],
              [showRings,  setShowRings,  'Zone Risk Rings'],
            ].map(([val, set, lbl]) => (
              <label key={lbl} style={{display:'flex',alignItems:'center',gap:8,fontSize:12.5,cursor:'pointer',color:'var(--t2)',marginBottom:7}}>
                <input type="checkbox" checked={val} onChange={e=>set(e.target.checked)} style={{accentColor:'var(--blue)'}} />
                {lbl}
              </label>
            ))}
          </div>

          {/* Stats */}
          <div className="card card-sm">
            <div className="sec-title"><i className="fa-solid fa-chart-bar"></i> Summary</div>
            {[
              ['Evac Centers',     evacCenters.length,                                 'var(--blue)'],
              ['Open Centers',     evacCenters.filter(c=>c.status==='Open').length,    'var(--green)'],
              ['Active Incidents', activeInc,                                          'var(--red)'],
              ['Total Residents',  residents.length,                                   'var(--blue)'],
              ['Evacuated',        evacuated,                                          'var(--orange)'],
              ['Unaccounted',      unaccounted,                                        'var(--red)'],
            ].map(([l,v,c])=>(
              <div key={l} style={{display:'flex',justifyContent:'space-between',padding:'5px 0',borderBottom:'1px solid var(--border)',fontSize:12}}>
                <span style={{color:'var(--t2)'}}>{l}</span>
                <strong style={{color:c}}>{v}</strong>
              </div>
            ))}
          </div>

          {/* Zone risk */}
          <div className="card card-sm">
            <div className="sec-title"><i className="fa-solid fa-map-pin"></i> Zone Risk</div>
            {['Zone 1','Zone 2','Zone 3','Zone 4','Zone 5','Zone 6'].map(z=>{
              const risk = ZONE_FLOOD_RISK[z]
              const inc  = incidents.filter(i=>i.zone===z).length
              return (
                <div key={z} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'5px 0',borderBottom:'1px solid var(--border)',fontSize:12}}>
                  <span style={{color:'var(--t1)',fontWeight:600}}>{z}</span>
                  <div style={{display:'flex',alignItems:'center',gap:5}}>
                    {inc>0 && <span style={{fontSize:10,color:'var(--t3)'}}>{inc}✓</span>}
                    <span className={'badge bd-'+(risk==='high'?'danger':risk==='medium'?'warning':'success')}>
                      {risk.charAt(0).toUpperCase()+risk.slice(1)}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Legend */}
          <div className="card card-sm">
            <div className="sec-title"><i className="fa-solid fa-circle-info"></i> Legend</div>
            {[
              ['🏠','#00d68f','Evac (Open)'],['🏠','#f4a35a','Evac (Full)'],['🏠','#e84855','Evac (Closed)'],
              ['⚠','#5bc0eb','Flood'],['⚠','#e84855','Fire'],['⚠','#f4a35a','Landslide'],
              ['👤','#00d68f','Safe'],['👤','#5bc0eb','Evacuated'],['👤','#e84855','Unaccounted'],
            ].map(([ico,c,lbl])=>(
              <div key={lbl} style={{display:'flex',gap:7,alignItems:'center',fontSize:11.5,marginBottom:4,color:'var(--t2)'}}>
                <span style={{color:c,width:16}}>{ico}</span> {lbl}
              </div>
            ))}
          </div>
        </div>

        {/* Leaflet map */}
        <div className="map-main">
          <div id="leaflet-map" ref={mapRef}></div>
        </div>
      </div>
    </div>
  )
}
