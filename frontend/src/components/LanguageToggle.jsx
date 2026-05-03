import React from 'react'
import PropTypes from 'prop-types'
import { useLanguage, LANGUAGES } from '../contexts/LanguageContext.jsx'

/**
 * LanguageToggle - Language selector buttons in the navbar.
 */
export default function LanguageToggle() {
  const { language, switchLanguage } = useLanguage()

  return (
    <nav aria-label="Language selection" style={{ display: 'flex', gap: '0.25rem' }}>
      {LANGUAGES.map(lang => (
        <button
          key={lang.code}
          onClick={() => switchLanguage(lang.code)}
          aria-label={`Switch language to ${lang.name}`}
          aria-pressed={language === lang.code}
          style={{
            padding: '0.3rem 0.6rem',
            borderRadius: 6,
            border: language === lang.code
              ? '2px solid var(--amber)'
              : '2px solid transparent',
            background: language === lang.code
              ? 'rgba(245,166,35,0.15)'
              : 'transparent',
            color: language === lang.code ? 'var(--amber)' : 'rgba(255,255,255,0.7)',
            fontSize: '0.78rem',
            fontWeight: language === lang.code ? 600 : 400,
            cursor: 'pointer',
            transition: 'all 0.2s',
            fontFamily: 'var(--font-body)'
          }}
        >
          {lang.label}
        </button>
      ))}
    </nav>
  )
}
