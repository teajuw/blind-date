'use client'

import { useRef, useCallback } from 'react'
import { useCalendarStore } from '@/store/calendar'
import {
  getWeekDays,
  formatDayOfWeek,
  formatDayNumber,
  isSameDay,
  isToday,
  isPast,
  format,
} from '@/lib/date-utils'
import { GCAL_COLORS, type CalendarEvent } from '@/types'

const HOUR_HEIGHT = 48 // pixels per hour
const HOURS = Array.from({ length: 24 }, (_, i) => i)

export function WeekView() {
  const {
    currentDate,
    keyDates,
    events,
    setCurrentDate,
    setViewMode,
    openCreateModal,
    openEditModal,
  } = useCalendarStore()

  const gridRef = useRef<HTMLDivElement>(null)
  const days = getWeekDays(currentDate)

  const getKeyDatesForDay = (day: Date) => {
    return keyDates.filter((kd) => isSameDay(new Date(kd.date), day))
  }

  const getEventsForDay = (day: Date) => {
    return events.filter((event) => {
      const eventStart = new Date(event.start)
      return isSameDay(eventStart, day)
    })
  }

  const handleDayClick = (day: Date) => {
    setCurrentDate(day)
    setViewMode('day')
  }

  const handleGridClick = useCallback((e: React.MouseEvent, day: Date) => {
    if ((e.target as HTMLElement).closest('.event-block')) return

    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    const y = e.clientY - rect.top
    const hour = Math.floor(y / HOUR_HEIGHT)
    const minutes = Math.round((y % HOUR_HEIGHT) / HOUR_HEIGHT * 60 / 15) * 15

    const startDate = new Date(day)
    startDate.setHours(hour, minutes, 0, 0)

    const endDate = new Date(startDate)
    endDate.setHours(hour + 1, minutes, 0, 0)

    openCreateModal(startDate, endDate)
  }, [openCreateModal])

  const handleEventClick = (e: React.MouseEvent, event: CalendarEvent) => {
    e.stopPropagation()
    openEditModal(event)
  }

  const getEventStyle = (event: CalendarEvent) => {
    const start = new Date(event.start)
    const end = new Date(event.end)

    const startHour = start.getHours() + start.getMinutes() / 60
    const endHour = end.getHours() + end.getMinutes() / 60
    const duration = endHour - startHour

    const color = event.colorId ? GCAL_COLORS[event.colorId] : null

    return {
      top: `${startHour * HOUR_HEIGHT}px`,
      height: `${Math.max(duration * HOUR_HEIGHT, 16)}px`,
      backgroundColor: color?.background || 'var(--accent-light)',
      color: color?.foreground || 'var(--text-primary)',
      borderLeft: `2px solid ${color?.background || 'var(--accent)'}`,
    }
  }

  // Get current time position
  const now = new Date()
  const currentTimePosition = (now.getHours() + now.getMinutes() / 60) * HOUR_HEIGHT

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Days header */}
      <div className="flex-shrink-0 border-b border-[var(--border)]">
        <div className="flex">
          {/* Time column header */}
          <div className="w-16 flex-shrink-0" />
          {/* Day columns */}
          {days.map((day, index) => {
            const isDayToday = isToday(day)
            const isDayPast = isPast(day) && !isDayToday

            return (
              <button
                key={index}
                onClick={() => handleDayClick(day)}
                className={`
                  flex-1 py-2 text-center transition-colors border-l border-[var(--border)]
                  ${isDayToday ? 'bg-[var(--accent)] text-white' : ''}
                  ${isDayPast && !isDayToday ? 'bg-[var(--past)]' : ''}
                  ${!isDayPast && !isDayToday ? 'hover:bg-[var(--bg-tertiary)]' : ''}
                `}
              >
                <div className="text-xs uppercase opacity-70">
                  {formatDayOfWeek(day)}
                </div>
                <div className="text-lg font-mono font-bold">
                  {formatDayNumber(day)}
                </div>
              </button>
            )
          })}
        </div>

        {/* All-day events row */}
        <div className="flex border-t border-[var(--border)] min-h-[32px]">
          <div className="w-16 flex-shrink-0 px-2 py-1 text-xs text-[var(--text-muted)]">
            All day
          </div>
          {days.map((day, index) => {
            const allDayEvents = getEventsForDay(day).filter((e) => e.allDay)
            const dayKeyDates = getKeyDatesForDay(day)

            return (
              <div
                key={index}
                className="flex-1 border-l border-[var(--border)] px-0.5 py-0.5 flex flex-wrap gap-0.5"
              >
                {dayKeyDates.map((kd) => (
                  <div
                    key={kd.id}
                    className="px-1 py-0.5 text-[10px] font-medium rounded-sm truncate"
                    style={{
                      backgroundColor: `${kd.color}30`,
                      borderLeft: `2px solid ${kd.color}`,
                    }}
                  >
                    {kd.title}
                  </div>
                ))}
                {allDayEvents.map((event) => {
                  const color = event.colorId ? GCAL_COLORS[event.colorId] : null
                  return (
                    <button
                      key={event.id}
                      onClick={(e) => handleEventClick(e, event)}
                      className="px-1 py-0.5 text-[10px] font-medium rounded-sm truncate hover:opacity-80"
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
            )
          })}
        </div>
      </div>

      {/* Time grid */}
      <div className="flex-1 overflow-auto" ref={gridRef}>
        <div className="flex" style={{ height: `${24 * HOUR_HEIGHT}px` }}>
          {/* Time column */}
          <div className="w-16 flex-shrink-0 relative">
            {HOURS.map((hour) => (
              <div
                key={hour}
                className="absolute left-0 right-0"
                style={{ top: `${hour * HOUR_HEIGHT}px`, height: `${HOUR_HEIGHT}px` }}
              >
                <span className="absolute -top-2 right-2 text-xs text-[var(--text-muted)] font-mono">
                  {hour === 0 ? '12 AM' : hour < 12 ? `${hour} AM` : hour === 12 ? '12 PM' : `${hour - 12} PM`}
                </span>
              </div>
            ))}
          </div>

          {/* Day columns */}
          {days.map((day, dayIndex) => {
            const dayEvents = getEventsForDay(day).filter((e) => !e.allDay)
            const isDayToday = isToday(day)

            return (
              <div
                key={dayIndex}
                className="flex-1 relative border-l border-[var(--border)] cursor-pointer"
                onClick={(e) => handleGridClick(e, day)}
              >
                {/* Hour lines */}
                {HOURS.map((hour) => (
                  <div
                    key={hour}
                    className="absolute left-0 right-0 border-t border-[var(--border)]"
                    style={{ top: `${hour * HOUR_HEIGHT}px` }}
                  />
                ))}

                {/* Half-hour lines */}
                {HOURS.map((hour) => (
                  <div
                    key={`${hour}-half`}
                    className="absolute left-0 right-0 border-t border-[var(--border)] opacity-30"
                    style={{ top: `${(hour + 0.5) * HOUR_HEIGHT}px` }}
                  />
                ))}

                {/* Events */}
                {dayEvents.map((event) => (
                  <button
                    key={event.id}
                    onClick={(e) => handleEventClick(e, event)}
                    className="event-block absolute left-0.5 right-0.5 rounded-sm px-1 py-0.5 text-left overflow-hidden hover:opacity-90 transition-opacity shadow-sm"
                    style={getEventStyle(event)}
                  >
                    <div className="text-xs font-medium truncate">{event.title}</div>
                    <div className="text-[10px] opacity-75 font-mono">
                      {format(new Date(event.start), 'h:mm a')}
                    </div>
                  </button>
                ))}

                {/* Current time indicator */}
                {isDayToday && (
                  <div
                    className="absolute left-0 right-0 flex items-center pointer-events-none z-10"
                    style={{ top: `${currentTimePosition}px` }}
                  >
                    <div className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]" />
                    <div className="flex-1 h-0.5 bg-[var(--accent)]" />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
