import React, { useState, useEffect } from 'react'
import { fetchDashboard } from '../api'
import CareGapChart from './CareGapChart'

export default function Dashboard({ onNavigate }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboard().then(d => { setData(d); setLoading(false) })
  }, [])

  if (loading) return <div className="loading"><div className="spinner" />Loading dashboard...</div>
  if (!data) return <div className="loading">Failed to load dashboard</div>

  const { mammogram, annual_exam, epds, outreach, revenue_impact, status_breakdown } = data

  return (
    <div>
      <div className="section-header">
        <div>
          <h2 className="section-title">Executive Dashboard</h2>
          <p style={{ color: 'var(--text-dim)', fontSize: 13, marginTop: 4 }}>
            Real-time care gap analytics for {data.scaled_total.toLocaleString()} patients
          </p>
        </div>
      </div>

      {/* Top KPIs */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Total Active Patients</div>
          <div className="kpi-value">{data.scaled_total.toLocaleString()}</div>
          <div className="kpi-sub">Sample: {data.total_patients} patients</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Mammogram Compliance</div>
          <div className="kpi-value">{mammogram.compliance_rate}%</div>
          <div className="kpi-sub kpi-trend-down">
            {mammogram.scaled_gap.toLocaleString()} patients with care gaps
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Annual Exam Compliance</div>
          <div className="kpi-value">{annual_exam.compliance_rate}%</div>
          <div className="kpi-sub kpi-trend-down">
            {annual_exam.gap} gaps (sample)
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">EPDS Intervention Rate</div>
          <div className="kpi-value">{epds.intervention_rate}%</div>
          <div className="kpi-sub kpi-trend-down">
            {epds.gap} high-risk patients without care
          </div>
        </div>
      </div>

      {/* Revenue Impact */}
      <div className="card revenue-card" style={{ marginBottom: 24 }}>
        <div className="grid-3">
          <div>
            <div className="kpi-label">Projected Annual Revenue</div>
            <div className="revenue-value">
              ${(revenue_impact.projected_annual_revenue / 1000000).toFixed(1)}M
            </div>
            <div className="kpi-sub">
              From closing 50% of mammogram care gaps
            </div>
          </div>
          <div>
            <div className="kpi-label">Projected Bottom Line Impact</div>
            <div className="revenue-value">
              ${(revenue_impact.projected_bottom_line / 1000000).toFixed(1)}M
            </div>
            <div className="kpi-sub">
              At 30% margin on {revenue_impact.projected_closures_50pct.toLocaleString()} patients
            </div>
          </div>
          <div>
            <div className="kpi-label">Revenue Per Patient</div>
            <div className="revenue-value">${revenue_impact.revenue_per_patient}</div>
            <div className="kpi-sub">Avg mammogram + follow-up value</div>
          </div>
        </div>
      </div>

      <div className="grid-2">
        {/* Care Status Funnel */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Mammogram Care Journey</h3>
          </div>
          <div className="funnel">
            <div className="funnel-step">
              <div className="funnel-step-value">{status_breakdown.compliant}</div>
              <div className="funnel-step-label">Compliant</div>
            </div>
            <span className="funnel-arrow">&rarr;</span>
            <div className="funnel-step active">
              <div className="funnel-step-value">{status_breakdown.gap_identified}</div>
              <div className="funnel-step-label">Gap Found</div>
            </div>
            <span className="funnel-arrow">&rarr;</span>
            <div className="funnel-step">
              <div className="funnel-step-value">{status_breakdown.contacted}</div>
              <div className="funnel-step-label">Contacted</div>
            </div>
            <span className="funnel-arrow">&rarr;</span>
            <div className="funnel-step">
              <div className="funnel-step-value">{status_breakdown.scheduled}</div>
              <div className="funnel-step-label">Scheduled</div>
            </div>
            <span className="funnel-arrow">&rarr;</span>
            <div className="funnel-step">
              <div className="funnel-step-value">{status_breakdown.completed}</div>
              <div className="funnel-step-label">Completed</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 16, marginTop: 12 }}>
            <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>
              <span style={{ color: 'var(--warning)' }}>{status_breakdown.outreach_pending}</span> awaiting outreach
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>
              <span style={{ color: 'var(--danger)' }}>{status_breakdown.no_show}</span> no-shows
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>
              <span style={{ color: 'var(--danger)' }}>{status_breakdown.declined}</span> declined
            </div>
          </div>
        </div>

        {/* EPDS Summary */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Perinatal Behavioral Health</h3>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div>
              <div className="kpi-label">Pregnant Patients</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--text-bright)' }}>
                {epds.total_pregnant}
              </div>
            </div>
            <div>
              <div className="kpi-label">Screening Rate</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--text-bright)' }}>
                {epds.screening_rate.toFixed(0)}%
              </div>
            </div>
            <div>
              <div className="kpi-label">High Risk (Score &ge; 13)</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--danger)' }}>
                {epds.high_risk}
              </div>
            </div>
            <div>
              <div className="kpi-label">Engaged in Care</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--success)' }}>
                {epds.engaged_in_care}
              </div>
            </div>
          </div>
          <div style={{ marginTop: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-dim)' }}>
              <span>Intervention Rate</span>
              <span>{epds.intervention_rate}%</span>
            </div>
            <div className="progress-bar">
              <div
                className={`progress-fill ${epds.intervention_rate < 50 ? 'progress-danger' : 'progress-success'}`}
                style={{ width: `${epds.intervention_rate}%` }}
              />
            </div>
            <div className="alert alert-danger" style={{ marginTop: 12 }}>
              <span className="alert-icon">!!</span>
              <div>
                <strong>{epds.gap} patients</strong> scored high-risk but are NOT receiving behavioral health care.
                These are individuals at risk of harming themselves or others.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <CareGapChart data={data} />
    </div>
  )
}
