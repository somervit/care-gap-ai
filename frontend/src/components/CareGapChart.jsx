import React from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts'

const COLORS = {
  compliant: '#22c55e',
  gap_identified: '#ef4444',
  outreach_pending: '#f59e0b',
  contacted: '#3b82f6',
  scheduled: '#6366f1',
  completed: '#22c55e',
  no_show: '#ef4444',
  declined: '#6b7280',
}

export default function CareGapChart({ data }) {
  if (!data) return null

  const { status_breakdown, mammogram, epds } = data

  const funnelData = [
    { name: 'Compliant', value: status_breakdown.compliant, fill: COLORS.compliant },
    { name: 'Gap Found', value: status_breakdown.gap_identified, fill: COLORS.gap_identified },
    { name: 'Outreach Pending', value: status_breakdown.outreach_pending, fill: COLORS.outreach_pending },
    { name: 'Contacted', value: status_breakdown.contacted, fill: COLORS.contacted },
    { name: 'Scheduled', value: status_breakdown.scheduled, fill: COLORS.scheduled },
    { name: 'Completed', value: status_breakdown.completed, fill: COLORS.completed },
    { name: 'No Show', value: status_breakdown.no_show, fill: COLORS.no_show },
    { name: 'Declined', value: status_breakdown.declined, fill: COLORS.declined },
  ].filter(d => d.value > 0)

  const pieData = [
    { name: 'Compliant', value: mammogram.compliant },
    { name: 'Care Gap', value: mammogram.gap },
    { name: 'Scheduled', value: mammogram.scheduled },
  ]

  const PIE_COLORS = ['#22c55e', '#ef4444', '#6366f1']

  // Projected improvement data
  const projectionData = [
    { label: 'Current', gap: mammogram.gap, compliant: mammogram.compliant, scheduled: mammogram.scheduled },
    {
      label: 'With AI (30 days)',
      gap: Math.round(mammogram.gap * 0.7),
      compliant: mammogram.compliant,
      scheduled: Math.round(mammogram.gap * 0.3),
    },
    {
      label: 'With AI (90 days)',
      gap: Math.round(mammogram.gap * 0.5),
      compliant: mammogram.compliant + Math.round(mammogram.gap * 0.2),
      scheduled: Math.round(mammogram.gap * 0.3),
    },
    {
      label: 'With AI (6 months)',
      gap: Math.round(mammogram.gap * 0.35),
      compliant: mammogram.compliant + Math.round(mammogram.gap * 0.4),
      scheduled: Math.round(mammogram.gap * 0.25),
    },
  ]

  return (
    <div className="grid-2" style={{ marginTop: 16 }}>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Patient Status Distribution</h3>
        </div>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={funnelData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#2a2e3d" />
            <XAxis dataKey="name" tick={{ fill: '#8b8fa3', fontSize: 11 }} angle={-30} textAnchor="end" height={60} />
            <YAxis tick={{ fill: '#8b8fa3', fontSize: 11 }} />
            <Tooltip
              contentStyle={{ background: '#1a1d27', border: '1px solid #2a2e3d', borderRadius: 8 }}
              labelStyle={{ color: '#e4e6ed' }}
            />
            <Bar dataKey="value" radius={[4, 4, 0, 0]}>
              {funnelData.map((entry, i) => (
                <Cell key={i} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Projected Gap Closure with AI</h3>
        </div>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={projectionData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#2a2e3d" />
            <XAxis dataKey="label" tick={{ fill: '#8b8fa3', fontSize: 11 }} />
            <YAxis tick={{ fill: '#8b8fa3', fontSize: 11 }} />
            <Tooltip
              contentStyle={{ background: '#1a1d27', border: '1px solid #2a2e3d', borderRadius: 8 }}
              labelStyle={{ color: '#e4e6ed' }}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="compliant" name="Compliant" fill="#22c55e" stackId="a" radius={[0, 0, 0, 0]} />
            <Bar dataKey="scheduled" name="Scheduled" fill="#6366f1" stackId="a" radius={[0, 0, 0, 0]} />
            <Bar dataKey="gap" name="Care Gap" fill="#ef4444" stackId="a" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
