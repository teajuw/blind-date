'use client'

import { useState } from 'react'
import { useCalendarStore } from '@/store/calendar'
import {
  getMonthDays,
  formatDayNumber,
  isSameMonth,
  isSameDay,
  isToday,
  isPast,
} from '@/lib/date-utils'
import { GCAL_COLORS, type CalendarEvent, type Task } from '@/types'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

interface MonthViewProps {
  onMoveEvent?: (eventId: string, newStart: Date, newEnd: Date, allDay: boolean) => Promise<unknown>
}

export function MonthView({ onMoveEvent }: MonthViewProps) {
  const {
    currentDate,
    keyDates,
    events,
    tasks,
    setCurrentDate,
    setViewMode,
    openCreateModal,
    openEditModal,
    updateTaskLocal,
  } = useCalendarStore()

  const [draggedEvent, setDraggedEvent] = useState<CalendarEvent | null>(null)
  const [dropTargetDay, setDropTargetDay] = useState<Date | null>(null)

  const days = getMonthDays(currentDate)

  const getKeyDatesForDay = (day: Date) => {
    return keyDates.filter((kd) => isSameDay(new Date(kd.date), day))
  }

  const getEventsForDay = (day: Date) => {
    return events.filter((event) => isSameDay(new Date(event.start), day))
  }

  const getTasksForDay = (day: Date) => {
    return tasks.filter((task) => task.due && isSameDay(new Date(task.due), day) && task.status === 'needsAction')
  }

  const handleTaskComplete = async (task: Task, e: React.MouseEvent) => {
    e.stopPropagation()
    // Optimistic update
    updateTaskLocal(task.id, { status: 'completed' })

    try {
      await fetch(`/api/tasks/${task.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'completed',
          listId: task.taskListId,
        }),
      })
    } catch (error) {
      console.error('Error completing task:', error)
      // Revert on error
      updateTaskLocal(task.id, { status: 'needsAction' })
    }
  }

  const handleDayClick = (day: Date) => {
    // Don't switch to day view if we're dragging
    if (draggedEvent) return
    setCurrentDate(day)
    setViewMode('day')
  }

  const handleDayDoubleClick = (e: React.MouseEvent, day: Date) => {
    e.preventDefault()
    e.stopPropagation()

    // Create all-day event by default when clicking on month view
    const startDate = new Date(day)
    startDate.setHours(9, 0, 0, 0)

    const endDate = new Date(day)
    endDate.setHours(10, 0, 0, 0)

    openCreateModal(startDate, endDate)
  }

  const handleEventClick = (e: React.MouseEvent, event: CalendarEvent) => {
    e.stopPropagation()
    openEditModal(event)
  }

  const getEventColor = (event: CalendarEvent) => {
    if (event.colorId && GCAL_COLORS[event.colorId]) {
      return GCAL_COLORS[event.colorId]
    }
    return { background: 'var(--accent)', foreground: 'white' }
  }

  // Drag & Drop handlers
  const handleDragStart = (e: React.DragEvent, event: CalendarEvent) => {
    e.stopPropagation()
    setDraggedEvent(event)
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', event.id)
    // Add a slight delay to allow the drag image to be set
    setTimeout(() => {
      const target = e.target as HTMLElement
      target.style.opacity = '0.5'
    }, 0)
  }

  const handleDragEnd = (e: React.DragEvent) => {
    const target = e.target as HTMLElement
    target.style.opacity = '1'
    setDraggedEvent(null)
    setDropTargetDay(null)
  }

  const handleDragOver = (e: React.DragEvent, day: Date) => {
    e.preventDefault()
    e.stopPropagation()
    e.dataTransfer.dropEffect = 'move'
    if (!dropTargetDay || !isSameDay(dropTargetDay, day)) {
      setDropTargetDay(day)
    }
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    // Only clear if we're leaving the day cell entirely
    const relatedTarget = e.relatedTarget as HTMLElement
    if (!relatedTarget?.closest('[data-day-cell]')) {
      setDropTargetDay(null)
    }
  }

  const handleDrop = async (e: React.DragEvent, targetDay: Date) => {
    e.preventDefault()
    e.stopPropagation()

    if (!draggedEvent || !onMoveEvent) {
      setDraggedEvent(null)
      setDropTargetDay(null)
      return
    }

    const eventStart = new Date(draggedEvent.start)
    const eventEnd = new Date(draggedEvent.end)
    const duration = eventEnd.getTime() - eventStart.getTime()

    // Create new start date preserving the original time
    const newStart = new Date(targetDay)
    newStart.setHours(eventStart.getHours(), eventStart.getMinutes(), 0, 0)

    const newEnd = new Date(newStart.getTime() + duration)

    try {
      await onMoveEvent(draggedEvent.id, newStart, newEnd, draggedEvent.allDay)
    } catch (err) {
      console.error('Failed to move event:', err)
    }

    setDraggedEvent(null)
    setDropTargetDay(null)
  }

  return (
    <div className="flex-1 flex flex-col p-4">
      {/* Weekday headers */}
      <div className="grid grid-cols-7 gap-1 mb-2">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="text-center text-xs font-medium text-[var(--text-muted)] uppercase py-2"
          >
            {day}
          </div>
        ))}
      </div>

      {/* Days grid */}
      <div className="grid grid-cols-7 gap-1 flex-1">
        {days.map((day, index) => {
          const isCurrentMonth = isSameMonth(day, currentDate)
          const isDayToday = isToday(day)
          const isDayPast = isPast(day) && !isDayToday
          const dayKeyDates = getKeyDatesForDay(day)
          const dayEvents = getEventsForDay(day)
          const dayTasks = getTasksForDay(day)

          const isDropTarget = dropTargetDay && isSameDay(dropTargetDay, day)

          // Combine events and tasks for display limit calculation
          const totalItems = dayEvents.length + dayTasks.length

          return (
            <div
              key={index}
              data-day-cell
              onClick={() => handleDayClick(day)}
              onDoubleClick={(e) => handleDayDoubleClick(e, day)}
              onDragOver={(e) => handleDragOver(e, day)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, day)}
              className={`
                relative p-2 text-left rounded-sm transition-colors min-h-[80px] overflow-hidden cursor-pointer
                ${isDayToday ? 'day-today' : ''}
                ${isDayPast && !isDayToday ? 'day-past' : ''}
                ${!isDayPast && !isDayToday ? 'day-future hover:bg-[var(--bg-secondary)]' : ''}
                ${!isCurrentMonth ? 'opacity-40' : ''}
                ${isDropTarget ? 'ring-2 ring-[var(--accent)] ring-inset bg-[var(--accent-light)]' : ''}
              `}
            >
              <span
                className={`
                  text-sm font-mono
                  ${isDayToday ? 'font-bold' : ''}
                `}
              >
                {formatDayNumber(day)}
              </span>

              {/* Events and Tasks */}
              {totalItems > 0 && (
                <div className="mt-1 space-y-0.5">
                  {/* Events first */}
                  {dayEvents.slice(0, 2).map((event) => {
                    const color = getEventColor(event)
                    return (
                      <div
                        key={event.id}
                        draggable="true"
                        onDragStart={(e) => handleDragStart(e, event)}
                        onDragEnd={handleDragEnd}
                        onClick={(e) => handleEventClick(e, event)}
                        onMouseDown={(e) => e.stopPropagation()}
                        className="w-full text-left text-[10px] truncate px-1 py-0.5 rounded-sm hover:opacity-80 transition-opacity cursor-grab active:cursor-grabbing select-none"
                        style={{
                          backgroundColor: isDayToday ? 'rgba(255,255,255,0.2)' : color.background,
                          color: isDayToday ? 'white' : color.foreground,
                        }}
                        title={`${event.title} (drag to move)`}
                      >
                        {event.title}
                      </div>
                    )
                  })}
                  {/* Tasks after events (show remaining slots) */}
                  {dayTasks.slice(0, Math.max(0, 2 - dayEvents.length)).map((task) => (
                    <div
                      key={task.id}
                      className={`w-full text-left text-[10px] truncate px-1 py-0.5 rounded-sm flex items-center gap-1 ${
                        isDayToday
                          ? 'bg-white/10 text-white'
                          : 'bg-[var(--bg-tertiary)] text-[var(--text-primary)]'
                      }`}
                      title={task.title}
                    >
                      <button
                        onClick={(e) => handleTaskComplete(task, e)}
                        className={`w-3 h-3 rounded-sm border flex-shrink-0 hover:bg-[var(--accent)] hover:border-[var(--accent)] transition-colors ${
                          isDayToday ? 'border-white/50' : 'border-[var(--text-muted)]'
                        }`}
                        title="Complete task"
                      />
                      <span className="truncate">{task.title}</span>
                    </div>
                  ))}
                  {totalItems > 2 && (
                    <div className={`text-[10px] ${isDayToday ? 'text-white/70' : 'text-[var(--text-muted)]'}`}>
                      +{totalItems - 2} more
                    </div>
                  )}
                </div>
              )}

              {/* Key date indicators */}
              {dayKeyDates.length > 0 && (
                <div className="absolute bottom-2 left-2 right-2 flex gap-1">
                  {dayKeyDates.slice(0, 3).map((kd) => (
                    <div
                      key={kd.id}
                      className="h-1.5 flex-1 rounded-sm"
                      style={{ backgroundColor: kd.color }}
                      title={kd.title}
                    />
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Floating action button for creating events */}
      <button
        onClick={() => {
          const start = new Date(currentDate)
          start.setHours(9, 0, 0, 0)
          const end = new Date(start)
          end.setHours(10, 0, 0, 0)
          openCreateModal(start, end)
        }}
        className="fixed bottom-20 right-8 w-14 h-14 rounded-full bg-[var(--accent)] text-white text-3xl shadow-lg hover:bg-[var(--accent-dark)] transition-colors flex items-center justify-center z-20"
        title="Create event"
      >
        +
      </button>
    </div>
  )
}
