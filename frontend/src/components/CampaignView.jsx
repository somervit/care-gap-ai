import React, { useState, useEffect } from 'react'
import { runCampaign, fetchCampaigns, fetchCareGaps } from '../api'

export default function CampaignView() {
  const [campaigns, setCampaigns] = useState([])
  const [careGaps, setCareGaps] = useState(null)
  const [running, setRunning] = useState(false)
  const [lastResult, setLastResult] = useState(null)
  const [loading, setLoading] = useState(true)

  const loadData = () => {
    setLoading(true)
    Promise.all([fetchCampaigns(), fetchCareGaps()]).then(([c, g]) => {
      setCampaigns(c)
      setCareGaps(g)
      setLoading(false)
    })
  }

  useEffect(loadData, [])

  const handleRunCampaign = async (type) => {
    setRunning(true)
    const result = await runCampaign(type)
    setLastResult(result)
    setRunning(false)
    loadData()
  }

  if (loading) return <div className="loading"><div className="spinner" />Loading campaigns...</div>

  return (
    <div>
      <div className="section-header">
        <div>
          <h2 className="section-title">Recall Campaigns</h2>
          <p style={{ color: 'var(--text-dim)', fontSize: 13, marginTop: 4 }}>
            Launch and manage AI-powered patient recall campaigns
          </p>
        </div>
      </div>

      {/* Care Gap Summary */}
      {careGaps && (
        <div className="kpi-grid" style={{ marginBottom: 24 }}>
          <div className="kpi-card">
            <div className="kpi-label">Mammogram Care Gaps</div>
            <div className="kpi-value" style={{ color: 'var(--danger)' }}>{careGaps.mammogram_gap_count}</div>
            <div className="kpi-sub">Patients overdue for mammogram</div>
            <button
              className="btn btn-primary btn-sm"
              style={{ marginTop: 12 }}
              onClick={() => handleRunCampaign('mammogram_recall')}
              disabled={running}
            >
              {running ? 'Running...' : 'Launch Mammogram Recall'}
            </button>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Annual Exam Care Gaps</div>
            <div className="kpi-value" style={{ color: 'var(--danger)' }}>{careGaps.annual_exam_gap_count}</div>
            <div className="kpi-sub">Patients overdue for annual exam</div>
            <button
              className="btn btn-primary btn-sm"
              style={{ marginTop: 12 }}
              onClick={() => handleRunCampaign('annual_exam_recall')}
              disabled={running}
            >
              {running ? 'Running...' : 'Launch Exam Recall'}
            </button>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Total Gaps</div>
            <div className="kpi-value">{careGaps.total_gaps}</div>
            <div className="kpi-sub">Combined care gaps identified</div>
          </div>
        </div>
      )}

      {/* Last Campaign Result */}
      {lastResult && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="card-header">
            <h3 className="card-title">Campaign Result: {lastResult.campaign_name}</h3>
            <span className="badge badge-success">Just Completed</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 16 }}>
            <div>
              <div className="kpi-label">Patients</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--text-bright)' }}>
                {lastResult.total_patients}
              </div>
            </div>
            <div>
              <div className="kpi-label">Contacted</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--info)' }}>
                {lastResult.contacted}
              </div>
            </div>
            <div>
              <div className="kpi-label">Scheduled</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--success)' }}>
                {lastResult.scheduled}
              </div>
            </div>
            <div>
              <div className="kpi-label">Schedule Rate</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--primary)' }}>
                {lastResult.total_patients > 0 ? (lastResult.scheduled / lastResult.total_patients * 100).toFixed(0) : 0}%
              </div>
            </div>
          </div>

          {/* Results table */}
          <div className="table-wrap" style={{ maxHeight: 300, overflow: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Channel</th>
                  <th>Step</th>
                  <th>Outcome</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {lastResult.results?.slice(0, 20).map((r, i) => (
                  <tr key={i}>
                    <td style={{ fontWeight: 500 }}>{r.patient_name}</td>
                    <td>
                      <span className="badge badge-neutral">
                        {r.channel?.toUpperCase()}
                      </span>
                    </td>
                    <td>{r.step}</td>
                    <td>
                      <span className={`badge ${
                        r.outcome === 'scheduled' ? 'badge-success' :
                        r.outcome === 'answered' ? 'badge-info' :
                        r.outcome === 'declined' ? 'badge-danger' : 'badge-warning'
                      }`}>
                        {r.outcome?.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${
                        r.new_status === 'scheduled' ? 'badge-success' :
                        r.new_status === 'contacted' ? 'badge-info' : 'badge-warning'
                      }`}>
                        {r.new_status?.replace(/_/g, ' ')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Campaign History */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Campaign History</h3>
        </div>
        {campaigns.length > 0 ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Campaign</th>
                  <th>Type</th>
                  <th>Patients</th>
                  <th>Contacted</th>
                  <th>Scheduled</th>
                  <th>Schedule Rate</th>
                  <th>Started</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.map(c => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 500 }}>{c.name}</td>
                    <td>
                      <span className="badge badge-neutral">
                        {c.campaign_type?.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td>{c.total_patients}</td>
                    <td>{c.contacted}</td>
                    <td style={{ color: 'var(--success)', fontWeight: 600 }}>{c.scheduled}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="progress-bar" style={{ width: 60 }}>
                          <div className="progress-fill progress-success" style={{ width: `${c.schedule_rate}%` }} />
                        </div>
                        {c.schedule_rate}%
                      </div>
                    </td>
                    <td style={{ fontSize: 12 }}>{new Date(c.started_at).toLocaleString()}</td>
                    <td>
                      <span className={`badge ${c.status === 'active' ? 'badge-success' : 'badge-neutral'}`}>
                        {c.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-dim)' }}>
            No campaigns run yet. Launch a recall campaign above to get started.
          </div>
        )}
      </div>

      {/* Outreach Cadence Reference */}
      <div className="card" style={{ marginTop: 16 }}>
        <h3 className="card-title" style={{ marginBottom: 16 }}>AI Outreach Cadence</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 8 }}>
          {[
            { day: 'Day 1', channel: 'SMS', desc: 'Initial reminder', color: 'var(--info)' },
            { day: 'Day 3', channel: 'AI Voice', desc: 'AI phone call', color: 'var(--primary)' },
            { day: 'Day 7', channel: 'SMS + Email', desc: 'Follow-up multi-channel', color: 'var(--warning)' },
            { day: 'Day 14', channel: 'AI Voice', desc: 'Second call attempt', color: 'var(--primary)' },
            { day: 'Day 21', channel: 'Human', desc: 'Staff escalation', color: 'var(--danger)' },
            { day: 'Day 30+', channel: 'Recall Loop', desc: 'Re-enter cadence', color: 'var(--text-dim)' },
          ].map(s => (
            <div key={s.day} style={{
              padding: 14,
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-input)',
              borderTop: `3px solid ${s.color}`,
              textAlign: 'center',
            }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: s.color }}>{s.day}</div>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-bright)', marginTop: 4 }}>{s.channel}</div>
              <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 4 }}>{s.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
