import React, { useState, useRef, useEffect } from 'react'
import PropTypes from 'prop-types'
import { useChat } from '../hooks/useChat.js'
import { useLanguage } from '../contexts/LanguageContext.jsx'

const QUICK_CHIPS = [
  "How do I register to vote?",
  "What ID do I need to vote?",
  "What is early voting?",
  "How are votes counted?",
  "Can I vote by mail?",
  "What if I miss the deadline?",
]

/**
 * ChatBot - Streaming Gemini AI chat panel for election Q&A.
 */
export default function ChatBot({ initialMessage, onClose }) {
  const { language } = useLanguage()
  const { messages, isStreaming, error, sendMessage } = useChat(language)
  const [input, setInput] = useState('')
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Trigger initial message from timeline
  useEffect(() => {
    if (initialMessage) {
      sendMessage(initialMessage)
      inputRef.current?.focus()
    }
  }, [initialMessage]) // eslint-disable-line

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!input.trim() || isStreaming) return
    sendMessage(input.trim())
    setInput('')
  }

  const handleChip = (text) => {
    if (isStreaming) return
    sendMessage(text)
  }

  const copyMessage = (content) => {
    navigator.clipboard.writeText(content).catch(() => {})
  }

  return (
    <aside
      aria-label="VoteGuide AI Chat Assistant"
      style={{
        display: 'flex', flexDirection: 'column',
        height: '100%', background: 'var(--white)'
      }}
    >
      {/* Header */}
      <header style={{
        padding: '1rem 1.25rem',
        borderBottom: '1px solid var(--gray-200)',
        background: 'var(--navy)',
        color: 'white',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        flexShrink: 0
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            width: 36, height: 36, borderRadius: '50%',
            background: 'var(--amber)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '1.2rem'
          }} aria-hidden="true">🗳️</div>
          <div>
            <p style={{ fontWeight: 600, fontSize: '0.95rem', margin: 0 }}>VoteGuide AI</p>
            <p style={{ fontSize: '0.75rem', opacity: 0.7, margin: 0 }}>
              {isStreaming ? 'Typing...' : 'Ready to help'}
            </p>
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            aria-label="Close chat"
            style={{
              background: 'transparent', border: 'none',
              color: 'rgba(255,255,255,0.7)', fontSize: '1.3rem',
              cursor: 'pointer', padding: '0.25rem'
            }}
          >✕</button>
        )}
      </header>

      {/* Messages */}
      <div
        role="log"
        aria-live="polite"
        aria-label="Chat messages"
        aria-atomic="false"
        style={{
          flex: 1, overflowY: 'auto',
          padding: '1rem', display: 'flex',
          flexDirection: 'column', gap: '0.75rem'
        }}
      >
        {messages.map((msg) => (
          <article
            key={msg.id}
            className={msg.role === 'user' ? '' : 'animate-fade-up'}
            style={{
              display: 'flex',
              justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
            }}
          >
            {msg.role === 'model' && (
              <div style={{
                width: 28, height: 28, borderRadius: '50%',
                background: 'var(--amber)', flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '0.9rem', marginRight: '0.5rem', marginTop: '0.2rem'
              }} aria-hidden="true">🗳</div>
            )}
            <div style={{ maxWidth: '80%' }}>
              <div style={{
                padding: '0.65rem 1rem',
                borderRadius: msg.role === 'user'
                  ? '16px 16px 4px 16px'
                  : '4px 16px 16px 16px',
                background: msg.role === 'user'
                  ? 'var(--navy)'
                  : 'var(--gray-100)',
                color: msg.role === 'user' ? 'white' : 'var(--text-primary)',
                fontSize: '0.9rem', lineHeight: 1.6,
                whiteSpace: 'pre-wrap', wordBreak: 'break-word'
              }}>
                {msg.content}
                {msg.streaming && (
                  <span aria-hidden="true" style={{
                    display: 'inline-block', width: 8, height: 14,
                    background: 'var(--navy-light)',
                    marginLeft: 4, borderRadius: 2,
                    animation: 'pulse 1s infinite'
                  }} />
                )}
              </div>
              {/* Actions for AI messages */}
              {msg.role === 'model' && !msg.streaming && msg.content.length > 20 && (
                <button
                  onClick={() => copyMessage(msg.content)}
                  aria-label="Copy message to clipboard"
                  style={{
                    background: 'none', border: 'none',
                    fontSize: '0.7rem', color: 'var(--text-muted)',
                    cursor: 'pointer', padding: '0.2rem 0.4rem',
                    marginTop: '0.25rem'
                  }}
                >
                  📋 Copy
                </button>
              )}
            </div>
          </article>
        ))}

        {/* Typing indicator */}
        {isStreaming && messages[messages.length - 1]?.role !== 'model' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }} aria-busy="true" aria-label="AI is responding">
            <div style={{
              width: 28, height: 28, borderRadius: '50%',
              background: 'var(--amber)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '0.9rem'
            }} aria-hidden="true">🗳</div>
            <div style={{ display: 'flex', gap: 5, padding: '0.6rem 0.8rem', background: 'var(--gray-100)', borderRadius: '4px 16px 16px 16px' }}>
              {[0, 1, 2].map(i => (
                <span key={i} style={{
                  width: 7, height: 7, borderRadius: '50%',
                  background: 'var(--navy-light)',
                  animation: `bounce 1.4s ease-in-out ${i * 0.16}s infinite`
                }} />
              ))}
            </div>
          </div>
        )}

        {error && (
          <div role="alert" style={{
            padding: '0.6rem 0.9rem', borderRadius: 8,
            background: '#fff5f5', border: '1px solid #fed7d7',
            color: 'var(--red)', fontSize: '0.85rem'
          }}>
            {error}
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick chips */}
      {messages.length <= 2 && (
        <div style={{
          padding: '0.5rem 1rem',
          display: 'flex', gap: '0.4rem',
          flexWrap: 'wrap',
          borderTop: '1px solid var(--gray-100)'
        }} aria-label="Suggested questions">
          {QUICK_CHIPS.map(chip => (
            <button
              key={chip}
              onClick={() => handleChip(chip)}
              disabled={isStreaming}
              aria-label={`Ask: ${chip}`}
              style={{
                padding: '0.35rem 0.75rem',
                border: '1px solid var(--gray-300)',
                borderRadius: 99,
                background: 'transparent',
                fontSize: '0.78rem',
                color: 'var(--navy-light)',
                cursor: 'pointer',
                transition: 'all 0.2s',
                fontFamily: 'var(--font-body)'
              }}
            >
              {chip}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        style={{
          padding: '0.75rem 1rem',
          borderTop: '1px solid var(--gray-200)',
          display: 'flex', gap: '0.5rem',
          flexShrink: 0
        }}
        aria-label="Chat input form"
      >
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Ask about elections..."
          disabled={isStreaming}
          aria-label="Your message"
          maxLength={2000}
          style={{
            flex: 1, padding: '0.65rem 1rem',
            border: '1px solid var(--gray-300)',
            borderRadius: 99,
            fontSize: '0.9rem',
            fontFamily: 'var(--font-body)',
            outline: 'none',
            background: 'var(--gray-100)',
            transition: 'border-color 0.2s'
          }}
          onFocus={e => e.target.style.borderColor = 'var(--navy-light)'}
          onBlur={e => e.target.style.borderColor = 'var(--gray-300)'}
        />
        <button
          type="submit"
          disabled={!input.trim() || isStreaming}
          aria-label="Send message"
          style={{
            width: 40, height: 40, borderRadius: '50%',
            background: input.trim() && !isStreaming ? 'var(--navy)' : 'var(--gray-300)',
            border: 'none',
            color: 'white', fontSize: '1rem',
            cursor: input.trim() && !isStreaming ? 'pointer' : 'not-allowed',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'background 0.2s',
            flexShrink: 0
          }}
        >
          {isStreaming ? (
            <span style={{ width: 16, height: 16, border: '2px solid white', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.6s linear infinite', display: 'block' }} />
          ) : '▶'}
        </button>
      </form>
    </aside>
  )
}

ChatBot.propTypes = {
  initialMessage: PropTypes.string,
  onClose: PropTypes.func
}

ChatBot.defaultProps = {
  initialMessage: null,
  onClose: null
}
