/**
 * API layer - uses client-side mock data for static deployment.
 * The Python backend is still available for local development.
 * All functions return promises for consistent async interface.
 */
import {
  mockFetchDashboard,
  mockFetchPatients,
  mockFetchPatient,
  mockRunCampaign,
  mockFetchCampaigns,
  mockFetchCareGaps,
  mockSimulateVoiceCall,
  mockSubmitEPDS,
  mockFetchHighRiskEPDS,
  mockFetchEPDSSummary,
} from './mockData'

// Small delay to simulate network for realistic feel
const delay = (ms = 150) => new Promise(r => setTimeout(r, ms))

export async function fetchDashboard() {
  await delay(300)
  return mockFetchDashboard()
}

export async function fetchPatients(filter = null, limit = 50) {
  await delay(200)
  return mockFetchPatients(filter, limit)
}

export async function fetchPatient(id) {
  await delay(100)
  return mockFetchPatient(id)
}

export async function runCampaign(campaignType, patientIds = null) {
  await delay(800)
  return mockRunCampaign(campaignType)
}

export async function fetchCampaigns() {
  await delay(100)
  return mockFetchCampaigns()
}

export async function fetchCareGaps() {
  await delay(200)
  return mockFetchCareGaps()
}

export async function simulateVoiceCall(patientId, callType = 'mammogram') {
  await delay(500)
  return mockSimulateVoiceCall(patientId, callType)
}

export async function submitEPDS(patientId, score, administeredBy = 'Office Staff') {
  await delay(400)
  return mockSubmitEPDS(patientId, score)
}

export async function fetchHighRiskEPDS() {
  await delay(200)
  return mockFetchHighRiskEPDS()
}

export async function fetchEPDSSummary() {
  await delay(200)
  return mockFetchEPDSSummary()
}
