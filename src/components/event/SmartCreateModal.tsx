'use client'

import { useState, useEffect } from 'react'
import { useCalendarStore } from '@/store/calendar'
import type { ExtractedEventData, EventFormData } from '@/types'

interface SmartCreateModalProps {
  isOpen: boolean
  onClose: () => void
  onCreateEvent: (data: EventFormData) => Promise<unknown>
}

export function SmartCreateModal({ isOpen, onClose, onCreateEvent }: SmartCreateModalProps) {
  const { llmSettings } = useCalendarStore()

  const [inputText, setInputText] = useState('')
  const [isExtracting, setIsExtracting] = useState(false)
  const [extracted, setExtracted] = useState<ExtractedEventData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(false)

  // Reset state when modal opens/closes
  useEffect(() => {
    if (!isOpen) {
      setInputText('')
      setExtracted(null)
      setError(null)
    }
  }, [isOpen])

  const handleExtract = async () => {
    if (!inputText.trim() || !llmSettings) return

    setIsExtracting(true)
    setError(null)
    setExtracted(null)

    try {
      const response = await fetch('/api/llm/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: inputText,
          provider: llmSettings.provider,
          apiKey: llmSettings.apiKey,
          model: llmSettings.model,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to extract event')
      }

      const data = await response.json()

      if (data.extracted) {
        setExtracted(data.extracted)
      } else {
        setError('No event information found in the text. Try adding date, time, or location details.')
      }
    } catch (err) {
      console.error('Extraction error:', err)
      setError('Failed to extract event. Check your API key settings.')
    } finally {
      setIsExtracting(false)
    }
  }

  const handleCreate = async () => {
    if (!extracted) return

    setIsCreating(true)
    try {
      const startDate = new Date(extracted.startDate)
      const endDate = extracted.endDate
        ? new Date(extracted.endDate)
        : new Date(startDate.getTime() + 60 * 60 * 1000) // Default 1 hour

      const formData: EventFormData = {
        title: extracted.title,
        description: extracted.description || '',
        location: extracted.location || '',
        start: startDate,
        end: endDate,
        allDay: extracted.allDay || false,
        colorId: '',
        recurrence: null,
        addMeet: false,
        reminders: { useDefault: true },
        attendees: extracted.attendees || [],
        visibility: 'default',
      }

      await onCreateEvent(formData)
      onClose()
    } catch (err) {
      console.error('Create error:', err)
      setError('Failed to create event')
    } finally {
      setIsCreating(false)
    }
  }

  if (!isOpen) return null

  const hasLLMConfig = llmSettings?.provider && llmSettings?.apiKey

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-[var(--bg-primary)] border border-[var(--border)] rounded-sm shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-[var(--bg-primary)] border-b border-[var(--border)] px-4 py-3 flex items-center justify-between">
          <h2 className="text-lg font-medium">Smart Create</h2>
          <button
            onClick={onClose}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] text-xl leading-none"
          >
            x
          </button>
        </div>

        <div className="p-4 space-y-4">
          {!hasLLMConfig ? (
            <div className="text-center py-6">
              <p className="text-[var(--text-muted)] mb-2">
                LLM not configured
              </p>
              <p className="text-sm text-[var(--text-muted)]">
                Go to Settings to add your API key
              </p>
            </div>
          ) : (
            <>
              {/* Input */}
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">
                  Paste text with event details
                </label>
                <textarea
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="e.g., 'Let's grab coffee next Tuesday at 3pm at Blue Bottle'"
                  rows={4}
                  className="w-full px-3 py-2 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-sm resize-none focus:border-[var(--accent)] outline-none"
                  disabled={isExtracting}
                />
              </div>

              {/* Extract button */}
              <button
                onClick={handleExtract}
                disabled={!inputText.trim() || isExtracting}
                className="w-full px-4 py-2 text-sm bg-[var(--accent)] text-white rounded-sm hover:bg-[var(--accent-dark)] disabled:opacity-50 transition-colors"
              >
                {isExtracting ? 'Extracting...' : 'Extract Event Details'}
              </button>

              {/* Error */}
              {error && (
                <div className="p-3 text-sm text-red-600 bg-red-50 rounded-sm">
                  {error}
                </div>
              )}

              {/* Extracted data preview */}
              {extracted && (
                <div className="border border-[var(--border)] rounded-sm p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-medium">Extracted Event</h3>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-sm ${
                        extracted.confidence > 0.7
                          ? 'bg-green-100 text-green-700'
                          : extracted.confidence > 0.4
                          ? 'bg-yellow-100 text-yellow-700'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {Math.round(extracted.confidence * 100)}% confidence
                    </span>
                  </div>

                  <div className="space-y-2 text-sm">
                    <div>
                      <span className="text-[var(--text-muted)]">Title:</span>{' '}
                      <span className="font-medium">{extracted.title}</span>
                    </div>

                    {extracted.startDate && (
                      <div>
                        <span className="text-[var(--text-muted)]">When:</span>{' '}
                        <span className="font-mono">
                          {new Date(extracted.startDate).toLocaleString()}
                          {extracted.endDate && (
                            <> - {new Date(extracted.endDate).toLocaleTimeString()}</>
                          )}
                        </span>
                      </div>
                    )}

                    {extracted.location && (
                      <div>
                        <span className="text-[var(--text-muted)]">Where:</span>{' '}
                        {extracted.location}
                      </div>
                    )}

                    {extracted.description && (
                      <div>
                        <span className="text-[var(--text-muted)]">Notes:</span>{' '}
                        {extracted.description}
                      </div>
                    )}

                    {extracted.attendees && extracted.attendees.length > 0 && (
                      <div>
                        <span className="text-[var(--text-muted)]">With:</span>{' '}
                        {extracted.attendees.join(', ')}
                      </div>
                    )}
                  </div>

                  <button
                    onClick={handleCreate}
                    disabled={isCreating}
                    className="w-full px-4 py-2 text-sm bg-[var(--accent)] text-white rounded-sm hover:bg-[var(--accent-dark)] disabled:opacity-50 transition-colors"
                  >
                    {isCreating ? 'Creating...' : 'Create Event'}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
