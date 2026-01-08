import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import {
  fetchCalendarEvents,
  createCalendarEvent,
  quickAddEvent,
} from '@/lib/google-calendar'

// GET - Fetch events
export async function GET(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.accessToken) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      )
    }

    const searchParams = request.nextUrl.searchParams
    const timeMin = searchParams.get('timeMin')
    const timeMax = searchParams.get('timeMax')

    const events = await fetchCalendarEvents(
      session.accessToken,
      timeMin ? new Date(timeMin) : undefined,
      timeMax ? new Date(timeMax) : undefined
    )

    return NextResponse.json({ events })
  } catch (error: unknown) {
    console.error('Error fetching events:', error)
    const errorMessage = error instanceof Error ? error.message : 'Failed to fetch events'
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    )
  }
}

// POST - Create event
export async function POST(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.accessToken) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      )
    }

    const body = await request.json()

    // Check if this is a quick add request
    if (body.quickAdd && body.text) {
      const event = await quickAddEvent(session.accessToken, body.text)
      return NextResponse.json({ event })
    }

    // Regular event creation
    const { title, description, location, start, end, allDay, colorId, recurrence, attendees, addMeet, reminders, visibility } = body

    if (!title || !start || !end) {
      return NextResponse.json(
        { error: 'Missing required fields: title, start, end' },
        { status: 400 }
      )
    }

    const event = await createCalendarEvent(session.accessToken, {
      title,
      description,
      location,
      start: new Date(start),
      end: new Date(end),
      allDay,
      colorId,
      recurrence,
      attendees,
      addMeet,
      reminders,
      visibility,
    })

    return NextResponse.json({ event })
  } catch (error) {
    console.error('Error creating event:', error)
    return NextResponse.json(
      { error: 'Failed to create event' },
      { status: 500 }
    )
  }
}
