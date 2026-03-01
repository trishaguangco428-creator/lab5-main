// ─── useLocalData ─────────────────────────────────────────────────────────────
// In-memory data store with full CRUD — no database required.
// Replaces useDatabase.js. All data lives in React state and resets on refresh.
// Consumed by AppContext to provide data + actions to the entire app.

import { useState, useCallback, useEffect } from 'react'
import { ZONE_COORDS } from '../data/zones'
import { supabase } from '../lib/supabase'

// flag used throughout; supabase-js creates a client even with blank values so
// we treat the instance as "enabled" only when the URL/key are non-empty.
const usingSupabase = Boolean(
  import.meta.env.VITE_SUPABASE_URL &&
  import.meta.env.VITE_SUPABASE_ANON_KEY
)

// ── ID generator ──────────────────────────────────────────────────────────────
let _id = 1000
const nextId = () => ++_id

// ── GPS helper ─────────────────────────────────────────────────────────────────
function zoneGPS(zone, spread = 0.005) {
  const base = ZONE_COORDS[zone] || { lat: 8.492, lng: 124.650 }
  return {
    lat: base.lat + (Math.random() - 0.5) * spread,
    lng: base.lng + (Math.random() - 0.5) * spread,
  }
}

// ── Timestamp helper ──────────────────────────────────────────────────────────
const now  = () => new Date().toISOString()
const ago  = (h) => new Date(Date.now() - h * 3600000).toISOString()

// ─────────────────────────────────────────────────────────────────────────────
// SEED DATA
// ─────────────────────────────────────────────────────────────────────────────

const SEED_INCIDENTS = [
  { id: 1, type: 'Flooding',        zone: 'Zone 3', location: 'Purok 3-A Riverbank', severity: 'High',   status: 'Active',   description: 'Rising water level near riverside area.', reporter: 'Brgy. Tanod',     source: 'web',    lat: 8.4912, lng: 124.6502, dateReported: ago(2)  },
  { id: 2, type: 'Landslide',       zone: 'Zone 5', location: 'Purok 5-A Hillside',  severity: 'High',   status: 'Active',   description: 'Slope erosion detected after heavy rain.',  reporter: 'Brgy. Captain',  source: 'web',    lat: 8.4878, lng: 124.6441, dateReported: ago(5)  },
  { id: 3, type: 'Fire',            zone: 'Zone 2', location: 'Sitio Dagohoy',        severity: 'Medium', status: 'Resolved', description: 'Structure fire in residential area.',       reporter: 'BFP Hotline',    source: 'mobile', lat: 8.4935, lng: 124.6481, dateReported: ago(12) },
  { id: 4, type: 'Strong Wind',     zone: 'Zone 1', location: 'Purok 1-B',            severity: 'Low',    status: 'Resolved', description: 'Fallen tree blocking barangay road.',       reporter: 'Resident',       source: 'mobile', lat: 8.4940, lng: 124.6422, dateReported: ago(20) },
  { id: 5, type: 'Flooding',        zone: 'Zone 6', location: 'Purok 6-B',            severity: 'Medium', status: 'Monitoring',description:'Drainage overflow after 2-hr rain.',         reporter: 'Brgy. Tanod',     source: 'web',    lat: 8.4856, lng: 124.6511, dateReported: ago(8)  },
  { id: 6, type: 'Medical Emergency',zone:'Zone 4', location: 'Purok 4-A',            severity: 'High',   status: 'Resolved', description: 'Elderly resident needed immediate aid.',    reporter: 'Health Worker',  source: 'web',    lat: 8.4896, lng: 124.6471, dateReported: ago(30) },
]

const SEED_ALERTS = [
  { id: 1, title: 'Danger Alert — Zone 3', message: 'Mandatory evacuation order issued for Zone 3 Riverbank area. Rising floodwaters pose immediate threat. Proceed to Kauswagan Elementary School evacuation center.', level: 'Danger',  zone: 'Zone 3', channel: 'SMS + Sirens', recipientsCount: 342, sentBy: 'Brgy. Captain', sentAt: ago(1)  },
  { id: 2, title: 'Warning Alert — Zone 5', message: 'Landslide watch in effect for Zone 5 hillside areas. Avoid slopes and unstable ground. Be ready to evacuate on short notice.', level: 'Warning', zone: 'Zone 5', channel: 'SMS + Web',    recipientsCount: 198, sentBy: 'Admin',         sentAt: ago(4)  },
  { id: 3, title: 'Advisory — All Zones',  message: 'Tropical depression expected to make landfall within 48 hours. Secure loose items, stock emergency supplies, and monitor official NDRRMC updates.', level: 'Advisory',zone: 'All Zones',channel: 'Web + FB',    recipientsCount: 1284,sentBy: 'Admin',         sentAt: ago(10) },
  { id: 4, title: 'Info — All Zones',      message: 'Barangay will conduct earthquake drill on Friday, 8AM. All residents are encouraged to participate. Assembly area at the barangay plaza.', level: 'Info',    zone: 'All Zones',channel: 'Web',         recipientsCount: 1284,sentBy: 'Admin',         sentAt: ago(24) },
]

const SEED_EVAC_CENTERS = [
  { id: 1, name: 'Kauswagan Elementary School', zone: 'Zone 1', address: 'Purok 1-A, Zone 1', capacity: 400, occupancy: 0,  status: 'Open',    facilitiesAvailable: ['Water Supply','Comfort Rooms','First Aid'], contactPerson: 'Mrs. Reyes',  contact: '09171234567', lat: 8.4950, lng: 124.6410 },
  { id: 2, name: 'Brgy. Covered Court',          zone: 'Zone 2', address: 'Purok 2-B, Zone 2', capacity: 250, occupancy: 0,  status: 'Open',    facilitiesAvailable: ['Water Supply','Generator','First Aid'],    contactPerson: 'Mr. Santos',  contact: '09189876543', lat: 8.4930, lng: 124.6469 },
  { id: 3, name: 'Zone 3 Purok Hall',             zone: 'Zone 3', address: 'Purok 3-B',          capacity: 150, occupancy: 87, status: 'Occupied',facilitiesAvailable: ['Water Supply','Comfort Rooms'],            contactPerson: 'Ms. Garcia',  contact: '09201112233', lat: 8.4907, lng: 124.6514 },
  { id: 4, name: 'Sitio Masag Covered Court',    zone: 'Zone 5', address: 'Sitio Masag, Zone 5',capacity: 200, occupancy: 45, status: 'Occupied',facilitiesAvailable: ['Water Supply','First Aid','Generator'],    contactPerson: 'Mr. Cruz',    contact: '09152223344', lat: 8.4863, lng: 124.6433 },
  { id: 5, name: 'Zone 6 Multi-Purpose Hall',    zone: 'Zone 6', address: 'Purok 6-A, Zone 6', capacity: 300, occupancy: 0,  status: 'Standby', facilitiesAvailable: ['Water Supply','Comfort Rooms','Kitchen'],  contactPerson: 'Mrs. Lim',    contact: '09163334455', lat: 8.4868, lng: 124.6498 },
]

const SEED_RESIDENTS = [
  { id: 1,  name: 'Juan dela Cruz',     zone: 'Zone 3', address: 'Purok 3-A',      householdMembers: 5, contact: '09171111111', evacuationStatus: 'Evacuated', vulnerabilityTags: ['Senior Citizen','Person with Disability'], lat: 8.4914, lng: 124.6501, notes: 'Wheelchair user',  addedBy: 'Admin', source: 'web',    addedAt: ago(48) },
  { id: 2,  name: 'Maria Santos',       zone: 'Zone 5', address: 'Purok 5-A',      householdMembers: 4, contact: '09182222222', evacuationStatus: 'Evacuated', vulnerabilityTags: ['Pregnant Woman'],                         lat: 8.4879, lng: 124.6442, notes: '8 months pregnant', addedBy: 'Admin', source: 'web',    addedAt: ago(36) },
  { id: 3,  name: 'Pedro Reyes',        zone: 'Zone 1', address: 'Purok 1-B',      householdMembers: 3, contact: '09193333333', evacuationStatus: 'Safe',      vulnerabilityTags: [],                                         lat: 8.4941, lng: 124.6421, notes: '',           addedBy: 'Staff', source: 'mobile', addedAt: ago(72) },
  { id: 4,  name: 'Ana Garcia',         zone: 'Zone 2', address: 'Sitio Dagohoy',  householdMembers: 6, contact: '09154444444', evacuationStatus: 'Safe',      vulnerabilityTags: ['Single Parent'],                          lat: 8.4935, lng: 124.6480, notes: '4 children', addedBy: 'Admin', source: 'web',    addedAt: ago(100)},
  { id: 5,  name: 'Roberto Lim',        zone: 'Zone 6', address: 'Purok 6-B',      householdMembers: 2, contact: '09165555555', evacuationStatus: 'Monitoring',vulnerabilityTags: ['Senior Citizen'],                         lat: 8.4856, lng: 124.6510, notes: '',           addedBy: 'Staff', source: 'web',    addedAt: ago(55) },
  { id: 6,  name: 'Liza Fernandez',     zone: 'Zone 4', address: 'Purok 4-A',      householdMembers: 4, contact: '09176666666', evacuationStatus: 'Safe',      vulnerabilityTags: [],                                         lat: 8.4895, lng: 124.6472, notes: '',           addedBy: 'Admin', source: 'web',    addedAt: ago(80) },
  { id: 7,  name: 'Carlos Mendoza',     zone: 'Zone 3', address: 'Sitio Riverside',householdMembers: 7, contact: '09187777777', evacuationStatus: 'Evacuated', vulnerabilityTags: ['Infant/Child Under 5','Senior Citizen'],   lat: 8.4901, lng: 124.6527, notes: 'Has elderly and baby',addedBy:'Admin',source:'web', addedAt: ago(42) },
  { id: 8,  name: 'Nelia Cruz',         zone: 'Zone 5', address: 'Purok 5-B',      householdMembers: 3, contact: '09198888888', evacuationStatus: 'Safe',      vulnerabilityTags: ['Person with Disability'],                 lat: 8.4869, lng: 124.6457, notes: 'Hearing impaired',addedBy:'Staff',source:'mobile',addedAt: ago(90) },
  { id: 9,  name: 'Danilo Torres',      zone: 'Zone 2', address: 'Purok 2-A',      householdMembers: 5, contact: '09159999999', evacuationStatus: 'Safe',      vulnerabilityTags: [],                                         lat: 8.4938, lng: 124.6455, notes: '',           addedBy: 'Admin', source: 'web',    addedAt: ago(60) },
  { id: 10, name: 'Gloria Bautista',    zone: 'Zone 6', address: 'Purok 6-A',      householdMembers: 2, contact: '09160000000', evacuationStatus: 'Monitoring',vulnerabilityTags: ['Senior Citizen'],                         lat: 8.4868, lng: 124.6498, notes: '',           addedBy: 'Admin', source: 'web',    addedAt: ago(110)},
]

const SEED_RESOURCES = [
  { id: 1, name: 'Family Food Packs',   category: 'Food & Water',    quantity: 500, available: 312, unit: 'packs',   location: 'Brgy Hall Bodega',    status: 'Available'    },
  { id: 2, name: 'Bottled Water (500mL)',category: 'Food & Water',   quantity: 1000,available: 748, unit: 'bottles', location: 'Brgy Hall Bodega',    status: 'Available'    },
  { id: 3, name: 'Relief Blankets',     category: 'Non-Food Items',  quantity: 200, available: 145, unit: 'pcs',     location: 'Brgy Hall Bodega',    status: 'Available'    },
  { id: 4, name: 'First Aid Kits',      category: 'Medical',         quantity: 50,  available: 38,  unit: 'kits',    location: 'BHW Station, Zone 2', status: 'Available'    },
  { id: 5, name: 'Rubber Boats',        category: 'Rescue Equipment',quantity: 4,   available: 2,   unit: 'units',   location: 'Barangay Storage',      status: 'Deployed'     },
  { id: 6, name: 'Life Vests',          category: 'Rescue Equipment',quantity: 30,  available: 18,  unit: 'pcs',     location: 'Barangay Storage',      status: 'Available'    },
  { id: 7, name: 'Portable Generator',  category: 'Equipment',       quantity: 3,   available: 3,   unit: 'units',   location: 'Brgy Hall',           status: 'Available'    },
  { id: 8, name: 'Megaphone / PA Set',  category: 'Equipment',       quantity: 5,   available: 4,   unit: 'units',   location: 'Brgy Hall',           status: 'Available'    },
  { id: 9, name: 'Medicine (Paracetamol)',category:'Medical',         quantity: 500, available: 420, unit: 'tablets', location: 'BHW Station, Zone 4', status: 'Available'    },
  { id: 10,name: 'Shovels & Digging Tools',category:'Tools',         quantity: 20,  available: 15,  unit: 'pcs',     location: 'Barangay Storage',      status: 'Available'    },
]

const SEED_USERS = [
  { id: 1, name: 'Admin Kauswagan',   email: 'admin@kauswagan.gov.ph', password: 'admin123', role: 'Admin',   status: 'Active', lastLogin: ago(1),  createdAt: ago(720) },
  { id: 2, name: 'Staff Officer',     email: 'staff@kauswagan.gov.ph', password: 'admin123', role: 'Staff',   status: 'Active', lastLogin: ago(8),  createdAt: ago(360) },
  { id: 3, name: 'BHW Coordinator',   email: 'bhw@kauswagan.gov.ph',   password: 'bhw12345', role: 'Staff',   status: 'Active', lastLogin: ago(24), createdAt: ago(180) },
  { id: 4, name: 'Barangay Captain',  email: 'captain@kauswagan.gov.ph',password:'cap12345', role: 'Admin',   status: 'Active', lastLogin: ago(2),  createdAt: ago(720) },
  { id: 5, name: 'Tanod Leader',      email: 'tanod@kauswagan.gov.ph', password: 'tan12345', role: 'Viewer',  status: 'Active', lastLogin: ago(48), createdAt: ago(240) },
]

const SEED_ACTIVITY_LOG = [
  { id: 1, action: 'System initialized — IDRMS v3.0 ready',  type: 'System',    userName: 'System', urgent: false, createdAt: ago(0.1)  },
  { id: 2, action: 'Danger alert sent to Zone 3 residents',  type: 'Alert',     userName: 'Admin',  urgent: true,  createdAt: ago(1)    },
  { id: 3, action: 'Flooding incident reported in Zone 3',   type: 'Incident',  userName: 'Staff',  urgent: true,  createdAt: ago(2)    },
  { id: 4, action: 'Zone 3 Purok Hall evacuation center opened', type:'Evacuation',userName:'Admin',urgent:false,  createdAt: ago(3)    },
  { id: 5, action: 'Warning alert issued for Zone 5',        type: 'Alert',     userName: 'Admin',  urgent: false, createdAt: ago(4)    },
  { id: 6, action: 'Landslide incident logged in Zone 5',    type: 'Incident',  userName: 'Staff',  urgent: true,  createdAt: ago(5)    },
  { id: 7, action: '50 family food packs dispatched',        type: 'Resource',  userName: 'Admin',  urgent: false, createdAt: ago(6)    },
  { id: 8, action: 'Advisory broadcast to all zones',        type: 'Alert',     userName: 'Admin',  urgent: false, createdAt: ago(10)   },
  { id: 9, action: 'Resident Juan dela Cruz marked Evacuated',type:'Resident',  userName: 'Staff',  urgent: false, createdAt: ago(12)   },
  { id:10, action: 'Fire incident resolved in Zone 2',       type: 'Incident',  userName: 'Admin',  urgent: false, createdAt: ago(13)   },
]

// ─────────────────────────────────────────────────────────────────────────────
// MAIN HOOK
// ─────────────────────────────────────────────────────────────────────────────
export function useLocalData() {
  const [incidents,   setIncidents]   = useState(usingSupabase ? [] : SEED_INCIDENTS)
  const [alerts,      setAlerts]      = useState(usingSupabase ? [] : SEED_ALERTS)
  const [evacCenters, setEvacCenters] = useState(usingSupabase ? [] : SEED_EVAC_CENTERS)
  const [residents,   setResidents]   = useState(usingSupabase ? [] : SEED_RESIDENTS)
  const [resources,   setResources]   = useState(usingSupabase ? [] : SEED_RESOURCES)
  const [users,       setUsers]       = useState(usingSupabase ? [] : SEED_USERS)
  const [activityLog, setActivityLog] = useState(usingSupabase ? [] : SEED_ACTIVITY_LOG)
  const [loading,     setLoading]     = useState(usingSupabase)
  const [dbError,     setDbError]     = useState(null)

  // ── Activity log helper ──────────────────────────────────────────────────
  const log = useCallback((action, type, userName = 'Admin', urgent = false) => {
    const entry = { id: nextId(), action, type, userName, urgent, createdAt: now() }

    // persist to supabase if enabled, but ignore errors (app can continue)
    if (usingSupabase) {
      supabase.from('activity_log').insert([entry]).catch(() => {})
    }

    setActivityLog(prev => [entry, ...prev].slice(0, 200))
  }, [])

  // ── INCIDENT operations ──────────────────────────────────────────────────
  const addIncident = useCallback(async (data, userName = 'Admin') => {
    const gps = zoneGPS(data.zone)
    const record = {
      id: nextId(),
      type: data.type,
      zone: data.zone,
      location: data.location || '',
      severity: data.severity || 'Medium',
      status: 'Pending',
      description: data.description || '',
      reporter: data.reporter || '',
      source: data.source || 'web',
      lat: data.lat || gps.lat,
      lng: data.lng || gps.lng,
      dateReported: now(),
    }
    if (usingSupabase) {
      const { data: newRec, error } = await supabase.from('incidents').insert([record]).select().single()
      if (!error && newRec) setIncidents(prev => [newRec, ...prev])
    } else {
      setIncidents(prev => [record, ...prev])
    }
    log(`Incident reported: ${data.type} in ${data.zone}`, 'Incident', userName, data.severity === 'High')
  }, [log])

  const updateIncident = useCallback(async (id, data, userName = 'Admin') => {
    if (usingSupabase) {
      await supabase.from('incidents').update(data).eq('id', id)
      const { data: updated } = await supabase.from('incidents').select().eq('id', id).single()
      if (updated) setIncidents(prev => prev.map(r => r.id === id ? { ...r, ...updated } : r))
    } else {
      setIncidents(prev => prev.map(r => r.id === id ? { ...r, ...data } : r))
    }
    log(`Incident updated: ${data.type || 'record'} in ${data.zone || ''}`, 'Incident', userName)
  }, [log])

  const deleteIncident = useCallback(async (id, label, userName = 'Admin') => {
    if (usingSupabase) {
      await supabase.from('incidents').delete().eq('id', id)
    }
    setIncidents(prev => prev.filter(r => r.id !== id))
    log(`Incident deleted: ${label}`, 'Incident', userName, true)
  }, [log])

  // ── ALERT operations ─────────────────────────────────────────────────────
  const addAlert = useCallback(async (data, userName = 'Admin') => {
    const record = {
      id: nextId(),
      title: `${data.level} Alert — ${data.zone}`,
      message: data.message,
      level: data.level,
      zone: data.zone,
      channel: data.channel || 'Web',
      recipientsCount: data.zone === 'All Zones' ? 1284 : Math.floor(Math.random() * 300 + 150),
      sentBy: userName,
      sentAt: now(),
    }
    if (usingSupabase) {
      const { data: newRec, error } = await supabase.from('alerts').insert([record]).select().single()
      if (!error && newRec) setAlerts(prev => [newRec, ...prev])
    } else {
      setAlerts(prev => [record, ...prev])
    }
    log(`${data.level} alert sent to ${data.zone}`, 'Alert', userName, data.level === 'Danger')
  }, [log])

  const deleteAlert = useCallback(async (id, userName = 'Admin') => {
    if (usingSupabase) await supabase.from('alerts').delete().eq('id', id)
    setAlerts(prev => prev.filter(r => r.id !== id))
    log('Alert deleted', 'Alert', userName)
  }, [log])

  // ── EVAC CENTER operations ────────────────────────────────────────────────
  const addEvacCenter = useCallback(async (data, userName = 'Admin') => {
    const gps = zoneGPS(data.zone, 0.003)
    const record = {
      id: nextId(),
      name: data.name,
      zone: data.zone,
      address: data.address || '',
      capacity: parseInt(data.capacity) || 100,
      occupancy: 0,
      status: 'Open',
      facilitiesAvailable: data.facilitiesAvailable || [],
      contactPerson: data.contactPerson || '',
      contact: data.contact || '',
      lat: data.lat || gps.lat,
      lng: data.lng || gps.lng,
    }
    if (usingSupabase) {
      const { data: newRec, error } = await supabase.from('evac_centers').insert([record]).select().single()
      if (!error && newRec) setEvacCenters(prev => [...prev, newRec])
    } else {
      setEvacCenters(prev => [...prev, record])
    }
    log(`Evac center added: ${data.name}`, 'Evacuation', userName)
  }, [log])

  const updateEvacCenter = useCallback(async (id, data, userName = 'Admin') => {
    if (usingSupabase) {
      await supabase.from('evac_centers').update(data).eq('id', id)
      const { data: updated } = await supabase.from('evac_centers').select().eq('id', id).single()
      if (updated) setEvacCenters(prev => prev.map(r => r.id === id ? { ...r, ...updated } : r))
    } else {
      setEvacCenters(prev => prev.map(r => r.id === id ? { ...r, ...data } : r))
    }
    log('Evac center updated', 'Evacuation', userName)
  }, [log])

  const deleteEvacCenter = useCallback(async (id, name, userName = 'Admin') => {
    if (usingSupabase) await supabase.from('evac_centers').delete().eq('id', id)
    setEvacCenters(prev => prev.filter(r => r.id !== id))
    log(`Evac center deleted: ${name}`, 'Evacuation', userName, true)
  }, [log])

  // ── RESIDENT operations ───────────────────────────────────────────────────
  const addResident = useCallback(async (data, userName = 'Admin') => {
    const gps = zoneGPS(data.zone, 0.003)
    const record = {
      id: nextId(),
      name: data.name,
      zone: data.zone,
      address: data.address || '',
      householdMembers: parseInt(data.householdMembers) || 1,
      contact: data.contact || '',
      evacuationStatus: data.evacuationStatus || 'Safe',
      vulnerabilityTags: data.vulnerabilityTags || [],
      lat: data.lat || gps.lat,
      lng: data.lng || gps.lng,
      notes: data.notes || '',
      addedBy: userName,
      source: data.source || 'web',
      addedAt: now(),
    }
    if (usingSupabase) {
      const { data: newRec, error } = await supabase.from('residents').insert([record]).select().single()
      if (!error && newRec) setResidents(prev => [newRec, ...prev])
    } else {
      setResidents(prev => [record, ...prev])
    }
    log(`Resident added: ${data.name}`, 'Resident', userName)
  }, [log])

  const updateResident = useCallback(async (id, data, userName = 'Admin') => {
    if (usingSupabase) {
      await supabase.from('residents').update(data).eq('id', id)
      const { data: updated } = await supabase.from('residents').select().eq('id', id).single()
      if (updated) setResidents(prev => prev.map(r => r.id === id ? { ...r, ...updated } : r))
    } else {
      setResidents(prev => prev.map(r => r.id === id ? { ...r, ...data } : r))
    }
    log(`Resident updated: ${data.name || 'record'}`, 'Resident', userName)
  }, [log])

  const deleteResident = useCallback(async (id, name, userName = 'Admin') => {
    if (usingSupabase) await supabase.from('residents').delete().eq('id', id)
    setResidents(prev => prev.filter(r => r.id !== id))
    log(`Resident deleted: ${name}`, 'Resident', userName, true)
  }, [log])

  // ── RESOURCE operations ───────────────────────────────────────────────────
  const addResource = useCallback(async (data, userName = 'Admin') => {
    const record = {
      id: nextId(),
      name: data.name,
      category: data.category,
      quantity: parseInt(data.quantity) || 1,
      available: parseInt(data.available) || parseInt(data.quantity) || 1,
      unit: data.unit || 'pcs',
      location: data.location || '',
      status: data.status || 'Available',
    }
    if (usingSupabase) {
      const { data: newRec, error } = await supabase.from('resources').insert([record]).select().single()
      if (!error && newRec) setResources(prev => [...prev, newRec].sort((a, b) => a.name.localeCompare(b.name)))
    } else {
      setResources(prev => [...prev, record].sort((a, b) => a.name.localeCompare(b.name)))
    }
    log(`Resource added: ${data.name}`, 'Resource', userName)
  }, [log])

  const updateResource = useCallback(async (id, data, userName = 'Admin') => {
    if (usingSupabase) {
      await supabase.from('resources').update(data).eq('id', id)
      const { data: updated } = await supabase.from('resources').select().eq('id', id).single()
      if (updated) setResources(prev => prev.map(r => r.id === id ? { ...r, ...updated } : r))
    } else {
      setResources(prev => prev.map(r => r.id === id ? { ...r, ...data } : r))
    }
    log(`Resource updated: ${data.name || 'record'}`, 'Resource', userName)
  }, [log])

  const deleteResource = useCallback(async (id, name, userName = 'Admin') => {
    if (usingSupabase) await supabase.from('resources').delete().eq('id', id)
    setResources(prev => prev.filter(r => r.id !== id))
    log(`Resource deleted: ${name}`, 'Resource', userName, true)
  }, [log])

  // ── USER operations ───────────────────────────────────────────────────────
  const addUser = useCallback(async (data, userName = 'Admin') => {
    const record = {
      id: nextId(),
      name: data.name,
      email: data.email,
      password: data.password || 'changeme123',
      role: data.role || 'Staff',
      status: 'Active',
      lastLogin: null,
      createdAt: now(),
    }
    if (usingSupabase) {
      const { data: newRec, error } = await supabase.from('users').insert([record]).select().single()
      if (!error && newRec) setUsers(prev => [...prev, newRec])
    } else {
      setUsers(prev => [...prev, record])
    }
    log(`User account created: ${data.name}`, 'User', userName)
  }, [log])

  const updateUser = useCallback(async (id, data, userName = 'Admin') => {
    if (usingSupabase) {
      await supabase.from('users').update(data).eq('id', id)
      const { data: updated } = await supabase.from('users').select().eq('id', id).single()
      if (updated) setUsers(prev => prev.map(r => r.id === id ? { ...r, ...updated } : r))
    } else {
      setUsers(prev => prev.map(r => r.id === id ? { ...r, ...data } : r))
    }
    log(`User updated: ${data.name || 'record'}`, 'User', userName)
  }, [log])

  const deleteUser = useCallback(async (id, name, userName = 'Admin') => {
    if (usingSupabase) await supabase.from('users').delete().eq('id', id)
    setUsers(prev => prev.filter(r => r.id !== id))
    log(`User deleted: ${name}`, 'User', userName, true)
  }, [log])

  // ── Login helper (used by App.jsx) ───────────────────────────────────────
  const loginUser = useCallback(async (email, password) => {
    if (usingSupabase) {
      const { data: found, error } = await supabase
        .from('users')
        .select('id, name, email, role')
        .eq('email', email)
        .eq('password', password)
        .eq('status', 'Active')
        .single()
      if (error || !found) {
        return { success: false, error: 'Invalid credentials or account inactive.' }
      }
      // update last_login
      await supabase.from('users').update({ last_login: now() }).eq('id', found.id)
      log(`User signed in: ${found.name}`, 'Auth', found.name)
      return { success: true, user: found }
    }

    const foundLocal = users.find(u =>
      u.email.toLowerCase() === email.toLowerCase() &&
      u.password === password &&
      u.status === 'Active'
    )
    if (!foundLocal) return { success: false, error: 'Invalid credentials or account inactive.' }
    setUsers(prev => prev.map(u => u.id === foundLocal.id ? { ...u, lastLogin: now() } : u))
    log(`User signed in: ${foundLocal.name}`, 'Auth', foundLocal.name)
    return { success: true, user: { id: foundLocal.id, name: foundLocal.name, email: foundLocal.email, role: foundLocal.role } }
  }, [users, log])

  // ── load from supabase when enabled ────────────────────────────────────
  useEffect(() => {
    if (!usingSupabase) return
    const loadAll = async () => {
      try {
        const [incRes, alRes, evRes, reRes, ruRes, usRes, acRes] = await Promise.all([
          supabase.from('incidents').select('*'),
          supabase.from('alerts').select('*'),
          supabase.from('evac_centers').select('*'),
          supabase.from('residents').select('*'),
          supabase.from('resources').select('*'),
          supabase.from('users').select('*'),
          supabase.from('activity_log').select('*'),
        ])
        if (!incRes.error) setIncidents(incRes.data || [])
        if (!alRes.error) setAlerts(alRes.data || [])
        if (!evRes.error) setEvacCenters(evRes.data || [])
        if (!reRes.error) setResidents(reRes.data || [])
        if (!ruRes.error) setResources(ruRes.data || [])
        if (!usRes.error) setUsers(usRes.data || [])
        if (!acRes.error) setActivityLog(acRes.data || [])
      } catch (err) {
        setDbError(err.message || 'Failed to load data')
      } finally {
        setLoading(false)
      }
    }
    loadAll()
  }, [])

  return {
    loading,
    dbError,
    refresh: () => window.location.reload(),

    // Data
    incidents, alerts, evacCenters, residents, resources, users, actLog: activityLog,

    // Auth
    loginUser,

    // Incident actions
    addIncident, updateIncident, deleteIncident,

    // Alert actions
    addAlert, deleteAlert,

    // Evac center actions
    addEvacCenter, updateEvacCenter, deleteEvacCenter,

    // Resident actions
    addResident, updateResident, deleteResident,

    // Resource actions
    addResource, updateResource, deleteResource,

    // User actions
    addUser, updateUser, deleteUser,
  }
}