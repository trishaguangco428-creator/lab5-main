// ─── useRiskEngine ───────────────────────────────────────────────────────────
// Machine Learning-inspired risk scoring engine for IDRMS.
// Uses a weighted multi-factor model similar to logistic regression scoring.
//
// FACTORS:
//   Zone base risk      → from historical flood/landslide data
//   Vulnerability score → weighted vulnerability tags per resident
//   Evacuation status   → penalizes unaccounted, rewards evacuated
//   Household size      → larger households = more complex evacuation
//   Zone incidents      → recent incidents increase local risk
//   Weather conditions  → real-time weather modulates risk
//   Season factor       → rainy season (Jun–Nov) increases base risk

import { useMemo } from 'react'
import { ZONE_RISK_DATA } from '../data/zones'

// ── Zone base scores (0–100) from hazard mapping data ───────────────────────
const ZONE_BASE_SCORE = {
  'Zone 1': 25,
  'Zone 2': 42,
  'Zone 3': 78,
  'Zone 4': 18,
  'Zone 5': 82,
  'Zone 6': 48,
}

// ── Vulnerability tag weights (higher = more at risk) ────────────────────────
const VULNERABILITY_WEIGHTS = {
  'Bedridden':     12, // Cannot self-evacuate — highest weight
  'PWD':           10,
  'Senior Citizen': 8,
  'Pregnant':       8,
  'Infant':         7,
}

// ── Rainy season months in the Philippines (June–November) ──────────────────
function isRainySeason() {
  const month = new Date().getMonth() + 1 // 1-indexed
  return month >= 6 && month <= 11
}

// ── Score a single resident (0–100) ─────────────────────────────────────────
export function scoreResident(resident, zoneIncidentCount = 0, weather = {}) {
  let score = 0

  // 1. Zone base risk (0–82 points)
  score += ZONE_BASE_SCORE[resident.zone] || 30

  // 2. Vulnerability tags (0–40 points, capped)
  const vulnScore = (resident.vulnerabilityTags || []).reduce((acc, tag) => {
    return acc + (VULNERABILITY_WEIGHTS[tag] || 5)
  }, 0)
  score += Math.min(vulnScore, 40)

  // 3. Evacuation status modifier
  if (resident.evacuationStatus === 'Unaccounted') score += 18
  else if (resident.evacuationStatus === 'Evacuated') score -= 15

  // 4. Household size (larger = harder to move)
  const members = parseInt(resident.householdMembers) || 1
  score += Math.min((members - 1) * 1.8, 12)

  // 5. Recent local incidents (up to 20 points)
  score += Math.min(zoneIncidentCount * 6, 20)

  // 6. Current weather modifier
  if (weather.riskLevel === 'High')   score += 15
  else if (weather.riskLevel === 'Medium') score += 7

  // 7. Rainy season bonus
  if (isRainySeason()) score += 8

  return Math.min(Math.max(Math.round(score), 0), 100)
}

// ── Classify risk label from score ───────────────────────────────────────────
export function getRiskLabel(score) {
  if (score >= 70) return { label: 'HIGH',   cls: 'bd-danger',  color: 'var(--red)',    band: 'danger' }
  if (score >= 40) return { label: 'MEDIUM', cls: 'bd-warning', color: 'var(--orange)', band: 'warning' }
  return               { label: 'LOW',    cls: 'bd-success', color: 'var(--green)',  band: 'success' }
}

// ── Score a zone (aggregate) ─────────────────────────────────────────────────
export function scoreZone(zoneName, residents, incidents, weather) {
  const zoneResidents = residents.filter(r => r.zone === zoneName)
  const zoneIncidents = incidents.filter(i => i.zone === zoneName)
  const activeInc     = zoneIncidents.filter(i => ['Active', 'Pending'].includes(i.status)).length

  const baseScore = ZONE_BASE_SCORE[zoneName] || 30

  // Aggregate resident vulnerabilities
  const vulnCount = zoneResidents.filter(r => (r.vulnerabilityTags || []).length > 0).length
  const unaccounted = zoneResidents.filter(r => r.evacuationStatus === 'Unaccounted').length

  let score = baseScore
  score += Math.min(activeInc * 8, 24)
  score += Math.min(vulnCount * 1.5, 15)
  score += Math.min(unaccounted * 3, 12)

  if (weather?.riskLevel === 'High')   score += 12
  else if (weather?.riskLevel === 'Medium') score += 5

  if (isRainySeason()) score += 6

  return Math.min(Math.max(Math.round(score), 0), 100)
}

// ── Main hook ─────────────────────────────────────────────────────────────────
export function useRiskEngine(residents, incidents, weather) {
  // Build incident count per zone
  const zoneIncidentCount = useMemo(() => {
    const counts = {}
    incidents.forEach(i => { counts[i.zone] = (counts[i.zone] || 0) + 1 })
    return counts
  }, [incidents])

  // Score every resident
  const residentRisks = useMemo(() =>
    residents.map(r => {
      const score = scoreResident(r, zoneIncidentCount[r.zone] || 0, weather)
      const risk  = getRiskLabel(score)
      return { ...r, score, riskLabel: risk.label, riskCls: risk.cls, riskColor: risk.color }
    }).sort((a, b) => b.score - a.score)
  , [residents, zoneIncidentCount, weather])

  // Score every zone
  const zoneRisks = useMemo(() =>
    ZONE_RISK_DATA.map(z => {
      const score = scoreZone(z.zone, residents, incidents, weather)
      const risk  = getRiskLabel(score)
      const zoneRes = residents.filter(r => r.zone === z.zone)
      const zoneInc = incidents.filter(i => i.zone === z.zone)
      return {
        ...z,
        computedScore: score,
        riskLabel: risk.label,
        riskCls: risk.cls,
        riskColor: risk.color,
        totalResidents: zoneRes.length,
        vulnerableCount: zoneRes.filter(r => (r.vulnerabilityTags || []).length > 0).length,
        evacuatedCount: zoneRes.filter(r => r.evacuationStatus === 'Evacuated').length,
        unaccountedCount: zoneRes.filter(r => r.evacuationStatus === 'Unaccounted').length,
        activeIncidents: zoneInc.filter(i => ['Active', 'Pending'].includes(i.status)).length,
        totalIncidents: zoneInc.length,
      }
    }).sort((a, b) => b.computedScore - a.computedScore)
  , [residents, incidents, weather])

  const highCount    = residentRisks.filter(r => r.riskLabel === 'HIGH').length
  const mediumCount  = residentRisks.filter(r => r.riskLabel === 'MEDIUM').length
  const lowCount     = residentRisks.filter(r => r.riskLabel === 'LOW').length
  const overallScore = Math.round(residentRisks.reduce((a, r) => a + r.score, 0) / Math.max(residentRisks.length, 1))

  return {
    residentRisks, zoneRisks,
    highCount, mediumCount, lowCount,
    overallScore, isRainySeason: isRainySeason(),
  }
}
