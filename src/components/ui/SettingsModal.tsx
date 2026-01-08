'use client'

import { useState, useEffect } from 'react'
import { useCalendarStore, type Theme } from '@/store/calendar'

interface SettingsModalProps {
  isOpen: boolean
  onClose: () => void
}

export function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const { llmSettings, setLLMSettings, theme, setTheme } = useCalendarStore()

  const [apiKey, setApiKey] = useState(llmSettings?.apiKey || '')
  const [showApiKey, setShowApiKey] = useState(false)
  const [isTesting, setIsTesting] = useState(false)
  const [testResult, setTestResult] = useState<'success' | 'error' | null>(null)

  // Update form when settings change
  useEffect(() => {
    if (llmSettings) {
      setApiKey(llmSettings.apiKey)
    }
  }, [llmSettings])

  const handleSave = () => {
    if (apiKey.trim()) {
      setLLMSettings({
        provider: 'groq',
        apiKey: apiKey.trim(),
        model: 'llama-3.3-70b-versatile',
      })
    } else {
      setLLMSettings(null)
    }
    onClose()
  }

  const handleTest = async () => {
    if (!apiKey.trim()) return

    setIsTesting(true)
    setTestResult(null)

    try {
      const response = await fetch('/api/llm/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: 'Meeting tomorrow at 2pm',
          provider: 'groq',
          apiKey: apiKey.trim(),
          model: 'llama-3.3-70b-versatile',
        }),
      })

      if (response.ok) {
        setTestResult('success')
      } else {
        const data = await response.json().catch(() => ({}))
        console.error('Test failed:', data)
        setTestResult('error')
      }
    } catch (err) {
      console.error('Test error:', err)
      setTestResult('error')
    } finally {
      setIsTesting(false)
    }
  }

  const handleClear = () => {
    setLLMSettings(null)
    setApiKey('')
    setTestResult(null)
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-[var(--bg-primary)] border border-[var(--border)] rounded-sm shadow-xl w-full max-w-md">
        {/* Header */}
        <div className="border-b border-[var(--border)] px-4 py-3 flex items-center justify-between">
          <h2 className="text-lg font-medium">Settings</h2>
          <button
            onClick={onClose}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] text-xl leading-none"
          >
            x
          </button>
        </div>

        <div className="p-4 space-y-6">
          {/* Theme */}
          <div>
            <h3 className="text-sm font-medium mb-2">Theme</h3>
            <div className="flex gap-2">
              {(['light', 'dark', 'system'] as Theme[]).map((t) => (
                <button
                  key={t}
                  onClick={() => setTheme(t)}
                  className={`flex-1 px-3 py-2 text-sm rounded-sm border transition-colors ${
                    theme === t
                      ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                      : 'bg-[var(--bg-secondary)] border-[var(--border)] hover:bg-[var(--bg-tertiary)]'
                  }`}
                >
                  {t === 'light' && 'Light'}
                  {t === 'dark' && 'Dark'}
                  {t === 'system' && 'Auto'}
                </button>
              ))}
            </div>
          </div>

          {/* LLM Configuration */}
          <div>
            <h3 className="text-sm font-medium mb-2">AI Assistant (Groq)</h3>
            <p className="text-xs text-[var(--text-muted)] mb-3">
              Get a free API key from{' '}
              <a
                href="https://console.groq.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--accent)] hover:underline"
              >
                console.groq.com
              </a>
            </p>

            {/* API Key */}
            <div className="mb-3">
              <label className="block text-xs text-[var(--text-muted)] mb-1">
                Groq API Key
              </label>
              <div className="relative">
                <input
                  type={showApiKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => {
                    setApiKey(e.target.value)
                    setTestResult(null)
                  }}
                  placeholder="gsk_..."
                  className="w-full px-2 py-1.5 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-sm pr-16"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKey(!showApiKey)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  {showApiKey ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            {/* Test connection */}
            <div className="flex items-center gap-2">
              <button
                onClick={handleTest}
                disabled={!apiKey.trim() || isTesting}
                className="px-3 py-1.5 text-sm bg-[var(--bg-tertiary)] border border-[var(--border)] rounded-sm hover:bg-[var(--bg-secondary)] disabled:opacity-50"
              >
                {isTesting ? 'Testing...' : 'Test Connection'}
              </button>
              {testResult === 'success' && (
                <span className="text-sm text-green-600">Connected!</span>
              )}
              {testResult === 'error' && (
                <span className="text-sm text-red-600">Failed - check key</span>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between pt-4 border-t border-[var(--border)]">
            <button
              onClick={handleClear}
              className="px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 rounded-sm"
            >
              Clear API Key
            </button>
            <div className="flex items-center gap-2">
              <button
                onClick={onClose}
                className="px-4 py-1.5 text-sm bg-[var(--bg-tertiary)] border border-[var(--border)] rounded-sm hover:bg-[var(--bg-secondary)]"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="px-4 py-1.5 text-sm text-white bg-[var(--accent)] rounded-sm hover:bg-[var(--accent-dark)]"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
