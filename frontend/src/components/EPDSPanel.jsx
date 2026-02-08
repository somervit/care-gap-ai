import React, { useState, useEffect } from 'react'
import { submitEPDS, fetchHighRiskEPDS, fetchEPDSSummary, fetchPatients } from '../api'

const QUESTIONS = [
  "I have been able to laugh and see the funny side of things",
  "I have looked forward with enjoyment to things",
  "I have blamed myself unnecessarily when things went wrong",
  "I have been anxious or worried for no good reason",
  "I have felt scared or panicky for no very good reason",
  "Things have been getting on top of me",
  "I have been so unhappy that I have had difficulty sleeping",
  "I have felt sad or miserable",
  "I have been so unhappy that I have been crying",
  "The thought of harming myself has occurred to me",
]

export default function EPDSPanel({ selectedPatient, onPatientSelect }) {
  const [tab, setTab] = useState('overview')
  const [highRisk, setHighRisk] = useState([])
  const [summary, setSummary] = useState(null)
  const [scoreInput, setScoreInput] = useState('')
  const [submitResult, setSubmitResult] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [pregnantPatients, setPregnantPatients] = useState([])

  useEffect(() => {
    fetchHighRiskEPDS().then(setHighRisk)
    fetchEPDSSummary().then(setSummary)
    fetchPatients('epds_high_risk', 50).then(d => setPregnantPatients(d.patients || []))
  }, [])

  const handleSubmitScore = async () => {
    if (!selectedPatient || !scoreInput) return
    setSubmitting(true)
    const result = await submitEPDS(selectedPatient.id, parseInt(scoreInput))
    setSubmitResult(result)
    setSubmitting(false)
    // Refresh data
    fetchHighRiskEPDS().then(setHighRisk)
    fetchEPDSSummary().then(setSummary)
  }

  const riskColor = (level) => {
    const map = { low: 'var(--success)', moderate: 'var(--warning)', high: 'var(--danger)', critical: '#991b1b' }
    return map[level] || 'var(--text-dim)'
  }

  return (
    <div>
      <div className="section-header">
        <div>
          <h2 className="section-title">EPDS Behavioral Health Workflow</h2>
          <p style={{ color: 'var(--text-dim)', fontSize: 13, marginTop: 4 }}>
            Edinburgh Postnatal Depression Scale - screening, intervention & recall management
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className={`filter-btn ${tab === 'overview' ? 'active' : ''}`} onClick={() => setTab('overview')}>
            Overview
          </button>
          <button className={`filter-btn ${tab === 'submit' ? 'active' : ''}`} onClick={() => setTab('submit')}>
            Submit Score
          </button>
          <button className={`filter-btn ${tab === 'high-risk' ? 'active' : ''}`} onClick={() => setTab('high-risk')}>
            High Risk Patients
          </button>
        </div>
      </div>

      {tab === 'overview' && summary && (
        <div>
          {/* Summary Cards */}
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label">Pregnant Patients</div>
              <div className="kpi-value">{summary.total_pregnant}</div>
              <div className="kpi-sub">{summary.screening_rate.toFixed(0)}% screened</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">High Risk (Score &ge; 13)</div>
              <div className="kpi-value" style={{ color: 'var(--danger)' }}>{summary.high_risk}</div>
              <div className="kpi-sub">{summary.high_risk_rate.toFixed(0)}% of screened patients</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Current Intervention Rate</div>
              <div className="kpi-value" style={{ color: summary.intervention_rate < 50 ? 'var(--danger)' : 'var(--success)' }}>
                {summary.intervention_rate}%
              </div>
              <div className="kpi-sub kpi-trend-down">Target: 85%+</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Intervention Gap</div>
              <div className="kpi-value" style={{ color: 'var(--danger)' }}>{summary.gap}</div>
              <div className="kpi-sub">High-risk patients without care</div>
            </div>
          </div>

          {/* How the EPDS Workflow Works */}
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 16 }}>AI-Powered EPDS Workflow</h3>
            <div className="funnel">
              <div className="funnel-step">
                <div className="funnel-step-value">{summary.total_pregnant}</div>
                <div className="funnel-step-label">Pregnant</div>
              </div>
              <span className="funnel-arrow">&rarr;</span>
              <div className="funnel-step">
                <div className="funnel-step-value">{summary.screened}</div>
                <div className="funnel-step-label">Screened</div>
              </div>
              <span className="funnel-arrow">&rarr;</span>
              <div className="funnel-step active">
                <div className="funnel-step-value" style={{ color: 'var(--danger)' }}>{summary.high_risk}</div>
                <div className="funnel-step-label">High Risk</div>
              </div>
              <span className="funnel-arrow">&rarr;</span>
              <div className="funnel-step">
                <div className="funnel-step-value" style={{ color: 'var(--warning)' }}>
                  {summary.high_risk - summary.engaged_in_care}
                </div>
                <div className="funnel-step-label">AI Outreach</div>
              </div>
              <span className="funnel-arrow">&rarr;</span>
              <div className="funnel-step">
                <div className="funnel-step-value" style={{ color: 'var(--success)' }}>{summary.engaged_in_care}</div>
                <div className="funnel-step-label">In Care</div>
              </div>
            </div>

            <div className="alert alert-warning" style={{ marginTop: 16 }}>
              <span className="alert-icon">!!</span>
              <div>
                <strong>Current gap: {summary.gap_percentage}%</strong> of high-risk patients are not receiving behavioral health intervention.
                AI voice outreach can immediately connect these patients to care, with recall loops at 2 weeks, 1 month, and 3 months.
              </div>
            </div>
          </div>

          {/* EPDS Scale Reference */}
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 16 }}>EPDS Score Interpretation</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
              {[
                { range: '0-9', level: 'Low Risk', color: 'var(--success)', action: 'Routine follow-up' },
                { range: '10-12', level: 'Moderate', color: 'var(--warning)', action: 'Monitor at next visit' },
                { range: '13-19', level: 'High Risk', color: 'var(--danger)', action: 'Immediate BH referral' },
                { range: '20-30', level: 'Critical', color: '#991b1b', action: 'Urgent safety assessment' },
              ].map(s => (
                <div key={s.range} style={{
                  padding: 16,
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-input)',
                  borderLeft: `4px solid ${s.color}`,
                }}>
                  <div style={{ fontSize: 20, fontWeight: 700, color: s.color }}>{s.range}</div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-bright)', marginTop: 4 }}>{s.level}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-dim)', marginTop: 4 }}>{s.action}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'submit' && (
        <div className="grid-2">
          {/* Score Submission */}
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 16 }}>Submit EPDS Score</h3>

            {selectedPatient ? (
              <div>
                <div style={{
                  padding: 12,
                  background: 'var(--bg-input)',
                  borderRadius: 'var(--radius-sm)',
                  marginBottom: 16,
                }}>
                  <div style={{ fontWeight: 600, color: 'var(--text-bright)' }}>
                    {selectedPatient.full_name}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>
                    {selectedPatient.is_pregnant ? 'Pregnant' : 'Not currently pregnant'}
                    {selectedPatient.latest_epds_score != null && ` | Previous EPDS: ${selectedPatient.latest_epds_score}`}
                  </div>
                </div>

                <div className="input-group">
                  <label className="input-label">EPDS Total Score (0-30)</label>
                  <input
                    className="input"
                    type="number"
                    min="0"
                    max="30"
                    value={scoreInput}
                    onChange={e => setScoreInput(e.target.value)}
                    placeholder="Enter total score..."
                  />
                </div>

                {scoreInput && parseInt(scoreInput) >= 13 && (
                  <div className="alert alert-danger" style={{ marginBottom: 12 }}>
                    <span className="alert-icon">!!</span>
                    <div>
                      Score &ge; 13 will trigger <strong>immediate behavioral health referral</strong> and
                      activate AI recall loops.
                    </div>
                  </div>
                )}

                <button
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                  onClick={handleSubmitScore}
                  disabled={!scoreInput || submitting}
                >
                  {submitting ? 'Processing...' : 'Submit Score & Trigger Workflow'}
                </button>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-dim)' }}>
                <p>Select a pregnant patient from the Patient Queue first</p>
                <button className="btn btn-outline" style={{ marginTop: 8 }} onClick={() => onPatientSelect(null, 'patients')}>
                  Go to Patient Queue
                </button>
              </div>
            )}
          </div>

          {/* Result Panel */}
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 16 }}>Workflow Result</h3>
            {submitResult ? (
              <div>
                <div className="epds-score-display" style={{
                  background: submitResult.risk_level === 'critical' ? 'rgba(153, 27, 27, 0.15)' :
                             submitResult.risk_level === 'high' ? 'var(--danger-bg)' :
                             submitResult.risk_level === 'moderate' ? 'var(--warning-bg)' : 'var(--success-bg)',
                  border: `1px solid ${riskColor(submitResult.risk_level)}40`,
                }}>
                  <div className={`epds-score-circle score-${submitResult.risk_level}`}>
                    {submitResult.score}
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, color: 'var(--text-bright)', fontSize: 16 }}>
                      {submitResult.risk_level?.toUpperCase()} RISK
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--text-dim)' }}>
                      {submitResult.patient_name}
                    </div>
                  </div>
                </div>

                {submitResult.alert && (
                  <div className="alert alert-danger">
                    <span className="alert-icon">!!</span>
                    <div><strong>{submitResult.alert}</strong></div>
                  </div>
                )}

                {submitResult.actions_taken?.length > 0 && (
                  <div>
                    <div className="kpi-label" style={{ marginBottom: 8 }}>Actions Triggered</div>
                    {submitResult.actions_taken.map((action, i) => (
                      <div key={i} className="alert alert-success" style={{ marginBottom: 8 }}>
                        <span style={{ color: 'var(--success)' }}>&#10003;</span>
                        {action}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-dim)' }}>
                Submit an EPDS score to see the AI workflow in action
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'high-risk' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">High Risk Patients (EPDS &ge; 13)</h3>
            <span className="badge badge-danger">{highRisk.length} patients</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Age</th>
                  <th>EPDS Score</th>
                  <th>Risk Level</th>
                  <th>Intervention Status</th>
                  <th>Due Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {highRisk.map(p => (
                  <tr key={p.patient_id} className="clickable" onClick={() => onPatientSelect(p, 'voice')}>
                    <td style={{ fontWeight: 500, color: 'var(--text-bright)' }}>{p.patient_name}</td>
                    <td>{p.age}</td>
                    <td>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: 36,
                        height: 36,
                        borderRadius: '50%',
                        background: riskColor(p.risk_level),
                        color: 'white',
                        fontWeight: 700,
                        fontSize: 14,
                      }}>
                        {p.epds_score}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${
                        p.risk_level === 'critical' ? 'badge-danger' :
                        p.risk_level === 'high' ? 'badge-danger' : 'badge-warning'
                      }`}>
                        {p.risk_level?.toUpperCase()}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${
                        ['engaged', 'completed', 'referred'].includes(p.intervention_status)
                          ? 'badge-success'
                          : p.intervention_status === 'lost_to_followup'
                          ? 'badge-danger'
                          : 'badge-warning'
                      }`}>
                        {p.intervention_status?.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td style={{ fontSize: 12 }}>
                      {p.due_date ? new Date(p.due_date).toLocaleDateString() : '--'}
                    </td>
                    <td>
                      <button
                        className="btn btn-sm btn-primary"
                        onClick={e => { e.stopPropagation(); onPatientSelect({ id: p.patient_id, ...p }, 'voice') }}
                      >
                        AI Call
                      </button>
                    </td>
                  </tr>
                ))}
                {highRisk.length === 0 && (
                  <tr>
                    <td colSpan="7" style={{ textAlign: 'center', color: 'var(--text-dim)', padding: 40 }}>
                      No high-risk patients found. Submit EPDS scores to populate this list.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
