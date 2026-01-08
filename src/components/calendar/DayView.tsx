'use client'

import { useRef, useState, useCallback } from 'react'
import { useCalendarStore } from '@/store/calendar'
import { formatFullDate, isSameDay, isToday, isPast, format } from '@/lib/date-utils'
import { GCAL_COLORS, type CalendarEvent } from '@/types'

const HOUR_HEIGHT = 60 // pixels per hour
const HOURS = Array.from({ length: 24 }, (_, i) => i)

export function DayView() {
  const {
    currentDate,
    keyDates,
    events,
    openCreateModal,
    openEditModal,
  } = useCalendarStore()

  const gridRef = useRef<HTMLDivElement>(null)
  const [dragState, setDragState] = useState<{
    eventId: string
    type: 'move' | 'resize-top' | 'resize-bottom'
    startY: number
    originalStart: Date
    originalEnd: Date
  } | null>(null)

  const isDayToday = isToday(currentDate)
  const isDayPast = isPast(currentDate) && !isDayToday
  const dayKeyDates = keyDates.filter((kd) =>
    isSameDay(new Date(kd.date), currentDate)
  )

  // Filter events for this day
  const dayEvents = events.filter((event) => {
    const eventStart = new Date(event.start)
    const eventEnd = new Date(event.end)
    return isSameDay(eventStart, currentDate) || isSameDay(eventEnd, currentDate)
  })

  const allDayEvents = dayEvents.filter((e) => e.allDay)
  const timedEvents = dayEvents.filter((e) => !e.allDay)

  // Get event position and height
  const getEventStyle = (event: CalendarEvent) => {
    const start = new Date(event.start)
    const end = new Date(event.end)

    const startHour = start.getHours() + start.getMinutes() / 60
    const endHour = end.getHours() + end.getMinutes() / 60
    const duration = endHour - startHour

    const color = event.colorId ? GCAL_COLORS[event.colorId] : null

    return {
      top: `${startHour * HOUR_HEIGHT}px`,
      height: `${Math.max(duration * HOUR_HEIGHT, 20)}px`,
      backgroundColor: color?.background || 'var(--accent-light)',
      color: color?.foreground || 'var(--text-primary)',
      borderLeft: `3px solid ${color?.background || 'var(--accent)'}`,
    }
  }

  // Handle click on empty time slot
  const handleGridClick = useCallback((e: React.MouseEvent) => {
    if (e.target !== e.currentTarget) return // Only trigger on grid itself

    const rect = gridRef.current?.getBoundingClientRect()
    if (!rect) return

    const y = e.clientY - rect.top + (gridRef.current?.scrollTop || 0)
    const hour = Math.floor(y / HOUR_HEIGHT)
    const minutes = Math.round((y % HOUR_HEIGHT) / HOUR_HEIGHT * 60 / 15) * 15

    const startDate = new Date(currentDate)
    startDate.setHours(hour, minutes, 0, 0)

    const endDate = new Date(startDate)
    endDate.setHours(hour + 1, minutes, 0, 0)

    openCreateModal(startDate, endDate)
  }, [currentDate, openCreateModal])

  // Handle event click
  const handleEventClick = (e: React.MouseEvent, event: CalendarEvent) => {
    e.stopPropagation()
    openEditModal(event)
  }

  // Current time indicator
  const currentTimePosition = isDayToday
    ? (new Date().getHours() + new Date().getMinutes() / 60) * HOUR_HEIGHT
    : null

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Date header */}
      <div className="flex-shrink-0 p-4 border-b border-[var(--border)]">
        <div
          className={`
            p-4 rounded-sm
            ${isDayToday ? 'bg-[var(--accent)] text-white' : ''}
            ${isDayPast && !isDayToday ? 'bg-[var(--past)]' : ''}
            ${!isDayPast && !isDayToday ? 'bg-[var(--bg-secondary)]' : ''}
          `}
        >
          <h2 className="text-xl font-bold">{formatFullDate(currentDate)}</h2>
          {isDayToday && (
            <span className="text-sm opacity-80 uppercase tracking-wide">
              Today
            </span>
          )}
        </div>
      </div>

      {/* Key dates on this day */}
      {dayKeyDates.length > 0 && (
        <div className="flex-shrink-0 px-4 py-2 border-b border-[var(--border)]">
          <div className="flex gap-2 overflow-x-auto">
            {dayKeyDates.map((kd) => (
              <div
                key={kd.id}
                className="flex-shrink-0 px-3 py-1 rounded-sm text-sm font-medium"
                style={{ backgroundColor: `${kd.color}20`, borderLeft: `3px solid ${kd.color}` }}
              >
                {kd.title}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* All-day events */}
      {allDayEvents.length > 0 && (
        <div className="flex-shrink-0 px-4 py-2 border-b border-[var(--border)] bg-[var(--bg-secondary)]">
          <div className="text-xs text-[var(--text-muted)] mb-1">All Day</div>
          <div className="flex flex-wrap gap-1">
            {allDayEvents.map((event) => {
              const color = event.colorId ? GCAL_COLORS[event.colorId] : null
              return (
                <button
                  key={event.id}
                  onClick={(e) => handleEventClick(e, event)}
                  className="px-2 py-1 rounded-sm text-sm font-medium hover:opacity-80 transition-opacity"
                  style={{
                    backgroundColor: color?.background || 'var(--accent)',
                    color: color?.foreground || 'white',
                  }}
                >
                  {event.title}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Time grid */}
      <div className="flex-1 overflow-auto" ref={gridRef}>
        <div className="relative" style={{ height: `${24 * HOUR_HEIGHT}px` }}>
          {/* Hour lines */}
          {HOURS.map((hour) => (
            <div
              key={hour}
              className="absolute left-0 right-0 border-t border-[var(--border)]"
              style={{ top: `${hour * HOUR_HEIGHT}px` }}
            >
              <span className="absolute -top-2.5 left-2 text-xs text-[var(--text-muted)] font-mono bg-[var(--bg-primary)] px-1">
                {hour === 0 ? '12 AM' : hour < 12 ? `${hour} AM` : hour === 12 ? '12 PM' : `${hour - 12} PM`}
              </span>
            </div>
          ))}

          {/* Clickable grid area */}
          <div
            className="absolute inset-0 left-16 cursor-pointer"
            onClick={handleGridClick}
          >
            {/* Timed events */}
            {timedEvents.map((event) => (
              <button
                key={event.id}
                onClick={(e) => handleEventClick(e, event)}
                className="absolute left-1 right-4 rounded-sm px-2 py-1 text-left overflow-hidden hover:opacity-90 transition-opacity cursor-pointer shadow-sm"
                style={getEventStyle(event)}
              >
                <div className="text-sm font-medium truncate">{event.title}</div>
                <div className="text-xs opacity-75 font-mono">
                  {format(new Date(event.start), 'h:mm a')}
                </div>
                {event.location && (
                  <div className="text-xs opacity-75 truncate">{event.location}</div>
                )}
              </button>
            ))}

            {/* Current time indicator */}
            {currentTimePosition !== null && (
              <div
                className="absolute left-0 right-0 flex items-center pointer-events-none z-10"
                style={{ top: `${currentTimePosition}px` }}
              >
                <div className="w-2 h-2 rounded-full bg-[var(--accent)]" />
                <div className="flex-1 h-0.5 bg-[var(--accent)]" />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Create event button (mobile-friendly) */}
      <button
        onClick={() => {
          const now = new Date()
          const start = new Date(currentDate)
          start.setHours(now.getHours(), 0, 0, 0)
          const end = new Date(start)
          end.setHours(start.getHours() + 1)
          openCreateModal(start, end)
        }}
        className="absolute bottom-4 right-4 w-12 h-12 rounded-full bg-[var(--accent)] text-white text-2xl shadow-lg hover:bg-[var(--accent-dark)] transition-colors flex items-center justify-center"
        title="Create event"
      >
        +
      </button>
    </div>
  )
}
