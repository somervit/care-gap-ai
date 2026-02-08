import React, { useState } from 'react'
import Dashboard from './components/Dashboard'
import PatientQueue from './components/PatientQueue'
import VoiceSimulator from './components/VoiceSimulator'
import EPDSPanel from './components/EPDSPanel'
import CampaignView from './components/CampaignView'
import './styles.css'

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: '\u2726' },
  { id: 'patients', label: 'Patient Queue', icon: '\u2630' },
  { id: 'voice', label: 'Voice AI', icon: '\u260E' },
  { id: 'epds', label: 'EPDS Workflow', icon: '\u2665' },
  { id: 'campaigns', label: 'Campaigns', icon: '\u21BB' },
]

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [selectedPatient, setSelectedPatient] = useState(null)

  const handlePatientSelect = (patient, targetTab) => {
    setSelectedPatient(patient)
    if (targetTab) setActiveTab(targetTab)
  }

  return (
    <div className="app">
      <header className="header">
        <div className="header-top">
          <div className="header-left">
            <div className="logo">
              <span className="logo-icon">+</span>
              <div>
                <h1>CareGap AI</h1>
                <p className="tagline">Intelligent Patient Care Management</p>
              </div>
            </div>
          </div>
        </div>
        <nav className="nav">
          {TABS.map(tab => (
            <button
              key={tab.id}
              className={`nav-tab ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <span className="tab-icon">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="main">
        {activeTab === 'dashboard' && <Dashboard onNavigate={handlePatientSelect} />}
        {activeTab === 'patients' && (
          <PatientQueue
            onPatientSelect={handlePatientSelect}
            selectedPatient={selectedPatient}
          />
        )}
        {activeTab === 'voice' && (
          <VoiceSimulator
            selectedPatient={selectedPatient}
            onSelectPatient={() => setActiveTab('patients')}
          />
        )}
        {activeTab === 'epds' && (
          <EPDSPanel
            selectedPatient={selectedPatient}
            onPatientSelect={handlePatientSelect}
          />
        )}
        {activeTab === 'campaigns' && <CampaignView />}
      </main>
    </div>
  )
}
