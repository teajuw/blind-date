'use client'

import { useState, useEffect, useCallback } from 'react'
import { format } from '@/lib/date-utils'
import type { CalendarEvent, EventFormData } from '@/types'
import { GCAL_COLORS, RECURRENCE_PRESETS } from '@/types'

interface EventModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (data: EventFormData) => Promise<void>
  onDelete?: () => Promise<void>
  event?: CalendarEvent | null
  initialDate?: Date
  initialEndDate?: Date
}

const DEFAULT_FORM_DATA: EventFormData = {
  title: '',
  description: '',
  location: '',
  start: new Date(),
  end: new Date(Date.now() + 60 * 60 * 1000), // 1 hour later
  allDay: false,
  colorId: '',
  recurrence: null,
  addMeet: false,
  reminders: {
    useDefault: true,
    overrides: [],
  },
  attendees: [],
  visibility: 'default',
}

const REMINDER_OPTIONS = [
  { label: '5 minutes before', minutes: 5 },
  { label: '10 minutes before', minutes: 10 },
  { label: '15 minutes before', minutes: 15 },
  { label: '30 minutes before', minutes: 30 },
  { label: '1 hour before', minutes: 60 },
  { label: '1 day before', minutes: 1440 },
  { label: '1 week before', minutes: 10080 },
]

export function EventModal({
  isOpen,
  onClose,
  onSave,
  onDelete,
  event,
  initialDate,
  initialEndDate,
}: EventModalProps) {
  const [formData, setFormData] = useState<EventFormData>(DEFAULT_FORM_DATA)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [newAttendee, setNewAttendee] = useState('')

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
    } else {
      const start = initialDate || new Date()
      const end = initialEndDate || new Date(start.getTime() + 60 * 60 * 1000)
      setFormData({
        ...DEFAULT_FORM_DATA,
        start,
        end,
      })
    }
  }, [event, initialDate, initialEndDate])

  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }
    if (isOpen) {
      document.addEventListener('keydown', handleEscape)
    }
    return () => document.removeEventListener('keydown', handleEscape)
  }, [isOpen, onClose])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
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

  const addReminder = (minutes: number) => {
    setFormData((prev) => ({
      ...prev,
      reminders: {
        useDefault: false,
        overrides: [
          ...(prev.reminders.overrides || []),
          { method: 'popup' as const, minutes },
        ],
      },
    }))
  }

  const removeReminder = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      reminders: {
        ...prev.reminders,
        overrides: prev.reminders.overrides?.filter((_, i) => i !== index),
      },
    }))
  }

  const formatDateTimeLocal = (date: Date) => {
    return format(date, "yyyy-MM-dd'T'HH:mm")
  }

  const formatDateLocal = (date: Date) => {
    return format(date, 'yyyy-MM-dd')
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-[var(--bg-primary)] border border-[var(--border)] rounded-sm shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-[var(--bg-primary)] border-b border-[var(--border)] px-4 py-3 flex items-center justify-between">
          <h2 className="text-lg font-medium">
            {isEditing ? 'Edit Event' : 'New Event'}
          </h2>
          <button
            onClick={onClose}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] text-xl leading-none"
          >
            x
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* Title */}
          <div>
            <input
              type="text"
              value={formData.title}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, title: e.target.value }))
              }
              placeholder="Add title"
              className="w-full px-3 py-2 text-lg font-medium bg-transparent border-b-2 border-[var(--border)] focus:border-[var(--accent)] outline-none"
              autoFocus
            />
          </div>

          {/* Date & Time */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={formData.allDay}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, allDay: e.target.checked }))
                  }
                  className="rounded border-[var(--border)]"
                />
                All day
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">
                  Start
                </label>
                <input
                  type={formData.allDay ? 'date' : 'datetime-local'}
                  value={
                    formData.allDay
                      ? formatDateLocal(formData.start)
                      : formatDateTimeLocal(formData.start)
                  }
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      start: new Date(e.target.value),
                    }))
                  }
                  className="w-full px-2 py-1.5 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">
                  End
                </label>
                <input
                  type={formData.allDay ? 'date' : 'datetime-local'}
                  value={
                    formData.allDay
                      ? formatDateLocal(formData.end)
                      : formatDateTimeLocal(formData.end)
                  }
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      end: new Date(e.target.value),
                    }))
                  }
                  className="w-full px-2 py-1.5 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-sm"
                />
              </div>
            </div>
          </div>

          {/* Recurrence */}
          <div>
            <label className="block text-xs text-[var(--text-muted)] mb-1">
              Repeat
            </label>
            <select
              value={formData.recurrence || ''}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  recurrence: e.target.value || null,
                }))
              }
              className="w-full px-2 py-1.5 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-sm"
            >
              {RECURRENCE_PRESETS.map((preset) => (
                <option key={preset.label} value={preset.value || ''}>
                  {preset.label}
                </option>
              ))}
            </select>
          </div>

          {/* Location */}
          <div>
            <label className="block text-xs text-[var(--text-muted)] mb-1">
              Location
            </label>
            <input
              type="text"
              value={formData.location}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, location: e.target.value }))
              }
              placeholder="Add location"
              className="w-full px-2 py-1.5 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-sm"
            />
          </div>

          {/* Google Meet */}
          <div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={formData.addMeet}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, addMeet: e.target.checked }))
                }
                className="rounded border-[var(--border)]"
              />
              Add Google Meet video conferencing
            </label>
          </div>

          {/* Color */}
          <div>
            <label className="block text-xs text-[var(--text-muted)] mb-2">
              Color
            </label>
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

          {/* Description */}
          <div>
            <label className="block text-xs text-[var(--text-muted)] mb-1">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, description: e.target.value }))
              }
              placeholder="Add description"
              rows={3}
              className="w-full px-2 py-1.5 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-sm resize-none"
            />
          </div>

          {/* Advanced Options Toggle */}
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="text-sm text-[var(--accent)] hover:underline"
          >
            {showAdvanced ? 'Hide' : 'Show'} advanced options
          </button>

          {/* Advanced Options */}
          {showAdvanced && (
            <div className="space-y-4 pt-2 border-t border-[var(--border)]">
              {/* Attendees */}
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">
                  Guests
                </label>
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

              {/* Reminders */}
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">
                  Reminders
                </label>
                <div className="flex items-center gap-2 mb-2">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={formData.reminders.useDefault}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          reminders: {
                            ...prev.reminders,
                            useDefault: e.target.checked,
                            overrides: e.target.checked ? [] : prev.reminders.overrides,
                          },
                        }))
                      }
                      className="rounded border-[var(--border)]"
                    />
                    Use default reminders
                  </label>
                </div>
                {!formData.reminders.useDefault && (
                  <>
                    <select
                      onChange={(e) => {
                        if (e.target.value) {
                          addReminder(Number(e.target.value))
                          e.target.value = ''
                        }
                      }}
                      className="w-full px-2 py-1.5 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-sm"
                      defaultValue=""
                    >
                      <option value="">Add reminder...</option>
                      {REMINDER_OPTIONS.map((opt) => (
                        <option key={opt.minutes} value={opt.minutes}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    {(formData.reminders.overrides?.length || 0) > 0 && (
                      <div className="mt-2 space-y-1">
                        {formData.reminders.overrides?.map((reminder, i) => (
                          <div
                            key={i}
                            className="flex items-center justify-between px-2 py-1 text-xs bg-[var(--bg-tertiary)] rounded-sm"
                          >
                            <span>
                              {REMINDER_OPTIONS.find((o) => o.minutes === reminder.minutes)?.label ||
                                `${reminder.minutes} minutes before`}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeReminder(i)}
                              className="text-[var(--text-muted)] hover:text-[var(--accent)]"
                            >
                              x
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Visibility */}
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">
                  Visibility
                </label>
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
                disabled={isSubmitting || !formData.title.trim()}
                className="px-4 py-1.5 text-sm text-white bg-[var(--accent)] rounded-sm hover:bg-[var(--accent-dark)] disabled:opacity-50"
              >
                {isSubmitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
