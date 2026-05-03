import React, { createContext, useContext, useState, useCallback } from 'react'
import PropTypes from 'prop-types'
import axios from 'axios'

const LanguageContext = createContext(null)

export const LANGUAGES = [
  { code: 'en', label: 'EN', name: 'English' },
  { code: 'hi', label: 'हिं', name: 'Hindi' },
  { code: 'ta', label: 'தமி', name: 'Tamil' },
  { code: 'es', label: 'ES', name: 'Español' },
  { code: 'fr', label: 'FR', name: 'Français' },
]

// Cache translations to avoid repeat API calls
const translationCache = {}

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(
    () => localStorage.getItem('vg_language') || 'en'
  )
  const [translations, setTranslations] = useState({})
  const [isTranslating, setIsTranslating] = useState(false)

  const translateTexts = useCallback(async (texts) => {
    if (language === 'en') return texts

    const cacheKey = `${language}_${texts.join('|')}`
    if (translationCache[cacheKey]) return translationCache[cacheKey]

    try {
      setIsTranslating(true)
      const response = await axios.post('/api/translate', {
        texts,
        targetLanguage: language
      })
      const result = response.data.translations
      translationCache[cacheKey] = result
      return result
    } catch {
      // Graceful fallback
      return texts
    } finally {
      setIsTranslating(false)
    }
  }, [language])

  const switchLanguage = useCallback((code) => {
    setLanguage(code)
    setTranslations({})
    localStorage.setItem('vg_language', code)
  }, [])

  return (
    <LanguageContext.Provider value={{
      language,
      switchLanguage,
      translateTexts,
      isTranslating,
      translations
    }}>
      {children}
    </LanguageContext.Provider>
  )
}

LanguageProvider.propTypes = {
  children: PropTypes.node.isRequired
}

export const useLanguage = () => {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider')
  return ctx
}
