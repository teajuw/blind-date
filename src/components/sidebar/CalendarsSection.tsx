'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useCalendarStore } from '@/store/calendar'
import type { GoogleCalendar } from '@/types'

const CALENDAR_COLORS = [
  '#7986cb', '#33b679', '#8e24aa', '#e67c73',
  '#f6bf26', '#f4511e', '#039be5', '#616161',
  '#3f51b5', '#0b8043', '#d50000', '#f09300',
]

export function CalendarsSection() {
  const { data: session } = useSession()
  const {
    calendars,
    selectedCalendarIds,
    setCalendars,
    toggleCalendar,
  } = useCalendarStore()

  const [isLoading, setIsLoading] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [newCalendarName, setNewCalendarName] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [editingCalendar, setEditingCalendar] = useState<GoogleCalendar | null>(null)

  // Fetch calendar list
  useEffect(() => {
    if (!session?.accessToken) return

    const fetchCalendars = async () => {
      setIsLoading(true)
      try {
        const response = await fetch('/api/calendars?listOnly=true')
        if (response.ok) {
          const data = await response.json()
          setCalendars(data.calendars)
        }
      } catch (error) {
        console.error('Error fetching calendars:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchCalendars()
  }, [session?.accessToken, setCalendars])

  const handleCreateCalendar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newCalendarName.trim()) return

    setIsCreating(true)
    try {
      const response = await fetch('/api/calendars', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ summary: newCalendarName }),
      })

      if (response.ok) {
        const data = await response.json()
        setCalendars([...calendars, data.calendar])
        setNewCalendarName('')
        setShowCreateForm(false)
      }
    } catch (error) {
      console.error('Error creating calendar:', error)
    } finally {
      setIsCreating(false)
    }
  }

  const handleUpdateColor = async (calendarId: string, color: string) => {
    try {
      const response = await fetch('/api/calendars', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ calendarId, backgroundColor: color }),
      })

      if (response.ok) {
        setCalendars(
          calendars.map((c) =>
            c.id === calendarId ? { ...c, backgroundColor: color } : c
          )
        )
      }
    } catch (error) {
      console.error('Error updating calendar color:', error)
    }
  }

  const handleDeleteCalendar = async (calendarId: string) => {
    if (!confirm('Delete this calendar? This cannot be undone.')) return

    try {
      const response = await fetch(`/api/calendars?calendarId=${encodeURIComponent(calendarId)}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        setCalendars(calendars.filter((c) => c.id !== calendarId))
        setEditingCalendar(null)
      }
    } catch (error) {
      console.error('Error deleting calendar:', error)
    }
  }

  if (!session) {
    return null
  }

  const primaryCalendar = calendars.find((c) => c.primary)
  const otherCalendars = calendars.filter((c) => !c.primary)

  return (
    <div className="border-t border-[var(--border)]">
      {/* Header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full p-3 flex items-center justify-between hover:bg-[var(--bg-tertiary)] transition-colors"
      >
        <h3 className="text-sm font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
          Calendars
        </h3>
        <span className="text-xs text-[var(--text-muted)]">
          {isExpanded ? '−' : '+'}
        </span>
      </button>

      {/* Calendar list */}
      {isExpanded && (
        <div className="px-3 pb-3 space-y-1">
          {isLoading ? (
            <p className="text-xs text-[var(--text-muted)]">Loading...</p>
          ) : (
            <>
              {/* Primary calendar */}
              {primaryCalendar && (
                <CalendarItem
                  calendar={primaryCalendar}
                  isSelected={selectedCalendarIds.includes(primaryCalendar.id)}
                  onToggle={() => toggleCalendar(primaryCalendar.id)}
                  onEdit={() => setEditingCalendar(primaryCalendar)}
                />
              )}

              {/* Other calendars */}
              {otherCalendars.map((calendar) => (
                <CalendarItem
                  key={calendar.id}
                  calendar={calendar}
                  isSelected={selectedCalendarIds.includes(calendar.id)}
                  onToggle={() => toggleCalendar(calendar.id)}
                  onEdit={() => setEditingCalendar(calendar)}
                />
              ))}

              {/* Create calendar form */}
              {showCreateForm ? (
                <form onSubmit={handleCreateCalendar} className="mt-2 space-y-2">
                  <input
                    type="text"
                    value={newCalendarName}
                    onChange={(e) => setNewCalendarName(e.target.value)}
                    placeholder="Calendar name"
                    autoFocus
                    className="w-full px-2 py-1 text-sm bg-[var(--bg-tertiary)] border border-[var(--border)] rounded-sm focus:border-[var(--accent)] outline-none"
                  />
                  <div className="flex gap-1">
                    <button
                      type="submit"
                      disabled={!newCalendarName.trim() || isCreating}
                      className="flex-1 px-2 py-1 text-xs bg-[var(--accent)] text-white rounded-sm hover:bg-[var(--accent-dark)] disabled:opacity-50"
                    >
                      {isCreating ? '...' : 'Create'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowCreateForm(false)
                        setNewCalendarName('')
                      }}
                      className="px-2 py-1 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  onClick={() => setShowCreateForm(true)}
                  className="w-full mt-2 px-2 py-1.5 text-xs text-[var(--accent)] hover:bg-[var(--bg-tertiary)] rounded-sm transition-colors text-left"
                >
                  + Create calendar
                </button>
              )}
            </>
          )}
        </div>
      )}

      {/* Calendar settings modal */}
      {editingCalendar && (
        <CalendarSettingsModal
          calendar={editingCalendar}
          onClose={() => setEditingCalendar(null)}
          onUpdateColor={(color) => handleUpdateColor(editingCalendar.id, color)}
          onDelete={() => handleDeleteCalendar(editingCalendar.id)}
        />
      )}
    </div>
  )
}

function CalendarItem({
  calendar,
  isSelected,
  onToggle,
  onEdit,
}: {
  calendar: GoogleCalendar
  isSelected: boolean
  onToggle: () => void
  onEdit: () => void
}) {
  return (
    <div className="flex items-center gap-2 group">
      <button
        onClick={onToggle}
        className="flex-1 flex items-center gap-2 px-2 py-1.5 rounded-sm hover:bg-[var(--bg-tertiary)] transition-colors"
      >
        <div
          className={`w-3 h-3 rounded-sm border-2 flex items-center justify-center transition-colors`}
          style={{
            borderColor: calendar.backgroundColor,
            backgroundColor: isSelected ? calendar.backgroundColor : 'transparent',
          }}
        >
          {isSelected && (
            <span className="text-white text-[8px] font-bold">✓</span>
          )}
        </div>
        <span className="text-sm truncate flex-1 text-left">{calendar.summary}</span>
      </button>
      <button
        onClick={onEdit}
        className="opacity-0 group-hover:opacity-100 px-1 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-opacity"
        title="Settings"
      >
        ⚙
      </button>
    </div>
  )
}

function CalendarSettingsModal({
  calendar,
  onClose,
  onUpdateColor,
  onDelete,
}: {
  calendar: GoogleCalendar
  onClose: () => void
  onUpdateColor: (color: string) => void
  onDelete: () => void
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div
        className="bg-[var(--bg-primary)] rounded-lg shadow-xl p-4 w-80"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="font-semibold mb-3">{calendar.summary}</h3>

        {/* Color picker */}
        <div className="mb-4">
          <label className="text-xs text-[var(--text-muted)] uppercase tracking-wide block mb-2">
            Color
          </label>
          <div className="grid grid-cols-6 gap-2">
            {CALENDAR_COLORS.map((color) => (
              <button
                key={color}
                onClick={() => onUpdateColor(color)}
                className={`w-6 h-6 rounded-full border-2 ${
                  calendar.backgroundColor === color
                    ? 'border-[var(--text-primary)]'
                    : 'border-transparent'
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-between pt-3 border-t border-[var(--border)]">
          {!calendar.primary && (
            <button
              onClick={onDelete}
              className="text-xs text-red-500 hover:text-red-600"
            >
              Delete calendar
            </button>
          )}
          <button
            onClick={onClose}
            className="ml-auto text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
