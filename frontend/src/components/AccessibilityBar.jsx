import React, { useState, useEffect } from 'react'

/**
 * AccessibilityBar - Top sticky bar with accessibility controls.
 * Text size, high contrast, animation toggle.
 */
export default function AccessibilityBar() {
  const [textSize, setTextSize] = useState(
    () => localStorage.getItem('vg_textsize') || 'normal'
  )
  const [highContrast, setHighContrast] = useState(
    () => localStorage.getItem('vg_contrast') === 'true'
  )
  const [noAnims, setNoAnims] = useState(
    () => localStorage.getItem('vg_noanims') === 'true'
  )

  useEffect(() => {
    const body = document.body
    body.classList.remove('text-large', 'text-xlarge')
    if (textSize !== 'normal') body.classList.add(`text-${textSize}`)
    localStorage.setItem('vg_textsize', textSize)
  }, [textSize])

  useEffect(() => {
    document.body.classList.toggle('high-contrast', highContrast)
    localStorage.setItem('vg_contrast', highContrast)
  }, [highContrast])

  useEffect(() => {
    document.body.classList.toggle('no-animations', noAnims)
    localStorage.setItem('vg_noanims', noAnims)
  }, [noAnims])

  const cycleFontSize = () => {
    setTextSize(prev =>
      prev === 'normal' ? 'large' : prev === 'large' ? 'xlarge' : 'normal'
    )
  }

  return (
    <div
      role="region"
      aria-label="Accessibility controls"
      style={{
        background: 'var(--navy)',
        color: 'white',
        padding: '0.4rem 1.5rem',
        display: 'flex',
        alignItems: 'center',
        gap: '1.5rem',
        fontSize: '0.8rem',
        flexWrap: 'wrap'
      }}
    >
      <span style={{ opacity: 0.7, fontWeight: 500 }}>Accessibility:</span>

      <button
        className="btn-icon"
        onClick={cycleFontSize}
        aria-label={`Change text size. Current: ${textSize}`}
        style={{ color: 'white', fontSize: '0.8rem', padding: '0.2rem 0.6rem', borderRadius: 4, border: '1px solid rgba(255,255,255,0.3)' }}
      >
        {textSize === 'normal' ? 'A' : textSize === 'large' ? 'A+' : 'A++'}
        <span className="sr-only"> Text size: {textSize}</span>
      </button>

      <button
        className="btn-icon"
        onClick={() => setHighContrast(h => !h)}
        aria-label={`High contrast: ${highContrast ? 'on' : 'off'}`}
        aria-pressed={highContrast}
        style={{
          color: highContrast ? 'var(--amber)' : 'white',
          fontSize: '0.8rem',
          padding: '0.2rem 0.6rem',
          borderRadius: 4,
          border: '1px solid rgba(255,255,255,0.3)'
        }}
      >
        ◑ Contrast
      </button>

      <button
        className="btn-icon"
        onClick={() => setNoAnims(a => !a)}
        aria-label={`Pause animations: ${noAnims ? 'on' : 'off'}`}
        aria-pressed={noAnims}
        style={{
          color: noAnims ? 'var(--amber)' : 'white',
          fontSize: '0.8rem',
          padding: '0.2rem 0.6rem',
          borderRadius: 4,
          border: '1px solid rgba(255,255,255,0.3)'
        }}
      >
        {noAnims ? '▶' : '⏸'} Motion
      </button>
    </div>
  )
}
