import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  isToday,
  isPast,
  differenceInDays,
  startOfYear,
  endOfYear,
  eachMonthOfInterval,
  getDaysInMonth,
} from 'date-fns'

export {
  format,
  isSameMonth,
  isSameDay,
  isToday,
  isPast,
  differenceInDays,
  getDaysInMonth,
}

// Get all days to display in a month view (including padding from prev/next months)
export function getMonthDays(date: Date): Date[] {
  const start = startOfWeek(startOfMonth(date))
  const end = endOfWeek(endOfMonth(date))
  return eachDayOfInterval({ start, end })
}

// Get all days in a week
export function getWeekDays(date: Date): Date[] {
  const start = startOfWeek(date)
  const end = endOfWeek(date)
  return eachDayOfInterval({ start, end })
}

// Get year progress as percentage
export function getYearProgress(date: Date = new Date()): number {
  const start = startOfYear(date)
  const end = endOfYear(date)
  const total = differenceInDays(end, start)
  const elapsed = differenceInDays(date, start)
  return Math.round((elapsed / total) * 100)
}

// Get days until or since a date
export function getDaysUntilOrSince(targetDate: Date): {
  days: number
  isPast: boolean
} {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(targetDate)
  target.setHours(0, 0, 0, 0)

  const diff = differenceInDays(target, today)
  return {
    days: Math.abs(diff),
    isPast: diff < 0,
  }
}

// Get all months in a year for year view
export function getYearMonths(date: Date): Date[] {
  const start = startOfYear(date)
  const end = endOfYear(date)
  return eachMonthOfInterval({ start, end })
}

// Get all days in a year organized by month
export function getYearDays(year: number): { month: Date; days: Date[] }[] {
  const yearStart = new Date(year, 0, 1)
  const months = getYearMonths(yearStart)

  return months.map((month) => ({
    month,
    days: eachDayOfInterval({
      start: startOfMonth(month),
      end: endOfMonth(month),
    }),
  }))
}

// Format helpers
export function formatMonthYear(date: Date): string {
  return format(date, 'MMMM yyyy')
}

export function formatDayOfWeek(date: Date): string {
  return format(date, 'EEE')
}

export function formatDayNumber(date: Date): string {
  return format(date, 'd')
}

export function formatFullDate(date: Date): string {
  return format(date, 'EEEE, MMMM d, yyyy')
}
