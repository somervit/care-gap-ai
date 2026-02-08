const BASE = '/api';

export async function fetchDashboard() {
  const res = await fetch(`${BASE}/analytics/dashboard`);
  return res.json();
}

export async function fetchPatients(filter = null, limit = 50) {
  const params = new URLSearchParams({ limit });
  if (filter) params.set('filter', filter);
  const res = await fetch(`${BASE}/patients?${params}`);
  return res.json();
}

export async function fetchPatient(id) {
  const res = await fetch(`${BASE}/patients/${id}`);
  return res.json();
}

export async function runCampaign(campaignType, patientIds = null) {
  const res = await fetch(`${BASE}/campaigns/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ campaign_type: campaignType, patient_ids: patientIds }),
  });
  return res.json();
}

export async function fetchCampaigns() {
  const res = await fetch(`${BASE}/campaigns`);
  return res.json();
}

export async function fetchCareGaps() {
  const res = await fetch(`${BASE}/campaigns/care-gaps`);
  return res.json();
}

export async function simulateVoiceCall(patientId, callType = 'mammogram') {
  const res = await fetch(`${BASE}/voice/simulate/${patientId}?call_type=${callType}`, {
    method: 'POST',
  });
  return res.json();
}

export async function submitEPDS(patientId, score, administeredBy = 'Office Staff') {
  const res = await fetch(`${BASE}/epds/score`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ patient_id: patientId, score, administered_by: administeredBy }),
  });
  return res.json();
}

export async function fetchHighRiskEPDS() {
  const res = await fetch(`${BASE}/epds/high-risk`);
  return res.json();
}

export async function fetchEPDSSummary() {
  const res = await fetch(`${BASE}/epds/summary`);
  return res.json();
}
