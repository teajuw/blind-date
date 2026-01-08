'use client'

import { useEffect, useState } from 'react'
import { useSession, signIn } from 'next-auth/react'
import { useCalendarStore } from '@/store/calendar'
import type { CalendarEvent } from '@/types'

export function useCalendarEvents() {
  const { data: session, status } = useSession()
  const { setEvents } = useCalendarStore()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchEvents() {
      if (status !== 'authenticated' || !session?.accessToken) {
        return
      }

      // Handle token refresh error - require re-authentication
      if (session.error === 'RefreshAccessTokenError') {
        setError('Session expired. Please sign in again.')
        signIn('google')
        return
      }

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
          const errorData = await response.json().catch(() => ({}))
          throw new Error(errorData.error || 'Failed to fetch events')
        }

        const data = await response.json()

        // Convert date strings back to Date objects
        const events: CalendarEvent[] = data.events.map((event: any) => ({
          ...event,
          start: new Date(event.start),
          end: new Date(event.end),
        }))

        setEvents(events)
      } catch (err) {
        console.error('Error fetching events:', err)
        setError(err instanceof Error ? err.message : 'Unknown error')
      } finally {
        setIsLoading(false)
      }
    }

    fetchEvents()
  }, [session?.accessToken, session?.error, status, setEvents])

  return { isLoading, error }
}
