// Core data types for Blind Date

export interface User {
  id: string
  email: string
  name: string
  image?: string
  createdAt: Date
}

export interface KeyDate {
  id: string
  userId: string
  title: string
  date: Date
  type: 'countdown' | 'countup'
  color: string
  isActive: boolean
  createdAt: Date
}

export interface Focus {
  id: string
  userId: string
  title: string
  color: string
  isActive: boolean
  createdAt: Date
}

export interface CalendarEvent {
  id: string
  title: string
  description?: string
  start: Date
  end: Date
  allDay: boolean
  color?: string
  colorId?: string
  calendarId: string
  location?: string
  recurrence?: string[]
  attendees?: EventAttendee[]
  conferenceData?: ConferenceData
  reminders?: EventReminders
  status?: 'confirmed' | 'tentative' | 'cancelled'
  visibility?: 'default' | 'public' | 'private' | 'confidential'
  busy?: boolean
}

export interface EventAttendee {
  email: string
  displayName?: string
  responseStatus?: 'needsAction' | 'declined' | 'tentative' | 'accepted'
  organizer?: boolean
  self?: boolean
}

export interface ConferenceData {
  conferenceId?: string
  conferenceSolution?: {
    name: string
    iconUri?: string
  }
  entryPoints?: {
    entryPointType: 'video' | 'phone' | 'sip' | 'more'
    uri: string
    label?: string
  }[]
}

export interface EventReminders {
  useDefault: boolean
  overrides?: {
    method: 'email' | 'popup'
    minutes: number
  }[]
}

// Google Calendar color palette (colorId -> hex)
export const GCAL_COLORS: Record<string, { background: string; foreground: string }> = {
  '1': { background: '#7986cb', foreground: '#1d1d1d' }, // Lavender
  '2': { background: '#33b679', foreground: '#1d1d1d' }, // Sage
  '3': { background: '#8e24aa', foreground: '#ffffff' }, // Grape
  '4': { background: '#e67c73', foreground: '#1d1d1d' }, // Flamingo
  '5': { background: '#f6bf26', foreground: '#1d1d1d' }, // Banana
  '6': { background: '#f4511e', foreground: '#ffffff' }, // Tangerine
  '7': { background: '#039be5', foreground: '#ffffff' }, // Peacock
  '8': { background: '#616161', foreground: '#ffffff' }, // Graphite
  '9': { background: '#3f51b5', foreground: '#ffffff' }, // Blueberry
  '10': { background: '#0b8043', foreground: '#ffffff' }, // Basil
  '11': { background: '#d50000', foreground: '#ffffff' }, // Tomato
}

// Recurrence rule presets
export const RECURRENCE_PRESETS = [
  { label: 'Does not repeat', value: null },
  { label: 'Daily', value: 'RRULE:FREQ=DAILY' },
  { label: 'Weekly', value: 'RRULE:FREQ=WEEKLY' },
  { label: 'Monthly', value: 'RRULE:FREQ=MONTHLY' },
  { label: 'Yearly', value: 'RRULE:FREQ=YEARLY' },
  { label: 'Every weekday', value: 'RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR' },
] as const

// Event form data for create/edit
export interface EventFormData {
  title: string
  description: string
  location: string
  start: Date
  end: Date
  allDay: boolean
  colorId: string
  recurrence: string | null
  addMeet: boolean
  reminders: {
    useDefault: boolean
    overrides?: { method: 'email' | 'popup'; minutes: number }[]
  }
  attendees: string[] // email addresses
  visibility: 'default' | 'public' | 'private'
}

// Task types for Google Tasks integration
export interface Task {
  id: string
  title: string
  notes?: string
  due?: Date
  status: 'needsAction' | 'completed'
  completed?: Date
  taskListId: string
}

export interface TaskList {
  id: string
  title: string
}

// Google Calendar metadata
export interface GoogleCalendar {
  id: string
  summary: string
  description?: string
  backgroundColor: string
  foregroundColor: string
  primary?: boolean
  selected: boolean // local state for visibility toggle
}

// LLM extracted event data
export interface ExtractedEventData {
  title: string
  description?: string
  location?: string
  startDate: string // ISO string
  endDate?: string // ISO string
  allDay?: boolean
  attendees?: string[]
  confidence: number // 0-1 confidence score
}

// Notification/Roundup types
export interface Roundup {
  id: string
  type: 'daily' | 'weekly' | 'monthly'
  generatedAt: Date
  content: {
    summary: string
    eventCount: number
    busyHours: number
    keyDates: { title: string; daysUntil: number }[]
    focusSuggestion?: string
    warnings?: string[]
  }
}

// LLM Provider config
export type LLMProvider = 'anthropic' | 'google' | 'groq' | 'openai'

export interface LLMConfig {
  provider: LLMProvider
  apiKey: string
  model?: string
}

export type ViewMode = 'month' | 'week' | 'day' | 'year'

export interface CalendarState {
  currentDate: Date
  viewMode: ViewMode
  events: CalendarEvent[]
  keyDates: KeyDate[]
  focuses: Focus[]
  activeFocusId: string | null
}

// Color options for key dates and focuses
export const COLORS = [
  { name: 'Red', value: '#C54B4B' },
  { name: 'Blue', value: '#4B7BC5' },
  { name: 'Green', value: '#4BC57B' },
  { name: 'Purple', value: '#7B4BC5' },
  { name: 'Orange', value: '#C5944B' },
  { name: 'Teal', value: '#4BC5B8' },
] as const

// Key date templates
export const KEY_DATE_TEMPLATES = [
  { name: 'Birthday', icon: '🎂', type: 'countdown' as const },
  { name: 'Deadline', icon: '⏰', type: 'countdown' as const },
  { name: 'Anniversary', icon: '💫', type: 'countup' as const },
  { name: 'Milestone', icon: '🎯', type: 'countup' as const },
  { name: 'Goal', icon: '🏁', type: 'countdown' as const },
] as const
