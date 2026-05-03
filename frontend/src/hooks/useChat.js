import { useState, useCallback, useRef } from 'react'

/**
 * Custom hook managing chat state and Gemini streaming.
 * Handles message history, SSE streaming, and session persistence.
 */
export function useChat(language) {
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'model',
      content: "Hello! I'm VoteGuide AI 🗳️ — your guide to the democratic process. Ask me anything about voter registration, election timelines, polling locations, or how elections work!",
      timestamp: new Date().toISOString()
    }
  ])
  const [isStreaming, setIsStreaming] = useState(false)
  const [error, setError] = useState(null)
  const abortRef = useRef(null)

  const sendMessage = useCallback(async (userMessage) => {
    if (!userMessage.trim() || isStreaming) return

    // Cancel any in-flight request
    if (abortRef.current) abortRef.current.abort()
    abortRef.current = new AbortController()

    const userEntry = {
      id: `user_${Date.now()}`,
      role: 'user',
      content: userMessage,
      timestamp: new Date().toISOString()
    }

    const aiEntry = {
      id: `ai_${Date.now()}`,
      role: 'model',
      content: '',
      timestamp: new Date().toISOString(),
      streaming: true
    }

    setMessages(prev => [...prev, userEntry, aiEntry])
    setIsStreaming(true)
    setError(null)

    // Build history (exclude welcome message and current)
    const history = messages
      .filter(m => m.id !== 'welcome')
      .slice(-20)
      .map(m => ({ role: m.role, content: m.content }))

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMessage, history, language }),
        signal: abortRef.current.signal
      })

      if (!response.ok) {
        const err = await response.json().catch(() => ({ error: 'Request failed' }))
        throw new Error(err.error || 'Request failed')
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let fullContent = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value, { stream: true })
        const lines = chunk.split('\n')

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          try {
            const parsed = JSON.parse(line.slice(6))
            if (parsed.error) throw new Error(parsed.error)
            if (parsed.token) {
              fullContent += parsed.token
              setMessages(prev => prev.map(m =>
                m.id === aiEntry.id
                  ? { ...m, content: fullContent }
                  : m
              ))
            }
            if (parsed.done) break
          } catch (parseErr) {
            if (parseErr.message !== 'Unexpected end of JSON input') throw parseErr
          }
        }
      }

      // Mark streaming complete
      setMessages(prev => prev.map(m =>
        m.id === aiEntry.id ? { ...m, streaming: false } : m
      ))

    } catch (err) {
      if (err.name === 'AbortError') return
      setError('Could not reach the assistant. Please try again.')
      setMessages(prev => prev.map(m =>
        m.id === aiEntry.id
          ? { ...m, content: '⚠️ Unable to get a response. Please try again.', streaming: false }
          : m
      ))
    } finally {
      setIsStreaming(false)
    }
  }, [messages, isStreaming, language])

  const clearChat = useCallback(() => {
    setMessages([{
      id: 'welcome',
      role: 'model',
      content: "Hello! I'm VoteGuide AI 🗳️ — your guide to the democratic process. Ask me anything!",
      timestamp: new Date().toISOString()
    }])
    setError(null)
  }, [])

  return { messages, isStreaming, error, sendMessage, clearChat }
}
