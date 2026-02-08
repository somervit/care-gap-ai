/**
 * Embedded mock data and simulation engine.
 * Replaces the Python backend for static Vercel deployment.
 * All logic runs client-side with realistic simulated data.
 */

const FIRST_NAMES = [
  "Emma","Olivia","Ava","Isabella","Sophia","Mia","Charlotte","Amelia",
  "Harper","Evelyn","Abigail","Emily","Elizabeth","Sofia","Avery",
  "Ella","Scarlett","Grace","Victoria","Riley","Aria","Lily","Aubrey",
  "Zoey","Penelope","Lillian","Addison","Layla","Natalie","Camila",
  "Hannah","Brooklyn","Zoe","Nora","Leah","Savannah","Audrey","Claire",
  "Eleanor","Skylar","Ellie","Samantha","Stella","Paisley","Violet",
  "Maria","Carmen","Rosa","Ana","Patricia","Jennifer","Jessica",
  "Ashley","Stephanie","Amanda","Nicole","Michelle","Angela","Christina",
]
const LAST_NAMES = [
  "Smith","Johnson","Williams","Brown","Jones","Garcia","Miller","Davis",
  "Rodriguez","Martinez","Hernandez","Lopez","Gonzalez","Wilson","Anderson",
  "Thomas","Taylor","Moore","Jackson","Martin","Lee","Perez","Thompson",
  "White","Harris","Sanchez","Clark","Ramirez","Lewis","Robinson",
  "Walker","Young","Allen","King","Wright","Scott","Torres","Nguyen",
  "Hill","Flores","Green","Adams","Nelson","Baker","Hall","Rivera",
  "Campbell","Mitchell","Carter","Roberts","Chen","Kim","Patel",
]

const PROVIDERS = [
  { name: "Dr. Sarah Chen", location: "Women's Health Center - Main Campus" },
  { name: "Dr. Maria Rodriguez", location: "Women's Health Center - East" },
  { name: "Dr. Lisa Thompson", location: "Women's Health Center - West" },
  { name: "Dr. Priya Patel", location: "Imaging Center - Downtown" },
]
const BH_PROVIDERS = [
  { name: "Dr. Jennifer Walsh, PsyD", location: "Behavioral Health - Main Campus" },
  { name: "Dr. Amanda Foster, LCSW", location: "Telehealth" },
  { name: "Dr. Rachel Kim, PMHNP", location: "Behavioral Health - East" },
]

function rand(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min }
function pick(arr) { return arr[rand(0, arr.length - 1)] }
function daysAgo(d) { return new Date(Date.now() - d * 86400000).toISOString() }
function daysFromNow(d) { return new Date(Date.now() + d * 86400000).toISOString() }

function generateEpdsScore() {
  const r = Math.random()
  if (r < 0.70) return rand(0, 9)
  if (r < 0.85) return rand(10, 12)
  if (r < 0.97) return rand(13, 19)
  return rand(20, 27)
}

function riskLevel(score) {
  if (score >= 20) return "critical"
  if (score >= 13) return "high"
  if (score >= 10) return "moderate"
  return "low"
}

// Generate 500 patients
let _patients = null
function getPatients() {
  if (_patients) return _patients
  _patients = []
  for (let i = 1; i <= 500; i++) {
    const firstName = pick(FIRST_NAMES)
    const lastName = pick(LAST_NAMES)
    const age = rand(21, 65)
    const isMammoCompliant = Math.random() < 0.35
    const isExamCompliant = Math.random() < 0.40
    const isPregnant = Math.random() < 0.08
    let epdsScore = null, epdsRisk = null, interventionStatus = "not_needed"
    let dueDate = null

    if (isPregnant) {
      dueDate = daysFromNow(rand(14, 240))
      if (Math.random() < 0.85) {
        epdsScore = generateEpdsScore()
        epdsRisk = riskLevel(epdsScore)
        if (epdsScore >= 13) {
          interventionStatus = Math.random() < 0.35
            ? pick(["engaged", "completed", "referred"])
            : pick(["pending_referral", "lost_to_followup", "pending_referral"])
        }
      }
    }

    _patients.push({
      id: i,
      first_name: firstName,
      last_name: lastName,
      full_name: `${firstName} ${lastName}`,
      age,
      date_of_birth: daysAgo(age * 365 + rand(0, 364)),
      phone: `555-${rand(100,999)}-${rand(1000,9999)}`,
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${rand(1,99)}@email.com`,
      last_mammogram: isMammoCompliant ? daysAgo(rand(30, 300)) : (Math.random() < 0.15 ? null : daysAgo(rand(400, 1100))),
      last_annual_exam: isExamCompliant ? daysAgo(rand(30, 330)) : (Math.random() < 0.1 ? null : daysAgo(rand(380, 900))),
      mammogram_care_status: isMammoCompliant ? "compliant" : "gap_identified",
      annual_exam_care_status: isExamCompliant ? "compliant" : "gap_identified",
      is_pregnant: isPregnant,
      due_date: dueDate,
      latest_epds_score: epdsScore,
      epds_risk_level: epdsRisk,
      intervention_status: interventionStatus,
    })
  }
  return _patients
}

// Campaign tracking
let _campaigns = []
let _campaignId = 0

// Outreach tracking per patient
const _outreachHistory = {}

export function mockFetchDashboard() {
  const patients = getPatients()
  const total = patients.length
  const mammoCompliant = patients.filter(p => p.mammogram_care_status === "compliant").length
  const mammoScheduled = patients.filter(p => p.mammogram_care_status === "scheduled").length
  const mammoGap = patients.filter(p => !["compliant","scheduled","completed","confirmed"].includes(p.mammogram_care_status)).length
  const examCompliant = patients.filter(p => p.annual_exam_care_status === "compliant").length
  const examGap = total - examCompliant
  const pregnant = patients.filter(p => p.is_pregnant)
  const screened = pregnant.filter(p => p.latest_epds_score != null)
  const highRisk = screened.filter(p => p.latest_epds_score >= 13)
  const engaged = highRisk.filter(p => ["engaged","completed"].includes(p.intervention_status))
  const interventionRate = highRisk.length > 0 ? (engaged.length / highRisk.length * 100) : 0
  const scaleFactor = 200000 / total
  const scaledGap = Math.round(mammoGap * scaleFactor)

  return {
    total_patients: total,
    scaled_total: 200000,
    mammogram: {
      compliant: mammoCompliant,
      scheduled: mammoScheduled,
      gap: mammoGap,
      compliance_rate: +(mammoCompliant / total * 100).toFixed(1),
      scaled_gap: scaledGap,
    },
    annual_exam: {
      compliant: examCompliant,
      gap: examGap,
      compliance_rate: +(examCompliant / total * 100).toFixed(1),
    },
    epds: {
      total_pregnant: pregnant.length,
      screened: screened.length,
      screening_rate: pregnant.length > 0 ? screened.length / pregnant.length * 100 : 0,
      high_risk: highRisk.length,
      high_risk_rate: screened.length > 0 ? highRisk.length / screened.length * 100 : 0,
      engaged_in_care: engaged.length,
      intervention_rate: +interventionRate.toFixed(1),
      gap: highRisk.length - engaged.length,
      gap_percentage: +(100 - interventionRate).toFixed(1),
    },
    outreach: {
      total_attempts: Object.values(_outreachHistory).flat().length,
      successful: Object.values(_outreachHistory).flat().filter(o => ["scheduled","answered"].includes(o.outcome)).length,
      success_rate: 0,
    },
    campaigns: { active: _campaigns.filter(c => c.status === "active").length },
    revenue_impact: {
      current_gap_patients: scaledGap,
      projected_closures_50pct: Math.round(scaledGap * 0.5),
      revenue_per_patient: 270,
      projected_annual_revenue: Math.round(scaledGap * 0.5 * 270),
      projected_bottom_line: Math.round(scaledGap * 0.5 * 270 * 0.30),
      note: "Projections scaled from sample data to 200k patient population",
    },
    status_breakdown: {
      compliant: mammoCompliant,
      gap_identified: patients.filter(p => p.mammogram_care_status === "gap_identified").length,
      outreach_pending: patients.filter(p => p.mammogram_care_status === "outreach_pending").length,
      contacted: patients.filter(p => p.mammogram_care_status === "contacted").length,
      scheduled: mammoScheduled,
      completed: patients.filter(p => p.mammogram_care_status === "completed").length,
      no_show: patients.filter(p => p.mammogram_care_status === "no_show").length,
      declined: patients.filter(p => p.mammogram_care_status === "declined").length,
    },
  }
}

export function mockFetchPatients(filter, limit = 50) {
  let pts = getPatients()
  if (filter === "care_gap") pts = pts.filter(p => p.mammogram_care_status !== "compliant" || p.annual_exam_care_status !== "compliant")
  else if (filter === "mammogram_overdue") pts = pts.filter(p => ["gap_identified","outreach_pending"].includes(p.mammogram_care_status))
  else if (filter === "epds_high_risk") pts = pts.filter(p => p.is_pregnant && p.latest_epds_score >= 13)
  else if (filter === "outreach_pending") pts = pts.filter(p => p.mammogram_care_status === "outreach_pending" || p.annual_exam_care_status === "outreach_pending")
  return { total: pts.length, offset: 0, limit, patients: pts.slice(0, limit) }
}

export function mockFetchPatient(id) {
  const p = getPatients().find(p => p.id === id)
  return { ...p, appointments: [], outreach_history: _outreachHistory[id] || [] }
}

export function mockRunCampaign(campaignType) {
  const patients = getPatients()
  let targets
  if (campaignType === "mammogram_recall") {
    targets = patients.filter(p => ["gap_identified","compliant"].includes(p.mammogram_care_status) && p.mammogram_care_status !== "compliant")
  } else {
    targets = patients.filter(p => ["gap_identified","compliant"].includes(p.annual_exam_care_status) && p.annual_exam_care_status !== "compliant")
  }
  targets = targets.slice(0, 100) // process up to 100

  _campaignId++
  const results = []
  let scheduled = 0
  const channels = ["sms","voice","sms","email","voice","human_escalation"]
  const outcomes = ["answered","scheduled","scheduled","voicemail","no_answer","declined"]

  for (const p of targets) {
    const existing = (_outreachHistory[p.id] || []).length
    const step = Math.min(existing, channels.length - 1)
    const channel = channels[step]
    const outcome = pick(outcomes)
    if (outcome === "scheduled") scheduled++
    const newStatus = outcome === "scheduled" ? "scheduled" : outcome === "answered" ? "contacted" : outcome === "declined" ? "declined" : "outreach_pending"

    if (campaignType === "mammogram_recall") p.mammogram_care_status = newStatus
    else p.annual_exam_care_status = newStatus

    if (!_outreachHistory[p.id]) _outreachHistory[p.id] = []
    _outreachHistory[p.id].push({ channel, outcome, date: new Date().toISOString() })

    results.push({ patient_id: p.id, patient_name: p.full_name, channel, step: step + 1, outcome, new_status: newStatus })
  }

  const campaign = {
    id: _campaignId,
    name: `${campaignType.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())} - ${new Date().toLocaleDateString()}`,
    campaign_type: campaignType,
    status: "active",
    total_patients: targets.length,
    contacted: targets.length,
    scheduled,
    completed: 0,
    started_at: new Date().toISOString(),
    contact_rate: 100,
    schedule_rate: targets.length > 0 ? +(scheduled / targets.length * 100).toFixed(1) : 0,
  }
  _campaigns.unshift(campaign)

  return { campaign_id: campaign.id, campaign_name: campaign.name, total_patients: targets.length, contacted: targets.length, scheduled, results }
}

export function mockFetchCampaigns() { return _campaigns }

export function mockFetchCareGaps() {
  const patients = getPatients()
  const mammoGaps = patients.filter(p => p.mammogram_care_status !== "compliant" && p.mammogram_care_status !== "scheduled" && p.mammogram_care_status !== "completed")
  const examGaps = patients.filter(p => p.annual_exam_care_status !== "compliant" && p.annual_exam_care_status !== "scheduled" && p.annual_exam_care_status !== "completed")
  return {
    mammogram_gaps: mammoGaps.map(p => ({ patient_id: p.id, patient_name: p.full_name })),
    mammogram_gap_count: mammoGaps.length,
    annual_exam_gaps: examGaps.map(p => ({ patient_id: p.id, patient_name: p.full_name })),
    annual_exam_gap_count: examGaps.length,
    total_gaps: mammoGaps.length + examGaps.length,
  }
}

// ---- Voice call simulation ----

const MAMMO_PERSONAS = {
  cooperative: {
    weight: 0.45, outcome: "scheduled",
    transcript: (p, slot) => [
      { speaker: "AI", text: `Hello, may I speak with ${p.full_name}? This is Sarah from Women's Health Partners calling about your preventive care.` },
      { speaker: "Patient", text: `Hi, yes this is ${p.first_name}.` },
      { speaker: "AI", text: `Hi ${p.first_name}! I'm calling because our records show it's been a while since your last mammogram. Regular mammograms are one of the most important things you can do for your breast health. I'd love to help you get scheduled.` },
      { speaker: "Patient", text: "Oh yes, I've been meaning to schedule that. What times do you have?" },
      { speaker: "AI", text: `I have a few openings this week. How about ${slot.time} with ${slot.provider} at ${slot.location}?` },
      { speaker: "Patient", text: "That works for me!" },
      { speaker: "AI", text: `Wonderful! I've got you scheduled for ${slot.time}. You'll receive a confirmation text shortly with all the details. Is there anything else I can help with?` },
      { speaker: "Patient", text: "Thank you so much, goodbye!" },
      { speaker: "AI", text: `Thank you, ${p.first_name}! Take care and we'll see you soon. Goodbye!` },
    ],
  },
  hesitant: {
    weight: 0.25, outcome: "scheduled",
    transcript: (p, slot) => [
      { speaker: "AI", text: `Hello, may I speak with ${p.full_name}? This is Sarah from Women's Health Partners.` },
      { speaker: "Patient", text: "Yes, who is this?" },
      { speaker: "AI", text: `Hi ${p.first_name}, I'm calling from your healthcare provider's office. I wanted to reach out because we noticed you're due for your annual mammogram. It's such an important screening for catching any issues early.` },
      { speaker: "Patient", text: "I don't know... I've been really busy lately." },
      { speaker: "AI", text: "I completely understand \u2014 life gets busy! That's exactly why I'm calling, to make it easy for you. The screening itself only takes about 20 minutes, and catching things early makes all the difference." },
      { speaker: "Patient", text: "Well, I guess it has been a while since my last one..." },
      { speaker: "AI", text: `Absolutely. How about ${slot.time}? It's with ${slot.provider} at ${slot.location} \u2014 very easy to get to.` },
      { speaker: "Patient", text: "Hmm, let me check... okay, I think that could work." },
      { speaker: "AI", text: `I'll get you booked for ${slot.time}. You'll get a text confirmation with all the details. You're doing a great thing for your health!` },
      { speaker: "Patient", text: "Alright, go ahead and book it." },
      { speaker: "AI", text: `Thank you, ${p.first_name}! We look forward to seeing you. Have a great day!` },
    ],
  },
  callback: {
    weight: 0.15, outcome: "callback_requested",
    transcript: (p) => [
      { speaker: "AI", text: `Hello, may I speak with ${p.full_name}? This is Sarah from Women's Health Partners calling about your preventive care.` },
      { speaker: "Patient", text: "Hi, I'm actually in the middle of something." },
      { speaker: "AI", text: "No problem at all! Would it be better if I called you back at a more convenient time?" },
      { speaker: "Patient", text: "Yes, could you call me back tomorrow afternoon?" },
      { speaker: "AI", text: "Absolutely, I'll call you back tomorrow afternoon. Talk to you then!" },
      { speaker: "Patient", text: "Perfect, talk to you then." },
    ],
  },
  voicemail: {
    weight: 0.15, outcome: "voicemail",
    transcript: (p) => [
      { speaker: "System", text: "[Call connected to voicemail]" },
      { speaker: "AI", text: `Hello ${p.full_name}, this is Sarah from Women's Health Partners. I'm calling because you're due for your annual mammogram \u2014 an important screening for your breast health. Please call us back at 555-CARE to schedule at your convenience. We have flexible times available. Thank you and have a great day!` },
      { speaker: "System", text: "[Voicemail recorded. SMS follow-up queued.]" },
    ],
  },
}

const EPDS_PERSONAS = {
  receptive: {
    weight: 0.50, outcome: "scheduled",
    transcript: (p, slot) => [
      { speaker: "AI", text: `Hello, may I speak with ${p.full_name}? This is Maria from Women's Health Partners. I'm calling to check in with you after your recent visit.` },
      { speaker: "Patient", text: `Hi, yes this is ${p.first_name}.` },
      { speaker: "AI", text: `Hi ${p.first_name}. First, congratulations on your pregnancy! I wanted to follow up because during your last visit, your screening indicated you might be going through a tough time. How have you been feeling?` },
      { speaker: "Patient", text: "I've been... honestly, it's been really hard. I'm glad you called." },
      { speaker: "AI", text: "Thank you for sharing that with me. What you're feeling is more common than you might think, and there's no shame in it. We have wonderful behavioral health specialists who work specifically with expectant mothers. Would you be interested in speaking with someone?" },
      { speaker: "Patient", text: "Yes, I know I need to talk to someone. I've been thinking about it." },
      { speaker: "AI", text: `That's wonderful. I have an opening with ${slot.provider} on ${slot.time}. She specializes in perinatal mental health and is really lovely. Would that work for you?` },
      { speaker: "Patient", text: "Yes, I'd like to set something up. Sooner is better." },
      { speaker: "AI", text: `I've booked you with ${slot.provider} for ${slot.time} at ${slot.location}. I'll also text you some resources and a crisis line number, just in case you ever need someone to talk to right away.` },
      { speaker: "Patient", text: "Yes, please send me that information. Thank you." },
      { speaker: "AI", text: `Of course, ${p.first_name}. We'll also check in with you in two weeks to see how things are going. You're not alone in this, and asking for help is a sign of strength. Take care!` },
      { speaker: "Patient", text: "Thank you so much for calling. It means a lot." },
    ],
  },
  reluctant: {
    weight: 0.30, outcome: "scheduled",
    transcript: (p, slot) => [
      { speaker: "AI", text: `Hello, may I speak with ${p.full_name}? This is Maria from Women's Health Partners, calling to check in after your recent visit.` },
      { speaker: "Patient", text: "Yes, hi." },
      { speaker: "AI", text: `Hi ${p.first_name}. I just wanted to see how you've been doing since your last appointment. How are things going?` },
      { speaker: "Patient", text: "I'm fine, really. Just tired." },
      { speaker: "AI", text: "I hear you. Being tired is so normal during pregnancy. Sometimes though, it can be more than just tiredness. Has anything else been weighing on you?" },
      { speaker: "Patient", text: "Well... I guess some days are harder than others." },
      { speaker: "AI", text: "Absolutely. So many new and expectant mothers experience this. In fact, about 1 in 5 women go through similar feelings during pregnancy. That's exactly why we have support available." },
      { speaker: "Patient", text: "Really? Other moms feel this way too?" },
      { speaker: "AI", text: `Yes, it's very common. We have a wonderful specialist, ${slot.provider}, who works specifically with moms going through exactly this. Would you be open to trying one session?` },
      { speaker: "Patient", text: "I... I'm not sure. What would that involve?" },
      { speaker: "AI", text: "It's a confidential one-on-one conversation where you can talk about whatever's on your mind. There's no judgment, and many moms say they feel so much better just having someone to talk to." },
      { speaker: "Patient", text: "Okay. I guess it couldn't hurt to try once." },
      { speaker: "AI", text: `Wonderful! I'll book you for ${slot.time} with ${slot.provider}. I'll send a text with all the details. And I'll check in with you in a couple of weeks to see how you're feeling.` },
      { speaker: "Patient", text: "Alright. Let's do it." },
      { speaker: "AI", text: `You're doing great, ${p.first_name}. Take care!` },
    ],
  },
  declined: {
    weight: 0.20, outcome: "declined",
    transcript: (p) => [
      { speaker: "AI", text: `Hello, may I speak with ${p.full_name}? This is Maria from Women's Health Partners, calling to check in.` },
      { speaker: "Patient", text: "Yes?" },
      { speaker: "AI", text: `Hi ${p.first_name}. I'm just following up from your recent visit to see how you've been feeling.` },
      { speaker: "Patient", text: "I'm fine. I don't need any help." },
      { speaker: "AI", text: "I'm glad to hear that. I just want you to know that if you ever do want to talk to someone, we have wonderful specialists available. No pressure at all." },
      { speaker: "Patient", text: "Look, I appreciate the call but I really don't want to talk about this." },
      { speaker: "AI", text: `Of course, I completely respect that. I'll send you a text with some resources and our direct number, just so you have it if you ever change your mind. Is that okay?` },
      { speaker: "Patient", text: "Thank you, I understand. Maybe later." },
      { speaker: "AI", text: `Thank you, ${p.first_name}. Please don't hesitate to reach out anytime. We're here for you. Take care!` },
      { speaker: "Patient", text: "Okay, I'll keep the number." },
    ],
  },
}

function selectPersona(personas) {
  const names = Object.keys(personas)
  const weights = names.map(n => personas[n].weight)
  const total = weights.reduce((a, b) => a + b, 0)
  let r = Math.random() * total
  for (let i = 0; i < names.length; i++) {
    r -= weights[i]
    if (r <= 0) return names[i]
  }
  return names[names.length - 1]
}

function getSlot(type) {
  const providers = type === "epds" ? BH_PROVIDERS : PROVIDERS
  const provider = pick(providers)
  const days = ["Monday","Tuesday","Wednesday","Thursday","Friday"]
  const hours = ["9:00 AM","10:00 AM","11:00 AM","1:00 PM","2:00 PM","3:00 PM"]
  return { time: `${pick(days)}, February ${rand(10,28)} at ${pick(hours)}`, provider: provider.name, location: provider.location }
}

export function mockSimulateVoiceCall(patientId, callType) {
  const p = getPatients().find(pt => pt.id === patientId)
  if (!p) return { error: "Patient not found" }

  const personas = callType === "epds" ? EPDS_PERSONAS : MAMMO_PERSONAS
  const personaName = selectPersona(personas)
  const persona = personas[personaName]
  const slot = getSlot(callType)
  const transcript = persona.transcript(p, slot)

  return {
    patient_id: p.id,
    patient_name: p.full_name,
    call_type: callType === "epds" ? "epds_followup" : "mammogram_recall",
    persona: personaName,
    outcome: persona.outcome,
    transcript,
    duration_seconds: transcript.length * 9 + rand(5, 20),
    timestamp: new Date().toISOString(),
  }
}

export function mockSubmitEPDS(patientId, score) {
  const p = getPatients().find(pt => pt.id === patientId)
  if (!p) return { error: "Patient not found" }

  const risk = riskLevel(score)
  const triggered = score >= 13
  p.latest_epds_score = score
  p.epds_risk_level = risk

  const result = {
    patient_id: patientId,
    patient_name: p.full_name,
    score,
    risk_level: risk,
    intervention_triggered: triggered,
    actions_taken: [],
  }

  if (triggered) {
    p.intervention_status = "pending_referral"
    result.actions_taken.push("Behavioral health referral initiated")
    result.actions_taken.push("Immediate outreach scheduled")
    result.actions_taken.push("Recall loop activated: 2-week, 1-month, 3-month check-ins")
    if (risk === "critical") {
      result.actions_taken.push("CRITICAL ALERT: Flagged for immediate clinical review")
      result.alert = "Patient scored in CRITICAL range. Immediate safety assessment recommended."
    }
  } else if (risk === "moderate") {
    result.actions_taken.push("Flagged for monitoring at next visit")
    result.actions_taken.push("Educational resources sent via SMS")
  }

  return result
}

export function mockFetchHighRiskEPDS() {
  return getPatients()
    .filter(p => p.is_pregnant && p.latest_epds_score >= 13)
    .sort((a, b) => b.latest_epds_score - a.latest_epds_score)
    .map(p => ({
      patient_id: p.id,
      patient_name: p.full_name,
      age: p.age,
      phone: p.phone,
      epds_score: p.latest_epds_score,
      risk_level: p.epds_risk_level,
      intervention_status: p.intervention_status,
      due_date: p.due_date,
      screening_date: daysAgo(rand(1, 30)),
      referral_made: ["referred","engaged","completed"].includes(p.intervention_status),
    }))
}

export function mockFetchEPDSSummary() {
  const patients = getPatients()
  const pregnant = patients.filter(p => p.is_pregnant)
  const screened = pregnant.filter(p => p.latest_epds_score != null)
  const highRisk = screened.filter(p => p.latest_epds_score >= 13)
  const engaged = highRisk.filter(p => ["engaged","completed"].includes(p.intervention_status))
  const rate = highRisk.length > 0 ? engaged.length / highRisk.length * 100 : 0
  return {
    total_pregnant: pregnant.length,
    screened: screened.length,
    screening_rate: pregnant.length > 0 ? screened.length / pregnant.length * 100 : 0,
    high_risk: highRisk.length,
    high_risk_rate: screened.length > 0 ? highRisk.length / screened.length * 100 : 0,
    engaged_in_care: engaged.length,
    intervention_rate: +rate.toFixed(1),
    gap: highRisk.length - engaged.length,
    gap_percentage: +(100 - rate).toFixed(1),
  }
}
