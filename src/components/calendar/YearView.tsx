'use client'

import { useRef, useEffect, useState } from 'react'
import { useCalendarStore } from '@/store/calendar'
import {
  getYearDays,
  isSameDay,
  isToday,
  isPast,
  format,
  getDaysInMonth,
} from '@/lib/date-utils'

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
]

export function YearView() {
  const containerRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)

  const { currentDate, keyDates, events, yearViewScale, setCurrentDate, setViewMode } = useCalendarStore()
  const year = currentDate.getFullYear()
  const yearData = getYearDays(year)

  // Calculate scale based on container size
  useEffect(() => {
    const calculateScale = () => {
      if (!containerRef.current || !contentRef.current || yearViewScale === 'auto') {
        setScale(1)
        return
      }

      const container = containerRef.current.getBoundingClientRect()
      const content = contentRef.current.getBoundingClientRect()

      // Base dimensions (unscaled content size)
      const contentWidth = 12 * 5 + 31 * 21 // month label + 31 days * (20px + 1px gap)
      const contentHeight = 12 * 21 + 21 // 12 months * 21px + header

      const paddingX = 32
      const paddingY = 32

      if (yearViewScale === 'fit-horizontal') {
        const scaleX = (container.width - paddingX) / contentWidth
        setScale(Math.min(scaleX, 2)) // Cap at 2x
      } else if (yearViewScale === 'fit-vertical') {
        const scaleY = (container.height - paddingY) / contentHeight
        setScale(Math.min(scaleY, 2)) // Cap at 2x
      }
    }

    calculateScale()
    window.addEventListener('resize', calculateScale)
    return () => window.removeEventListener('resize', calculateScale)
  }, [yearViewScale])

  const getKeyDatesForDay = (day: Date) => {
    return keyDates.filter((kd) => isSameDay(new Date(kd.date), day))
  }

  const getEventsForDay = (day: Date) => {
    return events.filter((event) => isSameDay(new Date(event.start), day))
  }

  const handleDayClick = (day: Date) => {
    setCurrentDate(day)
    setViewMode('day')
  }

  return (
    <div
      ref={containerRef}
      className="flex-1 overflow-auto p-4 flex items-start justify-center"
    >
      <div
        ref={contentRef}
        className="origin-top-left"
        style={{ transform: `scale(${scale})` }}
      >
        <div className="space-y-1">
          {/* Day numbers header */}
          <div className="flex">
            <div className="w-12 flex-shrink-0" />
            <div className="flex gap-px">
              {Array.from({ length: 31 }, (_, i) => (
                <div
                  key={i}
                  className="w-5 h-5 flex items-center justify-center text-[10px] text-[var(--text-muted)] font-mono"
                >
                  {i + 1}
                </div>
              ))}
            </div>
          </div>

          {/* Month rows */}
          {yearData.map(({ month, days }, monthIndex) => {
            const daysInMonth = getDaysInMonth(month)

            return (
              <div key={monthIndex} className="flex items-center">
                {/* Month label */}
                <div className="w-12 flex-shrink-0 text-xs font-medium text-[var(--text-secondary)] pr-2">
                  {MONTH_NAMES[monthIndex]}
                </div>

                {/* Days */}
                <div className="flex gap-px">
                  {Array.from({ length: 31 }, (_, dayIndex) => {
                    // Don't render days that don't exist in this month
                    if (dayIndex >= daysInMonth) {
                      return null
                    }

                    const day = days[dayIndex]
                    if (!day) return null

                    const isDayToday = isToday(day)
                    const isDayPast = isPast(day) && !isDayToday
                    const dayKeyDates = getKeyDatesForDay(day)
                    const dayEvents = getEventsForDay(day)
                    const hasKeyDate = dayKeyDates.length > 0
                    const hasEvents = dayEvents.length > 0

                    return (
                      <button
                        key={dayIndex}
                        onClick={() => handleDayClick(day)}
                        className={`
                          w-5 h-5 rounded-sm transition-all relative group
                          ${isDayToday ? 'bg-[var(--accent)] ring-1 ring-[var(--accent-dark)]' : ''}
                          ${isDayPast && !isDayToday ? 'bg-[var(--past)]' : ''}
                          ${!isDayPast && !isDayToday && hasEvents ? 'bg-[var(--accent-light)]' : ''}
                          ${!isDayPast && !isDayToday && !hasEvents ? 'bg-[var(--bg-secondary)] hover:bg-[var(--bg-tertiary)]' : ''}
                        `}
                        title={format(day, 'MMM d, yyyy')}
                      >
                        {/* Key date indicator */}
                        {hasKeyDate && (
                          <div
                            className="absolute inset-0.5 rounded-sm border-2"
                            style={{ borderColor: dayKeyDates[0].color }}
                          />
                        )}

                        {/* Event dot indicator */}
                        {hasEvents && !hasKeyDate && (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]" />
                          </div>
                        )}

                        {/* Tooltip on hover */}
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-1 bg-[var(--text-primary)] text-[var(--bg-primary)] text-xs rounded-sm whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                          {format(day, 'MMM d')}
                          {hasKeyDate && `: ${dayKeyDates.map(kd => kd.title).join(', ')}`}
                          {hasEvents && ` (${dayEvents.length} event${dayEvents.length > 1 ? 's' : ''})`}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
