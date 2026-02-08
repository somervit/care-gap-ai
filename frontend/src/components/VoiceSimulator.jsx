import React, { useState, useEffect, useRef } from 'react'
import { simulateVoiceCall, fetchPatients } from '../api'

export default function VoiceSimulator({ selectedPatient, onSelectPatient }) {
  const [callType, setCallType] = useState('mammogram')
  const [callState, setCallState] = useState('idle') // idle, calling, playing, completed
  const [result, setResult] = useState(null)
  const [visibleLines, setVisibleLines] = useState(0)
  const [quickPatients, setQuickPatients] = useState([])
  const transcriptRef = useRef(null)

  useEffect(() => {
    fetchPatients('care_gap', 10).then(d => setQuickPatients(d.patients || []))
  }, [])

  const startCall = async () => {
    if (!selectedPatient) return
    setCallState('calling')
    setResult(null)
    setVisibleLines(0)

    const data = await simulateVoiceCall(selectedPatient.id, callType)
    setResult(data)
    setCallState('playing')

    // Animate transcript lines appearing
    const lines = data.transcript || []
    for (let i = 0; i < lines.length; i++) {
      await new Promise(r => setTimeout(r, 1200 + Math.random() * 800))
      setVisibleLines(i + 1)
    }
    setCallState('completed')
  }

  useEffect(() => {
    if (transcriptRef.current) {
      transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight
    }
  }, [visibleLines])

  return (
    <div>
      <div className="section-header">
        <div>
          <h2 className="section-title">AI Voice Call Simulator</h2>
          <p style={{ color: 'var(--text-dim)', fontSize: 13, marginTop: 4 }}>
            Simulate AI-powered patient outreach calls in real-time
          </p>
        </div>
      </div>

      <div className="voice-container">
        {/* Left: Controls */}
        <div>
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 16 }}>Call Setup</h3>

            {/* Patient Selection */}
            <div className="input-group">
              <label className="input-label">Selected Patient</label>
              {selectedPatient ? (
                <div style={{
                  padding: '10px 14px',
                  background: 'var(--bg-input)',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--primary)',
                }}>
                  <div style={{ fontWeight: 600, color: 'var(--text-bright)' }}>
                    {selectedPatient.full_name}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-dim)', marginTop: 2 }}>
                    Age {selectedPatient.age} | {selectedPatient.phone}
                  </div>
                  {selectedPatient.is_pregnant && (
                    <span className="badge badge-info" style={{ marginTop: 4 }}>Pregnant</span>
                  )}
                </div>
              ) : (
                <div>
                  <p style={{ fontSize: 13, color: 'var(--text-dim)', marginBottom: 8 }}>
                    Select a patient from the queue or pick one below:
                  </p>
                  {quickPatients.map(p => (
                    <button
                      key={p.id}
                      className="btn btn-sm btn-outline"
                      style={{ margin: '0 4px 4px 0' }}
                      onClick={() => onSelectPatient(p)}
                    >
                      {p.full_name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Call Type */}
            <div className="input-group">
              <label className="input-label">Call Type</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className={`filter-btn ${callType === 'mammogram' ? 'active' : ''}`}
                  onClick={() => setCallType('mammogram')}
                >
                  Mammogram Recall
                </button>
                <button
                  className={`filter-btn ${callType === 'epds' ? 'active' : ''}`}
                  onClick={() => setCallType('epds')}
                >
                  EPDS Follow-up
                </button>
              </div>
            </div>

            {/* Start Button */}
            <button
              className="btn btn-primary"
              style={{ width: '100%', padding: '12px', fontSize: 14, marginTop: 8 }}
              onClick={startCall}
              disabled={!selectedPatient || callState === 'calling' || callState === 'playing'}
            >
              {callState === 'calling' ? 'Connecting...' :
               callState === 'playing' ? 'Call in Progress...' :
               'Start AI Voice Call'}
            </button>
          </div>

          {/* Call Result Summary */}
          {result && callState === 'completed' && (
            <div className="card">
              <h3 className="card-title" style={{ marginBottom: 12 }}>Call Summary</h3>
              <div className="grid-2">
                <div>
                  <div className="kpi-label">Outcome</div>
                  <span className={`badge ${
                    result.outcome === 'scheduled' ? 'badge-success' :
                    result.outcome === 'callback_requested' ? 'badge-info' :
                    result.outcome === 'voicemail' ? 'badge-warning' :
                    result.outcome === 'declined' ? 'badge-danger' : 'badge-neutral'
                  }`}>
                    {result.outcome?.replace('_', ' ').toUpperCase()}
                  </span>
                </div>
                <div>
                  <div className="kpi-label">Duration</div>
                  <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-bright)' }}>
                    {Math.floor(result.duration_seconds / 60)}:{(result.duration_seconds % 60).toString().padStart(2, '0')}
                  </div>
                </div>
                <div>
                  <div className="kpi-label">Call Type</div>
                  <div style={{ fontSize: 13, color: 'var(--text)' }}>
                    {result.call_type === 'mammogram_recall' ? 'Mammogram Recall' : 'EPDS Follow-up'}
                  </div>
                </div>
                <div>
                  <div className="kpi-label">Patient Response</div>
                  <div style={{ fontSize: 13, color: 'var(--text)' }}>
                    {result.persona?.charAt(0).toUpperCase() + result.persona?.slice(1)}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right: Transcript */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {/* Call Status Bar */}
          {callState !== 'idle' && (
            <div className={`call-status ${callState === 'completed' ? 'call-completed' : 'call-active'}`}
                 style={{ borderRadius: 0 }}>
              {callState !== 'completed' && <div className="pulse" />}
              {callState === 'calling' ? 'Connecting call...' :
               callState === 'playing' ? `AI call in progress with ${selectedPatient?.full_name}` :
               `Call completed - ${result?.outcome?.replace('_', ' ')}`}
            </div>
          )}

          <div ref={transcriptRef} className="transcript" style={{
            minHeight: 250,
            border: 'none',
            borderRadius: 0,
          }}>
            {callState === 'idle' && (
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: 250,
                padding: '40px 20px',
                color: 'var(--text-dim)',
              }}>
                <div style={{ fontSize: 48, marginBottom: 16 }}>&#9742;</div>
                <p style={{ fontSize: 14 }}>Select a patient and start a call</p>
                <p style={{ fontSize: 12, marginTop: 4 }}>to see the AI conversation in real-time</p>
              </div>
            )}

            {callState === 'calling' && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: 250,
                padding: '40px 20px',
              }}>
                <div className="spinner" />
                <span style={{ color: 'var(--text-dim)' }}>Dialing {selectedPatient?.phone}...</span>
              </div>
            )}

            {result?.transcript?.slice(0, visibleLines).map((line, i) => (
              <div key={i} className="transcript-line">
                <div className={`transcript-speaker ${
                  line.speaker === 'AI' ? 'speaker-ai' :
                  line.speaker === 'Patient' ? 'speaker-patient' : 'speaker-system'
                }`}>
                  {line.speaker === 'AI' ? 'AI Assistant' :
                   line.speaker === 'Patient' ? selectedPatient?.first_name || 'Patient' :
                   'System'}
                </div>
                <div className="transcript-text">{line.text}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
