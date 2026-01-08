import { google, calendar_v3 } from 'googleapis'
import type { CalendarEvent, EventAttendee, Task, TaskList, GoogleCalendar } from '@/types'

export function getGoogleCalendarClient(accessToken: string) {
  const auth = new google.auth.OAuth2()
  auth.setCredentials({ access_token: accessToken })
  return google.calendar({ version: 'v3', auth })
}

export function getGoogleTasksClient(accessToken: string) {
  const auth = new google.auth.OAuth2()
  auth.setCredentials({ access_token: accessToken })
  return google.tasks({ version: 'v1', auth })
}

// Transform Google Calendar event to our CalendarEvent type
function transformEvent(event: calendar_v3.Schema$Event): CalendarEvent {
  return {
    id: event.id || '',
    title: event.summary || 'Untitled',
    description: event.description || undefined,
    start: new Date(event.start?.dateTime || event.start?.date || ''),
    end: new Date(event.end?.dateTime || event.end?.date || ''),
    allDay: !event.start?.dateTime,
    color: event.colorId || undefined,
    colorId: event.colorId || undefined,
    calendarId: 'primary',
    location: event.location || undefined,
    recurrence: event.recurrence || undefined,
    attendees: event.attendees?.map((a) => ({
      email: a.email || '',
      displayName: a.displayName || undefined,
      responseStatus: a.responseStatus as EventAttendee['responseStatus'],
      organizer: a.organizer || undefined,
      self: a.self || undefined,
    })),
    conferenceData: event.conferenceData
      ? {
          conferenceId: event.conferenceData.conferenceId || undefined,
          conferenceSolution: event.conferenceData.conferenceSolution
            ? {
                name: event.conferenceData.conferenceSolution.name || '',
                iconUri: event.conferenceData.conferenceSolution.iconUri || undefined,
              }
            : undefined,
          entryPoints: event.conferenceData.entryPoints?.map((ep) => ({
            entryPointType: ep.entryPointType as 'video' | 'phone' | 'sip' | 'more',
            uri: ep.uri || '',
            label: ep.label || undefined,
          })),
        }
      : undefined,
    reminders: event.reminders
      ? {
          useDefault: event.reminders.useDefault || false,
          overrides: event.reminders.overrides?.map((o) => ({
            method: o.method as 'email' | 'popup',
            minutes: o.minutes || 0,
          })),
        }
      : undefined,
    status: event.status as CalendarEvent['status'],
    visibility: event.visibility as CalendarEvent['visibility'],
    busy: event.transparency !== 'transparent',
  }
}

export async function fetchCalendarEvents(
  accessToken: string,
  timeMin?: Date,
  timeMax?: Date
): Promise<CalendarEvent[]> {
  const calendar = getGoogleCalendarClient(accessToken)

  const now = new Date()
  const defaultTimeMin = new Date(now.getFullYear(), 0, 1) // Start of year
  const defaultTimeMax = new Date(now.getFullYear(), 11, 31) // End of year

  try {
    const response = await calendar.events.list({
      calendarId: 'primary',
      timeMin: (timeMin || defaultTimeMin).toISOString(),
      timeMax: (timeMax || defaultTimeMax).toISOString(),
      singleEvents: true,
      orderBy: 'startTime',
      maxResults: 2500,
    })

    const events = response.data.items || []
    return events.map(transformEvent)
  } catch (error) {
    console.error('Error fetching calendar events:', error)
    throw error
  }
}

export interface CreateEventParams {
  title: string
  description?: string
  location?: string
  start: Date
  end: Date
  allDay?: boolean
  colorId?: string
  recurrence?: string | null
  attendees?: string[]
  addMeet?: boolean
  reminders?: {
    useDefault: boolean
    overrides?: { method: 'email' | 'popup'; minutes: number }[]
  }
  visibility?: 'default' | 'public' | 'private'
}

export async function createCalendarEvent(
  accessToken: string,
  event: CreateEventParams
): Promise<CalendarEvent> {
  const calendar = getGoogleCalendarClient(accessToken)

  const requestBody: calendar_v3.Schema$Event = {
    summary: event.title,
    description: event.description,
    location: event.location,
    start: event.allDay
      ? { date: event.start.toISOString().split('T')[0] }
      : { dateTime: event.start.toISOString() },
    end: event.allDay
      ? { date: event.end.toISOString().split('T')[0] }
      : { dateTime: event.end.toISOString() },
    colorId: event.colorId || undefined,
    recurrence: event.recurrence ? [event.recurrence] : undefined,
    attendees: event.attendees?.map((email) => ({ email })),
    reminders: event.reminders,
    visibility: event.visibility,
  }

  // Add Google Meet if requested
  if (event.addMeet) {
    requestBody.conferenceData = {
      createRequest: {
        requestId: crypto.randomUUID(),
        conferenceSolutionKey: { type: 'hangoutsMeet' },
      },
    }
  }

  try {
    const response = await calendar.events.insert({
      calendarId: 'primary',
      requestBody,
      conferenceDataVersion: event.addMeet ? 1 : 0,
      sendUpdates: event.attendees?.length ? 'all' : 'none',
    })

    return transformEvent(response.data)
  } catch (error) {
    console.error('Error creating calendar event:', error)
    throw error
  }
}

export interface UpdateEventParams {
  title?: string
  description?: string
  location?: string
  start?: Date
  end?: Date
  allDay?: boolean
  colorId?: string
  recurrence?: string | null
  attendees?: string[]
  addMeet?: boolean
  removeMeet?: boolean
  reminders?: {
    useDefault: boolean
    overrides?: { method: 'email' | 'popup'; minutes: number }[]
  }
  visibility?: 'default' | 'public' | 'private'
}

export async function updateCalendarEvent(
  accessToken: string,
  eventId: string,
  updates: UpdateEventParams
): Promise<CalendarEvent> {
  const calendar = getGoogleCalendarClient(accessToken)

  const requestBody: calendar_v3.Schema$Event = {}

  if (updates.title !== undefined) requestBody.summary = updates.title
  if (updates.description !== undefined) requestBody.description = updates.description
  if (updates.location !== undefined) requestBody.location = updates.location
  if (updates.colorId !== undefined) requestBody.colorId = updates.colorId
  if (updates.visibility !== undefined) requestBody.visibility = updates.visibility
  if (updates.reminders !== undefined) requestBody.reminders = updates.reminders

  if (updates.start !== undefined) {
    requestBody.start = updates.allDay
      ? { date: updates.start.toISOString().split('T')[0] }
      : { dateTime: updates.start.toISOString() }
  }

  if (updates.end !== undefined) {
    requestBody.end = updates.allDay
      ? { date: updates.end.toISOString().split('T')[0] }
      : { dateTime: updates.end.toISOString() }
  }

  if (updates.recurrence !== undefined) {
    requestBody.recurrence = updates.recurrence ? [updates.recurrence] : []
  }

  if (updates.attendees !== undefined) {
    requestBody.attendees = updates.attendees.map((email) => ({ email }))
  }

  // Handle Google Meet
  if (updates.addMeet) {
    requestBody.conferenceData = {
      createRequest: {
        requestId: crypto.randomUUID(),
        conferenceSolutionKey: { type: 'hangoutsMeet' },
      },
    }
  } else if (updates.removeMeet) {
    requestBody.conferenceData = null as unknown as calendar_v3.Schema$ConferenceData
  }

  try {
    const response = await calendar.events.patch({
      calendarId: 'primary',
      eventId,
      requestBody,
      conferenceDataVersion: updates.addMeet ? 1 : 0,
      sendUpdates: updates.attendees?.length ? 'all' : 'none',
    })

    return transformEvent(response.data)
  } catch (error) {
    console.error('Error updating calendar event:', error)
    throw error
  }
}

export async function deleteCalendarEvent(
  accessToken: string,
  eventId: string,
  sendUpdates: boolean = false
): Promise<void> {
  const calendar = getGoogleCalendarClient(accessToken)

  try {
    await calendar.events.delete({
      calendarId: 'primary',
      eventId,
      sendUpdates: sendUpdates ? 'all' : 'none',
    })
  } catch (error) {
    console.error('Error deleting calendar event:', error)
    throw error
  }
}

// Quick add - uses Google's natural language parsing
export async function quickAddEvent(
  accessToken: string,
  text: string
): Promise<CalendarEvent> {
  const calendar = getGoogleCalendarClient(accessToken)

  try {
    const response = await calendar.events.quickAdd({
      calendarId: 'primary',
      text,
    })

    return transformEvent(response.data)
  } catch (error) {
    console.error('Error quick adding event:', error)
    throw error
  }
}

// Move event to a different time (for drag and drop)
export async function moveEvent(
  accessToken: string,
  eventId: string,
  newStart: Date,
  newEnd: Date,
  allDay: boolean
): Promise<CalendarEvent> {
  return updateCalendarEvent(accessToken, eventId, {
    start: newStart,
    end: newEnd,
    allDay,
  })
}

// Get a single event by ID
export async function getCalendarEvent(
  accessToken: string,
  eventId: string
): Promise<CalendarEvent> {
  const calendar = getGoogleCalendarClient(accessToken)

  try {
    const response = await calendar.events.get({
      calendarId: 'primary',
      eventId,
    })

    return transformEvent(response.data)
  } catch (error) {
    console.error('Error getting calendar event:', error)
    throw error
  }
}

// ============= Multi-Calendar Support =============

export async function fetchCalendarList(accessToken: string): Promise<GoogleCalendar[]> {
  const calendar = getGoogleCalendarClient(accessToken)

  try {
    const response = await calendar.calendarList.list()
    return (response.data.items || []).map((cal) => ({
      id: cal.id || '',
      summary: cal.summary || 'Untitled',
      description: cal.description || undefined,
      backgroundColor: cal.backgroundColor || '#4285f4',
      foregroundColor: cal.foregroundColor || '#ffffff',
      primary: cal.primary || false,
      selected: cal.selected || false,
    }))
  } catch (error) {
    console.error('Error fetching calendar list:', error)
    throw error
  }
}

export async function createCalendar(
  accessToken: string,
  summary: string,
  description?: string
): Promise<GoogleCalendar> {
  const calendar = getGoogleCalendarClient(accessToken)

  try {
    const response = await calendar.calendars.insert({
      requestBody: {
        summary,
        description,
      },
    })

    return {
      id: response.data.id || '',
      summary: response.data.summary || summary,
      description: response.data.description || undefined,
      backgroundColor: '#4285f4',
      foregroundColor: '#ffffff',
      primary: false,
      selected: true,
    }
  } catch (error) {
    console.error('Error creating calendar:', error)
    throw error
  }
}

export async function updateCalendarSettings(
  accessToken: string,
  calendarId: string,
  updates: {
    summary?: string
    description?: string
    backgroundColor?: string
  }
): Promise<GoogleCalendar> {
  const calendar = getGoogleCalendarClient(accessToken)

  try {
    // Update the calendar list entry (for colors and display settings)
    const response = await calendar.calendarList.patch({
      calendarId,
      requestBody: {
        backgroundColor: updates.backgroundColor,
      },
    })

    // Update the calendar itself (for name/description)
    if (updates.summary || updates.description !== undefined) {
      await calendar.calendars.patch({
        calendarId,
        requestBody: {
          summary: updates.summary,
          description: updates.description,
        },
      })
    }

    return {
      id: response.data.id || calendarId,
      summary: updates.summary || response.data.summary || 'Untitled',
      description: updates.description ?? response.data.description ?? undefined,
      backgroundColor: response.data.backgroundColor || '#4285f4',
      foregroundColor: response.data.foregroundColor || '#ffffff',
      primary: response.data.primary || false,
      selected: response.data.selected || false,
    }
  } catch (error) {
    console.error('Error updating calendar settings:', error)
    throw error
  }
}

export async function deleteCalendar(
  accessToken: string,
  calendarId: string
): Promise<void> {
  const calendar = getGoogleCalendarClient(accessToken)

  try {
    await calendar.calendars.delete({ calendarId })
  } catch (error) {
    console.error('Error deleting calendar:', error)
    throw error
  }
}

export async function fetchEventsFromMultipleCalendars(
  accessToken: string,
  calendarIds: string[],
  timeMin?: Date,
  timeMax?: Date
): Promise<CalendarEvent[]> {
  const calendar = getGoogleCalendarClient(accessToken)

  const now = new Date()
  const defaultTimeMin = new Date(now.getFullYear(), 0, 1)
  const defaultTimeMax = new Date(now.getFullYear(), 11, 31)

  try {
    const allEvents: CalendarEvent[] = []

    // Fetch events from each calendar in parallel
    const results = await Promise.allSettled(
      calendarIds.map(async (calendarId) => {
        const response = await calendar.events.list({
          calendarId,
          timeMin: (timeMin || defaultTimeMin).toISOString(),
          timeMax: (timeMax || defaultTimeMax).toISOString(),
          singleEvents: true,
          orderBy: 'startTime',
          maxResults: 2500,
        })

        return (response.data.items || []).map((event) => ({
          ...transformEvent(event),
          calendarId,
        }))
      })
    )

    // Collect successful results
    for (const result of results) {
      if (result.status === 'fulfilled') {
        allEvents.push(...result.value)
      }
    }

    // Sort by start time
    allEvents.sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())

    return allEvents
  } catch (error) {
    console.error('Error fetching events from multiple calendars:', error)
    throw error
  }
}

// ============= Google Tasks API =============

export async function fetchTaskLists(accessToken: string): Promise<TaskList[]> {
  const tasks = getGoogleTasksClient(accessToken)

  try {
    const response = await tasks.tasklists.list()
    return (response.data.items || []).map((list) => ({
      id: list.id || '',
      title: list.title || 'Untitled',
    }))
  } catch (error) {
    console.error('Error fetching task lists:', error)
    throw error
  }
}

export async function fetchTasks(
  accessToken: string,
  taskListId: string = '@default',
  showCompleted: boolean = false
): Promise<Task[]> {
  const tasks = getGoogleTasksClient(accessToken)

  try {
    const response = await tasks.tasks.list({
      tasklist: taskListId,
      showCompleted,
      showHidden: false,
    })

    return (response.data.items || []).map((task) => ({
      id: task.id || '',
      title: task.title || 'Untitled',
      notes: task.notes || undefined,
      due: task.due ? new Date(task.due) : undefined,
      status: task.status as Task['status'],
      completed: task.completed ? new Date(task.completed) : undefined,
      taskListId,
    }))
  } catch (error) {
    console.error('Error fetching tasks:', error)
    throw error
  }
}

export async function createTask(
  accessToken: string,
  task: { title: string; notes?: string; due?: Date },
  taskListId: string = '@default'
): Promise<Task> {
  const tasks = getGoogleTasksClient(accessToken)

  try {
    const response = await tasks.tasks.insert({
      tasklist: taskListId,
      requestBody: {
        title: task.title,
        notes: task.notes,
        due: task.due?.toISOString(),
      },
    })

    return {
      id: response.data.id || '',
      title: response.data.title || '',
      notes: response.data.notes || undefined,
      due: response.data.due ? new Date(response.data.due) : undefined,
      status: response.data.status as Task['status'],
      taskListId,
    }
  } catch (error) {
    console.error('Error creating task:', error)
    throw error
  }
}

export async function updateTask(
  accessToken: string,
  taskId: string,
  updates: { title?: string; notes?: string; due?: Date; status?: Task['status'] },
  taskListId: string = '@default'
): Promise<Task> {
  const tasks = getGoogleTasksClient(accessToken)

  try {
    const response = await tasks.tasks.patch({
      tasklist: taskListId,
      task: taskId,
      requestBody: {
        title: updates.title,
        notes: updates.notes,
        due: updates.due?.toISOString(),
        status: updates.status,
      },
    })

    return {
      id: response.data.id || '',
      title: response.data.title || '',
      notes: response.data.notes || undefined,
      due: response.data.due ? new Date(response.data.due) : undefined,
      status: response.data.status as Task['status'],
      completed: response.data.completed ? new Date(response.data.completed) : undefined,
      taskListId,
    }
  } catch (error) {
    console.error('Error updating task:', error)
    throw error
  }
}

export async function completeTask(
  accessToken: string,
  taskId: string,
  taskListId: string = '@default'
): Promise<Task> {
  return updateTask(accessToken, taskId, { status: 'completed' }, taskListId)
}

export async function deleteTask(
  accessToken: string,
  taskId: string,
  taskListId: string = '@default'
): Promise<void> {
  const tasks = getGoogleTasksClient(accessToken)

  try {
    await tasks.tasks.delete({
      tasklist: taskListId,
      task: taskId,
    })
  } catch (error) {
    console.error('Error deleting task:', error)
    throw error
  }
}
