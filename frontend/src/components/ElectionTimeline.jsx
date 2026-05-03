import React, { useState, useEffect, useCallback } from 'react'
import axios from 'axios'
import { useLanguage } from '../contexts/LanguageContext.jsx'

/**
 * ElectionTimeline - Interactive 8-stage vertical stepper.
 * Each stage expands to show Gemini AI explanation + TTS audio.
 */
export default function ElectionTimeline({ onAskChat }) {
  const [stages, setStages] = useState([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState(null)
  const [aiExplanations, setAiExplanations] = useState({})
  const [loadingExplanation, setLoadingExplanation] = useState(null)
  const [understood, setUnderstood] = useState(() => {
    try { return JSON.parse(localStorage.getItem('vg_understood') || '[]') }
    catch { return [] }
  })
  const [audioLoading, setAudioLoading] = useState(null)
  const { language } = useLanguage()

  useEffect(() => {
    axios.get('/api/timeline')
      .then(r => setStages(r.data.stages))
      .catch(() => setStages([]))
      .finally(() => setLoading(false))
  }, [])

  const progressPct = stages.length
    ? Math.round((understood.length / stages.length) * 100)
    : 0

  const toggleUnderstood = useCallback((id) => {
    setUnderstood(prev => {
      const next = prev.includes(id)
        ? prev.filter(x => x !== id)
        : [...prev, id]
      localStorage.setItem('vg_understood', JSON.stringify(next))
      return next
    })
  }, [])

  const expandStage = useCallback(async (stage) => {
    const id = stage.id
    if (expanded === id) { setExpanded(null); return }
    setExpanded(id)

    if (aiExplanations[id]) return

    setLoadingExplanation(id)
    try {
      const abortCtrl = new AbortController()
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Explain the "${stage.title}" stage of the election process in simple, friendly language. Include what citizens should do during this stage. Keep it concise (3-4 sentences).`,
          history: [],
          language
        }),
        signal: abortCtrl.signal
      })

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let full = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value, { stream: true })
        for (const line of chunk.split('\n')) {
          if (!line.startsWith('data: ')) continue
          try {
            const p = JSON.parse(line.slice(6))
            if (p.token) {
              full += p.token
              setAiExplanations(prev => ({ ...prev, [id]: full }))
            }
          } catch {}
        }
      }
    } catch {}
    finally { setLoadingExplanation(null) }
  }, [expanded, aiExplanations, language])

  const playTTS = useCallback(async (text, stageId) => {
    setAudioLoading(stageId)
    try {
      const res = await axios.post('/api/tts', { text, language })
      const audio = new Audio(`data:audio/mp3;base64,${res.data.audio}`)
      audio.play()
    } catch {
      alert('Audio unavailable. Please check TTS service configuration.')
    } finally {
      setAudioLoading(null)
    }
  }, [language])

  const STATUS_COLORS = {
    completed: { bg: 'var(--green-light)', border: 'var(--green)', dot: 'var(--green)', label: 'Completed' },
    current:   { bg: '#fff7ed', border: 'var(--amber)', dot: 'var(--amber)', label: 'Current' },
    upcoming:  { bg: 'var(--gray-100)', border: 'var(--gray-300)', dot: 'var(--text-muted)', label: 'Upcoming' },
  }

  if (loading) return (
    <div aria-busy="true" aria-label="Loading timeline" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {[1,2,3,4].map(i => (
        <div key={i} style={{ height: 90, background: 'var(--gray-200)', borderRadius: 'var(--radius)', animation: 'pulse 1.5s infinite' }} />
      ))}
    </div>
  )

  return (
    <section aria-label="Election timeline" style={{ position: 'relative' }}>
      {/* Progress bar */}
      <div style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
          <span style={{ fontWeight: 600, color: 'var(--navy)' }}>Your Understanding</span>
          <span style={{ fontSize: '0.9rem', color: 'var(--green)', fontWeight: 600 }}>
            {understood.length}/{stages.length} stages
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${progressPct}% of election stages understood`}
          style={{
            height: 8, background: 'var(--gray-200)',
            borderRadius: 4, overflow: 'hidden'
          }}
        >
          <div style={{
            height: '100%', width: `${progressPct}%`,
            background: 'linear-gradient(90deg, var(--green), var(--navy-light))',
            transition: 'width 0.6s ease',
            borderRadius: 4
          }} />
        </div>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
          Check off stages as you understand them
        </p>
      </div>

      {/* Timeline */}
      <ol style={{ listStyle: 'none', position: 'relative' }} aria-label="Election stages">
        {/* Vertical line */}
        <div style={{
          position: 'absolute', left: '1.75rem', top: '2rem',
          bottom: '2rem', width: 2,
          background: 'linear-gradient(180deg, var(--green), var(--gray-300))'
        }} aria-hidden="true" />

        {stages.map((stage, idx) => {
          const colors = STATUS_COLORS[stage.status] || STATUS_COLORS.upcoming
          const isExpanded = expanded === stage.id
          const isUnderstood = understood.includes(stage.id)
          const hasExplanation = !!aiExplanations[stage.id]
          const isLoadingThis = loadingExplanation === stage.id
          const delay = idx * 0.06

          return (
            <li
              key={stage.id}
              className="animate-fade-up"
              style={{
                display: 'flex', gap: '1.25rem',
                marginBottom: '1rem',
                animationDelay: `${delay}s`
              }}
            >
              {/* Step dot */}
              <div style={{
                width: '3.5rem', flexShrink: 0,
                display: 'flex', flexDirection: 'column',
                alignItems: 'center', paddingTop: '1rem'
              }}>
                <div
                  aria-hidden="true"
                  style={{
                    width: 36, height: 36,
                    borderRadius: '50%',
                    background: isUnderstood ? 'var(--green)' : colors.dot,
                    border: `3px solid ${isUnderstood ? 'var(--green)' : colors.border}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '1rem', color: 'white',
                    boxShadow: isExpanded ? `0 0 0 4px ${colors.border}40` : 'none',
                    transition: 'all 0.3s',
                    zIndex: 1, position: 'relative'
                  }}
                >
                  {isUnderstood ? '✓' : stage.icon}
                </div>
              </div>

              {/* Card */}
              <article style={{
                flex: 1, background: isExpanded ? colors.bg : 'var(--white)',
                border: `1px solid ${isExpanded ? colors.border : 'var(--gray-200)'}`,
                borderRadius: 'var(--radius)',
                transition: 'all 0.3s',
                overflow: 'hidden'
              }}>
                {/* Header - clickable */}
                <button
                  onClick={() => expandStage(stage)}
                  aria-expanded={isExpanded}
                  aria-controls={`stage-panel-${stage.id}`}
                  style={{
                    width: '100%', background: 'transparent',
                    border: 'none', padding: '1rem 1.25rem',
                    display: 'flex', alignItems: 'center',
                    gap: '0.75rem', cursor: 'pointer', textAlign: 'left'
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{
                      display: 'flex', alignItems: 'center',
                      gap: '0.5rem', flexWrap: 'wrap',
                      marginBottom: '0.2rem'
                    }}>
                      <h3 style={{
                        fontFamily: 'var(--font-display)',
                        fontSize: '1.05rem', fontWeight: 600,
                        color: 'var(--navy)', margin: 0
                      }}>{stage.title}</h3>
                      <span style={{
                        fontSize: '0.7rem', fontWeight: 600,
                        padding: '0.15rem 0.5rem',
                        borderRadius: 99,
                        background: colors.dot,
                        color: 'white',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em'
                      }}>
                        {colors.label}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>
                      🗓 {stage.dateRange}
                    </p>
                  </div>
                  <span
                    aria-hidden="true"
                    style={{
                      fontSize: '1.2rem',
                      color: 'var(--text-muted)',
                      transform: isExpanded ? 'rotate(180deg)' : 'none',
                      transition: 'transform 0.3s'
                    }}
                  >▾</span>
                </button>

                {/* Expanded panel */}
                {isExpanded && (
                  <div
                    id={`stage-panel-${stage.id}`}
                    role="region"
                    aria-label={`Details for ${stage.title}`}
                    style={{ padding: '0 1.25rem 1.25rem' }}
                  >
                    <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem', lineHeight: 1.7 }}>
                      {stage.description}
                    </p>

                    {/* Tips */}
                    <ul style={{ paddingLeft: '1.2rem', marginBottom: '1rem' }}>
                      {stage.tips?.map((tip, i) => (
                        <li key={i} style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>
                          {tip}
                        </li>
                      ))}
                    </ul>

                    {/* AI Explanation */}
                    <div style={{
                      background: 'rgba(255,255,255,0.7)',
                      border: '1px solid var(--gray-200)',
                      borderRadius: 'var(--radius-sm)',
                      padding: '1rem',
                      marginBottom: '1rem'
                    }}>
                      <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--navy-light)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        🤖 VoteGuide AI explains:
                      </p>
                      {isLoadingThis ? (
                        <div style={{ display: 'flex', gap: 6 }} aria-busy="true" aria-label="Loading explanation">
                          {[0,1,2].map(i => (
                            <span key={i} style={{
                              width: 8, height: 8, borderRadius: '50%',
                              background: 'var(--navy-light)',
                              animation: `bounce 1.4s ease-in-out ${i * 0.16}s infinite`
                            }} />
                          ))}
                        </div>
                      ) : (
                        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.7, margin: 0 }}>
                          {aiExplanations[stage.id] || stage.details}
                        </p>
                      )}
                    </div>

                    {/* Actions */}
                    <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
                      <button
                        onClick={() => playTTS(stage.description, stage.id)}
                        disabled={audioLoading === stage.id}
                        aria-label={`Play audio for ${stage.title}`}
                        className="btn btn-ghost"
                        style={{ fontSize: '0.85rem' }}
                      >
                        {audioLoading === stage.id ? '⏳' : '🔊'} Listen
                      </button>

                      <button
                        onClick={() => onAskChat(`Tell me more about the "${stage.title}" stage of the election.`)}
                        aria-label={`Ask chat about ${stage.title}`}
                        className="btn btn-ghost"
                        style={{ fontSize: '0.85rem' }}
                      >
                        💬 Ask AI more
                      </button>

                      <label style={{
                        display: 'flex', alignItems: 'center', gap: '0.5rem',
                        fontSize: '0.85rem', color: 'var(--text-secondary)',
                        cursor: 'pointer', marginLeft: 'auto'
                      }}>
                        <input
                          type="checkbox"
                          checked={isUnderstood}
                          onChange={() => toggleUnderstood(stage.id)}
                          aria-label={`Mark "${stage.title}" as understood`}
                          style={{ width: 16, height: 16, accentColor: 'var(--green)' }}
                        />
                        I understand this step ✓
                      </label>
                    </div>
                  </div>
                )}
              </article>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

ElectionTimeline.propTypes = {
  onAskChat: function(props, propName) {
    if (typeof props[propName] !== 'function') {
      return new Error(`${propName} must be a function`)
    }
  }
}
