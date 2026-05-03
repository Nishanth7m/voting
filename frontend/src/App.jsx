import React, { useState, useCallback, Suspense, lazy } from 'react'
import { LanguageProvider, useLanguage } from './contexts/LanguageContext.jsx'
import AccessibilityBar from './components/AccessibilityBar.jsx'
import LanguageToggle from './components/LanguageToggle.jsx'
import ElectionTimeline from './components/ElectionTimeline.jsx'
import ChatBot from './components/ChatBot.jsx'
import VoterChecklist from './components/VoterChecklist.jsx'

// Lazy-load heavy components
const PollingLocator = lazy(() => import('./components/PollingLocator.jsx'))

const NAV_SECTIONS = ['Timeline', 'Polling', 'Checklist']

function AppContent() {
  const [activeSection, setActiveSection] = useState('Timeline')
  const [chatMessage, setChatMessage] = useState(null)
  const [chatOpen, setChatOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { language } = useLanguage()

  const handleAskChat = useCallback((message) => {
    setChatMessage(message)
    setChatOpen(true)
  }, [])

  const navigate = useCallback((section) => {
    setActiveSection(section)
    setMobileMenuOpen(false)
    document.getElementById('main-content')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [])

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Accessibility bar */}
      <AccessibilityBar />

      {/* Navbar */}
      <header
        role="banner"
        style={{
          background: 'var(--navy)',
          color: 'white',
          position: 'sticky', top: 0, zIndex: 100,
          boxShadow: '0 2px 12px rgba(0,0,0,0.2)'
        }}
      >
        <div style={{
          maxWidth: 1200, margin: '0 auto',
          padding: '0 1.5rem',
          display: 'flex', alignItems: 'center',
          height: 60, gap: '1.5rem'
        }}>
          {/* Logo */}
          <a
            href="/"
            aria-label="VoteGuide AI - Home"
            style={{
              display: 'flex', alignItems: 'center', gap: '0.6rem',
              textDecoration: 'none', color: 'white', flexShrink: 0
            }}
          >
            <span style={{ fontSize: '1.5rem' }} aria-hidden="true">🗳️</span>
            <span style={{
              fontFamily: 'var(--font-display)',
              fontSize: '1.15rem', fontWeight: 600,
              letterSpacing: '-0.01em'
            }}>VoteGuide AI</span>
          </a>

          {/* Desktop nav */}
          <nav aria-label="Main navigation" style={{
            display: 'flex', gap: '0.25rem', flex: 1,
            '@media (max-width: 640px)': { display: 'none' }
          }}>
            {NAV_SECTIONS.map(section => (
              <button
                key={section}
                onClick={() => navigate(section)}
                aria-current={activeSection === section ? 'page' : undefined}
                style={{
                  padding: '0.4rem 0.9rem',
                  background: activeSection === section
                    ? 'rgba(245,166,35,0.2)' : 'transparent',
                  border: 'none',
                  borderBottom: activeSection === section
                    ? '2px solid var(--amber)' : '2px solid transparent',
                  color: activeSection === section ? 'var(--amber)' : 'rgba(255,255,255,0.75)',
                  fontWeight: activeSection === section ? 600 : 400,
                  cursor: 'pointer',
                  fontFamily: 'var(--font-body)',
                  fontSize: '0.9rem',
                  transition: 'all 0.2s'
                }}
              >
                {section === 'Timeline' ? '📋 ' : section === 'Polling' ? '📍 ' : '✅ '}
                {section}
              </button>
            ))}
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginLeft: 'auto', flexShrink: 0 }}>
            <LanguageToggle />
            {/* Chat toggle */}
            <button
              onClick={() => setChatOpen(o => !o)}
              aria-label={chatOpen ? 'Close AI assistant' : 'Open AI assistant'}
              aria-expanded={chatOpen}
              style={{
                padding: '0.4rem 0.9rem',
                background: chatOpen ? 'var(--amber)' : 'rgba(255,255,255,0.12)',
                border: 'none', borderRadius: 'var(--radius-sm)',
                color: chatOpen ? 'var(--navy)' : 'white',
                fontWeight: 600, cursor: 'pointer',
                fontFamily: 'var(--font-body)', fontSize: '0.85rem',
                transition: 'all 0.2s',
                display: 'flex', alignItems: 'center', gap: '0.4rem'
              }}
            >
              🤖 Ask AI
            </button>
          </div>
        </div>

        {/* Mobile nav */}
        <div style={{
          display: 'none',
          padding: '0 1rem 0.5rem',
          gap: '0.5rem',
          flexWrap: 'wrap'
        }} className="mobile-nav">
          {NAV_SECTIONS.map(section => (
            <button
              key={section}
              onClick={() => navigate(section)}
              style={{
                padding: '0.35rem 0.75rem',
                background: activeSection === section ? 'var(--amber)' : 'rgba(255,255,255,0.1)',
                border: 'none', borderRadius: 99,
                color: activeSection === section ? 'var(--navy)' : 'white',
                cursor: 'pointer', fontSize: '0.85rem',
                fontFamily: 'var(--font-body)'
              }}
            >
              {section}
            </button>
          ))}
        </div>
      </header>

      {/* Hero */}
      <div style={{
        background: 'linear-gradient(135deg, var(--navy) 0%, var(--navy-mid) 60%, #1e4080 100%)',
        color: 'white',
        padding: '3rem 1.5rem 3.5rem',
        position: 'relative', overflow: 'hidden'
      }}>
        {/* Decorative circles */}
        {[1,2,3].map(i => (
          <div key={i} aria-hidden="true" style={{
            position: 'absolute',
            width: i * 120 + 80, height: i * 120 + 80,
            borderRadius: '50%',
            border: '1px solid rgba(245,166,35,0.15)',
            right: -50, top: '50%',
            transform: 'translateY(-50%)',
            pointerEvents: 'none'
          }} />
        ))}

        <div style={{ maxWidth: 700, margin: '0 auto', textAlign: 'center', position: 'relative' }}>
          <p style={{
            fontSize: '0.8rem', fontWeight: 600,
            letterSpacing: '0.15em', textTransform: 'uppercase',
            color: 'var(--amber)', marginBottom: '0.75rem'
          }}>
            Powered by Google Gemini AI
          </p>
          <h1 style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'clamp(2rem, 5vw, 3rem)',
            fontWeight: 600, lineHeight: 1.15,
            marginBottom: '1rem',
            color: 'white'
          }}>
            Understand Your Vote,<br />
            <em style={{ fontStyle: 'italic', color: 'var(--amber-light)' }}>Own Your Democracy</em>
          </h1>
          <p style={{
            fontSize: '1.05rem', opacity: 0.85,
            maxWidth: 520, margin: '0 auto 2rem',
            lineHeight: 1.6
          }}>
            Navigate the entire election process step by step — from voter registration to results certification.
            Get AI-powered answers, find your polling place, and prepare to vote with confidence.
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={() => { navigate('Timeline'); }}
              aria-label="Start learning about elections"
              className="btn btn-secondary"
              style={{ fontSize: '1rem', padding: '0.75rem 1.5rem' }}
            >
              📋 Explore Timeline
            </button>
            <button
              onClick={() => setChatOpen(true)}
              aria-label="Open AI chat assistant"
              className="btn btn-ghost"
              style={{ fontSize: '1rem', padding: '0.75rem 1.5rem', color: 'white', borderColor: 'rgba(255,255,255,0.4)' }}
            >
              🤖 Ask Anything
            </button>
          </div>
        </div>
      </div>

      {/* Main layout */}
      <div style={{
        flex: 1, maxWidth: 1200,
        width: '100%', margin: '0 auto',
        padding: '2rem 1.5rem',
        display: 'grid',
        gridTemplateColumns: chatOpen ? '1fr 380px' : '1fr',
        gap: '1.5rem',
        alignItems: 'start'
      }}>
        {/* Main content */}
        <main id="main-content" tabIndex={-1} aria-label="Main content">
          {/* Section header */}
          <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <h2 style={{
              fontFamily: 'var(--font-display)',
              fontSize: '1.5rem', fontWeight: 600,
              color: 'var(--navy)'
            }}>
              {activeSection === 'Timeline' && '📋 Election Timeline'}
              {activeSection === 'Polling' && '📍 Find Your Polling Place'}
              {activeSection === 'Checklist' && '✅ Voter Preparation Checklist'}
            </h2>
          </div>

          <div className="card" style={{ padding: '1.5rem' }}>
            {activeSection === 'Timeline' && (
              <ElectionTimeline onAskChat={handleAskChat} />
            )}
            {activeSection === 'Polling' && (
              <Suspense fallback={
                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                  Loading map...
                </div>
              }>
                <PollingLocator />
              </Suspense>
            )}
            {activeSection === 'Checklist' && (
              <VoterChecklist onAskChat={handleAskChat} />
            )}
          </div>
        </main>

        {/* Chat sidebar */}
        {chatOpen && (
          <aside
            aria-label="AI chat assistant"
            style={{
              position: 'sticky', top: 70,
              height: 'calc(100vh - 90px)',
              borderRadius: 'var(--radius)',
              border: '1px solid var(--gray-200)',
              overflow: 'hidden',
              boxShadow: 'var(--shadow-lg)',
              display: 'flex', flexDirection: 'column'
            }}
          >
            <ChatBot
              initialMessage={chatMessage}
              onClose={() => { setChatOpen(false); setChatMessage(null) }}
              language={language}
            />
          </aside>
        )}
      </div>

      {/* Footer */}
      <footer style={{
        background: 'var(--navy)', color: 'rgba(255,255,255,0.65)',
        padding: '2rem 1.5rem',
        textAlign: 'center',
        fontSize: '0.85rem'
      }}>
        <p style={{ marginBottom: '0.5rem' }}>
          🗳️ <strong style={{ color: 'white' }}>VoteGuide AI</strong> — Empowering informed citizens
        </p>
        <p>
          Powered by Google Gemini · Maps · Translate · Text-to-Speech · Firebase
        </p>
        <p style={{ marginTop: '0.5rem', fontSize: '0.75rem' }}>
          For official election information, always consult your local election authority.
        </p>
      </footer>
    </div>
  )
}

export default function App() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  )
}
