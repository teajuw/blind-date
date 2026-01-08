'use client'

import { useCalendarStore } from '@/store/calendar'
import { MonthView } from './MonthView'
import { WeekView } from './WeekView'
import { DayView } from './DayView'
import { YearView } from './YearView'

interface CalendarProps {
  onMoveEvent?: (eventId: string, newStart: Date, newEnd: Date, allDay: boolean) => Promise<unknown>
}

export function Calendar({ onMoveEvent }: CalendarProps) {
  const { viewMode } = useCalendarStore()

  return (
    <main className="flex-1 flex flex-col bg-[var(--bg-primary)] overflow-hidden">
      {viewMode === 'month' && <MonthView onMoveEvent={onMoveEvent} />}
      {viewMode === 'week' && <WeekView />}
      {viewMode === 'day' && <DayView />}
      {viewMode === 'year' && <YearView />}
    </main>
  )
}
