'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { format } from '@/lib/date-utils'
import { useCalendarStore } from '@/store/calendar'
import type { CalendarEvent, EventFormData, GoogleCalendar } from '@/types'
import { GCAL_COLORS, RECURRENCE_PRESETS } from '@/types'

interface CreateModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (data: EventFormData) => Promise<void>
  onDelete?: () => Promise<void>
  onCreateTask?: (title: string, due?: Date, listId?: string) => Promise<unknown>
  event?: CalendarEvent | null
  initialDate?: Date
  initialEndDate?: Date
}

const DEFAULT_FORM_DATA: EventFormData = {
  title: '',
  description: '',
  location: '',
  start: new Date(),
  end: new Date(Date.now() + 60 * 60 * 1000),
  allDay: false,
  colorId: '',
  recurrence: null,
  addMeet: false,
  reminders: { useDefault: true, overrides: [] },
  attendees: [],
  visibility: 'default',
}

export function CreateModal({
  isOpen,
  onClose,
  onSave,
  onDelete,
  onCreateTask,
  event,
  initialDate,
  initialEndDate,
}: CreateModalProps) {
  const { llmSettings, calendars } = useCalendarStore()

  const [formData, setFormData] = useState<EventFormData>(DEFAULT_FORM_DATA)
  const [smartInput, setSmartInput] = useState('')
  const [isExtracting, setIsExtracting] = useState(false)
  const [extractError, setExtractError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [createAsTask, setCreateAsTask] = useState(false)
  const [selectedCalendarId, setSelectedCalendarId] = useState('primary')
  const [newAttendee, setNewAttendee] = useState('')

  const smartInputRef = useRef<HTMLTextAreaElement>(null)
  const isEditing = !!event

  // Initialize form data
  useEffect(() => {
    if (event) {
      setFormData({
        title: event.title,
        description: event.description || '',
        location: event.location || '',
        start: new Date(event.start),
        end: new Date(event.end),
        allDay: event.allDay,
        colorId: event.colorId || '',
        recurrence: event.recurrence?.[0] || null,
        addMeet: !!event.conferenceData,
        reminders: event.reminders || { useDefault: true, overrides: [] },
        attendees: event.attendees?.map((a) => a.email) || [],
        visibility: (event.visibility === 'confidential' ? 'private' : event.visibility) || 'default',
      })
      setSelectedCalendarId(event.calendarId || 'primary')
      setCreateAsTask(false)
    } else {
      const start = initialDate || new Date()
      const end = initialEndDate || new Date(start.getTime() + 60 * 60 * 1000)
      setFormData({
        ...DEFAULT_FORM_DATA,
        start,
        end,
      })
      setSmartInput('')
      setExtractError(null)
      setCreateAsTask(false)
    }
    setShowAdvanced(false)
    setShowDeleteConfirm(false)
  }, [event, initialDate, initialEndDate, isOpen])

  // Auto focus smart input on open for new events
  useEffect(() => {
    if (isOpen && !isEditing && smartInputRef.current) {
      setTimeout(() => smartInputRef.current?.focus(), 100)
    }
  }, [isOpen, isEditing])

  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    if (isOpen) document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [isOpen, onClose])

  const handleExtract = useCallback(async () => {
    if (!smartInput.trim() || !llmSettings) return

    setIsExtracting(true)
    setExtractError(null)

    try {
      const response = await fetch('/api/llm/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: smartInput,
          llmConfig: llmSettings,
        }),
      })

      if (!response.ok) throw new Error('Failed to extract event')

      const data = await response.json()

      if (data.eventData && data.confidence > 0.3) {
        const startDate = new Date(data.eventData.startDate)
        const endDate = data.eventData.endDate
          ? new Date(data.eventData.endDate)
          : new Date(startDate.getTime() + 60 * 60 * 1000)

        setFormData((prev) => ({
          ...prev,
          title: data.eventData.title || prev.title,
          description: data.eventData.description || prev.description,
          location: data.eventData.location || prev.location,
          start: startDate,
          end: endDate,
          allDay: data.eventData.allDay || false,
          attendees: data.eventData.attendees || prev.attendees,
        }))
      } else {
        setExtractError('Could not extract event details. Try adding more context like date, time, or location.')
      }
    } catch {
      setExtractError('Failed to process. Check your API key in Settings.')
    } finally {
      setIsExtracting(false)
    }
  }, [smartInput, llmSettings])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (createAsTask) {
      if (!formData.title.trim() || !onCreateTask) return
      setIsSubmitting(true)
      try {
        await onCreateTask(formData.title, formData.start, '@default')
        onClose()
      } catch (error) {
        console.error('Error creating task:', error)
      } finally {
        setIsSubmitting(false)
      }
      return
    }

    if (!formData.title.trim()) return

    setIsSubmitting(true)
    try {
      await onSave(formData)
      onClose()
    } catch (error) {
      console.error('Error saving event:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!onDelete) return
    setIsSubmitting(true)
    try {
      await onDelete()
      onClose()
    } catch (error) {
      console.error('Error deleting event:', error)
    } finally {
      setIsSubmitting(false)
      setShowDeleteConfirm(false)
    }
  }

  const addAttendee = () => {
    if (newAttendee && newAttendee.includes('@')) {
      setFormData((prev) => ({
        ...prev,
        attendees: [...prev.attendees, newAttendee],
      }))
      setNewAttendee('')
    }
  }

  const removeAttendee = (email: string) => {
    setFormData((prev) => ({
      ...prev,
      attendees: prev.attendees.filter((a) => a !== email),
    }))
  }

  const formatDateTimeLocal = (date: Date) => format(date, "yyyy-MM-dd'T'HH:mm")
  const formatDateLocal = (date: Date) => format(date, 'yyyy-MM-dd')

  // Validation
  const canSubmit = createAsTask
    ? formData.title.trim().length > 0
    : formData.title.trim().length > 0 && formData.start && formData.end

  if (!isOpen) return null

  const hasLLMConfig = llmSettings?.provider && llmSettings?.apiKey
  const writableCalendars = calendars.filter((c) => c.id === 'primary' || !c.id.includes('@'))

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      <div className="relative bg-[var(--bg-primary)] border border-[var(--border)] rounded-sm shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-[var(--bg-primary)] border-b border-[var(--border)] px-4 py-3 flex items-center justify-between">
          <h2 className="text-lg font-medium">
            {isEditing ? 'Edit Event' : 'Create'}
          </h2>
          <button
            onClick={onClose}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] text-xl leading-none"
          >
            x
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* Smart Input (only for new events) */}
          {!isEditing && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs text-[var(--text-muted)]">
                  Describe your event
                </label>
                {hasLLMConfig && (
                  <span className="text-[10px] text-[var(--accent)]">AI-powered</span>
                )}
              </div>
              <textarea
                ref={smartInputRef}
                value={smartInput}
                onChange={(e) => {
                  setSmartInput(e.target.value)
                  setExtractError(null)
                }}
                placeholder="e.g., Coffee with Sarah tomorrow at 3pm at Blue Bottle"
                rows={2}
                className="w-full px-3 py-2 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-sm resize-none focus:border-[var(--accent)] outline-none"
                disabled={isExtracting}
              />
              {hasLLMConfig && smartInput.trim() && (
                <button
                  type="button"
                  onClick={handleExtract}
                  disabled={isExtracting || !smartInput.trim()}
                  className="w-full px-3 py-1.5 text-sm bg-[var(--accent)] text-white rounded-sm hover:bg-[var(--accent-dark)] disabled:opacity-50 transition-colors"
                >
                  {isExtracting ? 'Extracting...' : 'Extract Details'}
                </button>
              )}
              {extractError && (
                <p className="text-xs text-red-500">{extractError}</p>
              )}
              {!hasLLMConfig && smartInput.trim() && (
                <p className="text-xs text-[var(--text-muted)]">
                  Add an API key in Settings to enable smart extraction
                </p>
              )}
            </div>
          )}

          {/* Divider */}
          {!isEditing && (
            <div className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
              <div className="flex-1 h-px bg-[var(--border)]" />
              <span>or fill manually</span>
              <div className="flex-1 h-px bg-[var(--border)]" />
            </div>
          )}

          {/* Event/Task Toggle (only for new) */}
          {!isEditing && onCreateTask && (
            <div className="flex items-center gap-2 p-2 bg-[var(--bg-secondary)] rounded-sm">
              <button
                type="button"
                onClick={() => setCreateAsTask(false)}
                className={`flex-1 px-3 py-1.5 text-sm rounded-sm transition-colors ${
                  !createAsTask
                    ? 'bg-[var(--accent)] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Event
              </button>
              <button
                type="button"
                onClick={() => setCreateAsTask(true)}
                className={`flex-1 px-3 py-1.5 text-sm rounded-sm transition-colors ${
                  createAsTask
                    ? 'bg-[var(--accent)] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Task
              </button>
            </div>
          )}

          {/* Title */}
          <div>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
              placeholder={createAsTask ? 'Task name' : 'Event title'}
              className="w-full px-3 py-2 text-lg font-medium bg-transparent border-b-2 border-[var(--border)] focus:border-[var(--accent)] outline-none"
            />
          </div>

          {/* Calendar Selection (only for events, not tasks) */}
          {!createAsTask && writableCalendars.length > 1 && (
            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1">Calendar</label>
              <select
                value={selectedCalendarId}
                onChange={(e) => setSelectedCalendarId(e.target.value)}
                className="w-full px-2 py-1.5 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-sm"
              >
                {writableCalendars.map((cal) => (
                  <option key={cal.id} value={cal.id}>
                    {cal.summary}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Date & Time */}
          <div className="space-y-2">
            {!createAsTask && (
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={formData.allDay}
                  onChange={(e) => setFormData((prev) => ({ ...prev, allDay: e.target.checked }))}
                  className="rounded border-[var(--border)]"
                />
                All day
              </label>
            )}

            <div className={createAsTask ? '' : 'grid grid-cols-2 gap-3'}>
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">
                  {createAsTask ? 'Due date (optional)' : 'Start'}
                </label>
                <input
                  type={formData.allDay || createAsTask ? 'date' : 'datetime-local'}
                  value={
                    formData.allDay || createAsTask
                      ? formatDateLocal(formData.start)
                      : formatDateTimeLocal(formData.start)
                  }
                  onChange={(e) => setFormData((prev) => ({ ...prev, start: new Date(e.target.value) }))}
                  className="w-full px-2 py-1.5 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-sm"
                />
              </div>
              {!createAsTask && (
                <div>
                  <label className="block text-xs text-[var(--text-muted)] mb-1">End</label>
                  <input
                    type={formData.allDay ? 'date' : 'datetime-local'}
                    value={
                      formData.allDay
                        ? formatDateLocal(formData.end)
                        : formatDateTimeLocal(formData.end)
                    }
                    onChange={(e) => setFormData((prev) => ({ ...prev, end: new Date(e.target.value) }))}
                    className="w-full px-2 py-1.5 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-sm"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Event-only fields */}
          {!createAsTask && (
            <>
              {/* Location */}
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">Location</label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData((prev) => ({ ...prev, location: e.target.value }))}
                  placeholder="Add location"
                  className="w-full px-2 py-1.5 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-sm"
                />
              </div>

              {/* Color */}
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-2">Color</label>
                <div className="flex gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, colorId: '' }))}
                    className={`w-6 h-6 rounded-full border-2 bg-[var(--bg-tertiary)] ${
                      formData.colorId === '' ? 'border-[var(--text-primary)]' : 'border-transparent'
                    }`}
                    title="Default"
                  />
                  {Object.entries(GCAL_COLORS).map(([id, colors]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, colorId: id }))}
                      className={`w-6 h-6 rounded-full border-2 ${
                        formData.colorId === id ? 'border-[var(--text-primary)]' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: colors.background }}
                      title={`Color ${id}`}
                    />
                  ))}
                </div>
              </div>

              {/* Google Meet */}
              <div>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={formData.addMeet}
                    onChange={(e) => setFormData((prev) => ({ ...prev, addMeet: e.target.checked }))}
                    className="rounded border-[var(--border)]"
                  />
                  Add Google Meet video conferencing
                </label>
              </div>
            </>
          )}

          {/* Description */}
          <div>
            <label className="block text-xs text-[var(--text-muted)] mb-1">
              {createAsTask ? 'Notes' : 'Description'}
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
              placeholder={createAsTask ? 'Add notes' : 'Add description'}
              rows={2}
              className="w-full px-2 py-1.5 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-sm resize-none"
            />
          </div>

          {/* Advanced Options Toggle (events only) */}
          {!createAsTask && (
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="text-sm text-[var(--accent)] hover:underline"
            >
              {showAdvanced ? 'Hide' : 'Show'} advanced options
            </button>
          )}

          {/* Advanced Options */}
          {showAdvanced && !createAsTask && (
            <div className="space-y-4 pt-2 border-t border-[var(--border)]">
              {/* Recurrence */}
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">Repeat</label>
                <select
                  value={formData.recurrence || ''}
                  onChange={(e) => setFormData((prev) => ({ ...prev, recurrence: e.target.value || null }))}
                  className="w-full px-2 py-1.5 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-sm"
                >
                  {RECURRENCE_PRESETS.map((preset) => (
                    <option key={preset.label} value={preset.value || ''}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Attendees */}
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">Guests</label>
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={newAttendee}
                    onChange={(e) => setNewAttendee(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        addAttendee()
                      }
                    }}
                    placeholder="Add guest email"
                    className="flex-1 px-2 py-1.5 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-sm"
                  />
                  <button
                    type="button"
                    onClick={addAttendee}
                    className="px-3 py-1.5 text-sm bg-[var(--bg-tertiary)] border border-[var(--border)] rounded-sm hover:bg-[var(--bg-secondary)]"
                  >
                    Add
                  </button>
                </div>
                {formData.attendees.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {formData.attendees.map((email) => (
                      <span
                        key={email}
                        className="inline-flex items-center gap-1 px-2 py-0.5 text-xs bg-[var(--bg-tertiary)] rounded-sm"
                      >
                        {email}
                        <button
                          type="button"
                          onClick={() => removeAttendee(email)}
                          className="text-[var(--text-muted)] hover:text-[var(--accent)]"
                        >
                          x
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Visibility */}
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">Visibility</label>
                <select
                  value={formData.visibility}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      visibility: e.target.value as EventFormData['visibility'],
                    }))
                  }
                  className="w-full px-2 py-1.5 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-sm"
                >
                  <option value="default">Default</option>
                  <option value="public">Public</option>
                  <option value="private">Private</option>
                </select>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-between pt-4 border-t border-[var(--border)]">
            <div>
              {isEditing && onDelete && (
                <>
                  {showDeleteConfirm ? (
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-[var(--text-muted)]">Delete?</span>
                      <button
                        type="button"
                        onClick={handleDelete}
                        disabled={isSubmitting}
                        className="px-2 py-1 text-sm text-white bg-red-600 rounded-sm hover:bg-red-700"
                      >
                        Yes
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowDeleteConfirm(false)}
                        className="px-2 py-1 text-sm bg-[var(--bg-tertiary)] rounded-sm"
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowDeleteConfirm(true)}
                      className="px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 rounded-sm"
                    >
                      Delete
                    </button>
                  )}
                </>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 text-sm bg-[var(--bg-tertiary)] border border-[var(--border)] rounded-sm hover:bg-[var(--bg-secondary)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !canSubmit}
                className="px-4 py-1.5 text-sm text-white bg-[var(--accent)] rounded-sm hover:bg-[var(--accent-dark)] disabled:opacity-50"
              >
                {isSubmitting ? 'Saving...' : createAsTask ? 'Create Task' : 'Save'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
