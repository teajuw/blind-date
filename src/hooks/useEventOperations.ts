'use client'

import { useState, useCallback } from 'react'
import { useCalendarStore } from '@/store/calendar'
import type { CalendarEvent, EventFormData } from '@/types'

export function useEventOperations() {
  const { events, setEvents } = useCalendarStore()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refreshEvents = useCallback(async () => {
    setIsLoading(true)
    setError(null)

    try {
      const now = new Date()
      const timeMin = new Date(now.getFullYear(), 0, 1).toISOString()
      const timeMax = new Date(now.getFullYear(), 11, 31).toISOString()

      const response = await fetch(
        `/api/calendar/events?timeMin=${timeMin}&timeMax=${timeMax}`
      )

      if (!response.ok) {
        throw new Error('Failed to fetch events')
      }

      const data = await response.json()
      const fetchedEvents: CalendarEvent[] = data.events.map((event: CalendarEvent) => ({
        ...event,
        start: new Date(event.start),
        end: new Date(event.end),
      }))

      setEvents(fetchedEvents)
    } catch (err) {
      console.error('Error refreshing events:', err)
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setIsLoading(false)
    }
  }, [setEvents])

  const createEvent = useCallback(async (formData: EventFormData) => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/calendar/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formData.title,
          description: formData.description || undefined,
          location: formData.location || undefined,
          start: formData.start.toISOString(),
          end: formData.end.toISOString(),
          allDay: formData.allDay,
          colorId: formData.colorId || undefined,
          recurrence: formData.recurrence,
          attendees: formData.attendees.length > 0 ? formData.attendees : undefined,
          addMeet: formData.addMeet,
          reminders: formData.reminders.useDefault ? undefined : formData.reminders,
          visibility: formData.visibility !== 'default' ? formData.visibility : undefined,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to create event')
      }

      const data = await response.json()
      const newEvent: CalendarEvent = {
        ...data.event,
        start: new Date(data.event.start),
        end: new Date(data.event.end),
      }

      // Optimistically add to local state
      setEvents([...events, newEvent])

      return newEvent
    } catch (err) {
      console.error('Error creating event:', err)
      setError(err instanceof Error ? err.message : 'Unknown error')
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [events, setEvents])

  const updateEvent = useCallback(async (eventId: string, formData: EventFormData) => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch(`/api/calendar/events/${eventId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formData.title,
          description: formData.description,
          location: formData.location,
          start: formData.start.toISOString(),
          end: formData.end.toISOString(),
          allDay: formData.allDay,
          colorId: formData.colorId || undefined,
          recurrence: formData.recurrence,
          attendees: formData.attendees,
          addMeet: formData.addMeet,
          reminders: formData.reminders,
          visibility: formData.visibility,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to update event')
      }

      const data = await response.json()
      const updatedEvent: CalendarEvent = {
        ...data.event,
        start: new Date(data.event.start),
        end: new Date(data.event.end),
      }

      // Optimistically update local state
      setEvents(events.map((e) => (e.id === eventId ? updatedEvent : e)))

      return updatedEvent
    } catch (err) {
      console.error('Error updating event:', err)
      setError(err instanceof Error ? err.message : 'Unknown error')
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [events, setEvents])

  const deleteEvent = useCallback(async (eventId: string, sendUpdates = false) => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch(
        `/api/calendar/events/${eventId}?sendUpdates=${sendUpdates}`,
        { method: 'DELETE' }
      )

      if (!response.ok) {
        throw new Error('Failed to delete event')
      }

      // Optimistically remove from local state
      setEvents(events.filter((e) => e.id !== eventId))
    } catch (err) {
      console.error('Error deleting event:', err)
      setError(err instanceof Error ? err.message : 'Unknown error')
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [events, setEvents])

  const quickAddEvent = useCallback(async (text: string) => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/calendar/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quickAdd: true, text }),
      })

      if (!response.ok) {
        throw new Error('Failed to quick add event')
      }

      const data = await response.json()
      const newEvent: CalendarEvent = {
        ...data.event,
        start: new Date(data.event.start),
        end: new Date(data.event.end),
      }

      // Add to local state
      setEvents([...events, newEvent])

      return newEvent
    } catch (err) {
      console.error('Error quick adding event:', err)
      setError(err instanceof Error ? err.message : 'Unknown error')
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [events, setEvents])

  const moveEvent = useCallback(async (
    eventId: string,
    newStart: Date,
    newEnd: Date,
    allDay: boolean
  ) => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch(`/api/calendar/events/${eventId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          start: newStart.toISOString(),
          end: newEnd.toISOString(),
          allDay,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to move event')
      }

      const data = await response.json()
      const updatedEvent: CalendarEvent = {
        ...data.event,
        start: new Date(data.event.start),
        end: new Date(data.event.end),
      }

      // Optimistically update local state
      setEvents(events.map((e) => (e.id === eventId ? updatedEvent : e)))

      return updatedEvent
    } catch (err) {
      console.error('Error moving event:', err)
      setError(err instanceof Error ? err.message : 'Unknown error')
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [events, setEvents])

  const createTask = useCallback(async (title: string, due?: Date, listId?: string) => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          due: due?.toISOString(),
          listId: listId || '@default',
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to create task')
      }

      const data = await response.json()
      return data.task
    } catch (err) {
      console.error('Error creating task:', err)
      setError(err instanceof Error ? err.message : 'Unknown error')
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [])

  return {
    isLoading,
    error,
    createEvent,
    updateEvent,
    deleteEvent,
    quickAddEvent,
    moveEvent,
    createTask,
    refreshEvents,
  }
}
