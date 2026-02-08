import React, { useState, useEffect } from 'react'
import { fetchPatients } from '../api'

const FILTERS = [
  { id: null, label: 'All Patients' },
  { id: 'care_gap', label: 'Care Gaps' },
  { id: 'mammogram_overdue', label: 'Mammogram Overdue' },
  { id: 'epds_high_risk', label: 'EPDS High Risk' },
  { id: 'outreach_pending', label: 'Outreach Pending' },
]

const STATUS_BADGES = {
  compliant: { class: 'badge-success', label: 'Compliant' },
  gap_identified: { class: 'badge-danger', label: 'Gap' },
  outreach_pending: { class: 'badge-warning', label: 'Outreach Pending' },
  contacted: { class: 'badge-info', label: 'Contacted' },
  scheduled: { class: 'badge-info', label: 'Scheduled' },
  confirmed: { class: 'badge-success', label: 'Confirmed' },
  completed: { class: 'badge-success', label: 'Completed' },
  no_show: { class: 'badge-danger', label: 'No Show' },
  declined: { class: 'badge-neutral', label: 'Declined' },
}

const RISK_BADGES = {
  low: { class: 'badge-success', label: 'Low' },
  moderate: { class: 'badge-warning', label: 'Moderate' },
  high: { class: 'badge-danger', label: 'High' },
  critical: { class: 'badge-danger', label: 'CRITICAL' },
}

export default function PatientQueue({ onPatientSelect, selectedPatient }) {
  const [patients, setPatients] = useState([])
  const [total, setTotal] = useState(0)
  const [filter, setFilter] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    fetchPatients(filter, 100).then(d => {
      setPatients(d.patients || [])
      setTotal(d.total || 0)
      setLoading(false)
    })
  }, [filter])

  return (
    <div>
      <div className="section-header">
        <div>
          <h2 className="section-title">Patient Queue</h2>
          <p style={{ color: 'var(--text-dim)', fontSize: 13, marginTop: 4 }}>
            {total} patients {filter ? `matching "${FILTERS.find(f => f.id === filter)?.label}"` : 'total'}
          </p>
        </div>
      </div>

      <div className="filter-bar">
        {FILTERS.map(f => (
          <button
            key={f.id || 'all'}
            className={`filter-btn ${filter === f.id ? 'active' : ''}`}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner" />Loading patients...</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Age</th>
                  <th>Phone</th>
                  <th>Mammogram</th>
                  <th>Annual Exam</th>
                  <th>EPDS</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {patients.map(p => {
                  const mammoStatus = STATUS_BADGES[p.mammogram_care_status] || STATUS_BADGES.compliant
                  const examStatus = STATUS_BADGES[p.annual_exam_care_status] || STATUS_BADGES.compliant
                  const isSelected = selectedPatient?.id === p.id

                  return (
                    <tr
                      key={p.id}
                      className="clickable"
                      style={isSelected ? { background: 'rgba(99, 102, 241, 0.08)' } : {}}
                      onClick={() => onPatientSelect(p)}
                    >
                      <td>
                        <div style={{ fontWeight: 500, color: 'var(--text-bright)' }}>{p.full_name}</div>
                        {p.is_pregnant && (
                          <span className="badge badge-info" style={{ marginTop: 4, fontSize: 10 }}>
                            Pregnant {p.due_date ? `- Due ${new Date(p.due_date).toLocaleDateString()}` : ''}
                          </span>
                        )}
                      </td>
                      <td>{p.age}</td>
                      <td style={{ fontSize: 12 }}>{p.phone}</td>
                      <td>
                        <span className={`badge ${mammoStatus.class}`}>{mammoStatus.label}</span>
                        {p.last_mammogram && (
                          <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 4 }}>
                            Last: {new Date(p.last_mammogram).toLocaleDateString()}
                          </div>
                        )}
                      </td>
                      <td>
                        <span className={`badge ${examStatus.class}`}>{examStatus.label}</span>
                      </td>
                      <td>
                        {p.latest_epds_score != null ? (
                          <div>
                            <span className={`badge ${(RISK_BADGES[p.epds_risk_level] || RISK_BADGES.low).class}`}>
                              Score: {p.latest_epds_score}
                            </span>
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-dim)', fontSize: 12 }}>--</span>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button
                            className="btn btn-sm btn-outline"
                            onClick={e => { e.stopPropagation(); onPatientSelect(p, 'voice') }}
                          >
                            Call
                          </button>
                          {p.is_pregnant && (
                            <button
                              className="btn btn-sm btn-outline"
                              onClick={e => { e.stopPropagation(); onPatientSelect(p, 'epds') }}
                            >
                              EPDS
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
