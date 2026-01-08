'use client'

import { useState } from 'react'
import { useCalendarStore } from '@/store/calendar'
import type { Roundup } from '@/types'

export function RoundupSection() {
  const {
    llmSettings,
    keyDates,
    activeFocusId,
    focuses,
    latestRoundup,
    setLatestRoundup,
  } = useCalendarStore()

  const [isGenerating, setIsGenerating] = useState(false)
  const [selectedType, setSelectedType] = useState<'daily' | 'weekly' | 'monthly'>('daily')
  const [error, setError] = useState<string | null>(null)

  const activeFocus = focuses.find((f) => f.id === activeFocusId)

  const generateRoundup = async (type: 'daily' | 'weekly' | 'monthly') => {
    if (!llmSettings) return

    setIsGenerating(true)
    setError(null)

    try {
      const response = await fetch('/api/llm/roundup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          provider: llmSettings.provider,
          apiKey: llmSettings.apiKey,
          model: llmSettings.model,
          keyDates: keyDates.map((kd) => ({
            title: kd.title,
            date: kd.date,
            type: kd.type,
          })),
          activeFocus: activeFocus?.title || null,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to generate roundup')
      }

      const data = await response.json()
      setLatestRoundup(data.roundup)
    } catch (err) {
      console.error('Roundup error:', err)
      setError('Failed to generate roundup')
    } finally {
      setIsGenerating(false)
    }
  }

  if (!llmSettings) {
    return null
  }

  return (
    <div className="border-t border-[var(--border)]">
      {/* Header */}
      <div className="p-3">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-[var(--text-secondary)] mb-2">
          Schedule Roundup
        </h3>

        {/* Type selector */}
        <div className="flex gap-1 mb-2">
          {(['daily', 'weekly', 'monthly'] as const).map((type) => (
            <button
              key={type}
              onClick={() => setSelectedType(type)}
              className={`px-2 py-1 text-xs rounded-sm transition-colors ${
                selectedType === type
                  ? 'bg-[var(--accent)] text-white'
                  : 'bg-[var(--bg-tertiary)] text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]'
              }`}
            >
              {type.charAt(0).toUpperCase() + type.slice(1)}
            </button>
          ))}
        </div>

        {/* Generate button */}
        <button
          onClick={() => generateRoundup(selectedType)}
          disabled={isGenerating}
          className="w-full px-3 py-1.5 text-sm bg-[var(--accent)] text-white rounded-sm hover:bg-[var(--accent-dark)] disabled:opacity-50 transition-colors"
        >
          {isGenerating ? 'Generating...' : `Generate ${selectedType} roundup`}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="px-3 pb-2">
          <p className="text-xs text-red-600">{error}</p>
        </div>
      )}

      {/* Roundup content */}
      {latestRoundup && (
        <div className="px-3 pb-3">
          <div className="p-3 bg-[var(--bg-secondary)] rounded-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium uppercase text-[var(--text-muted)]">
                {latestRoundup.type} summary
              </span>
              <span className="text-[10px] text-[var(--text-muted)]">
                {new Date(latestRoundup.generatedAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>

            {/* Summary */}
            <p className="text-sm text-[var(--text-primary)] mb-3">
              {latestRoundup.content.summary}
            </p>

            {/* Stats */}
            <div className="flex gap-4 mb-3 text-xs">
              <div>
                <span className="text-[var(--text-muted)]">Events:</span>{' '}
                <span className="font-mono font-medium">{latestRoundup.content.eventCount}</span>
              </div>
              <div>
                <span className="text-[var(--text-muted)]">Hours:</span>{' '}
                <span className="font-mono font-medium">{latestRoundup.content.busyHours}h</span>
              </div>
            </div>

            {/* Key dates */}
            {latestRoundup.content.keyDates.length > 0 && (
              <div className="mb-3">
                <h4 className="text-xs font-medium text-[var(--text-muted)] mb-1">
                  Upcoming:
                </h4>
                <ul className="space-y-0.5">
                  {latestRoundup.content.keyDates.slice(0, 3).map((kd, i) => (
                    <li key={i} className="text-xs">
                      <span className="font-medium">{kd.title}</span>
                      <span className="text-[var(--text-muted)]">
                        {' '}
                        - {kd.daysUntil === 0 ? 'Today!' : `${kd.daysUntil} days`}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Focus suggestion */}
            {latestRoundup.content.focusSuggestion && (
              <div className="mb-3 p-2 bg-[var(--accent-light)] rounded-sm">
                <h4 className="text-xs font-medium text-[var(--accent-dark)] mb-0.5">
                  Focus suggestion:
                </h4>
                <p className="text-xs text-[var(--accent-dark)]">
                  {latestRoundup.content.focusSuggestion}
                </p>
              </div>
            )}

            {/* Warnings */}
            {latestRoundup.content.warnings && latestRoundup.content.warnings.length > 0 && (
              <div className="space-y-1">
                {latestRoundup.content.warnings.map((warning, i) => (
                  <p key={i} className="text-xs text-[var(--accent)]">
                    {warning}
                  </p>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
