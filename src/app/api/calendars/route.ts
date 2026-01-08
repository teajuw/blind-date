import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import {
  fetchCalendarList,
  fetchEventsFromMultipleCalendars,
  createCalendar,
  updateCalendarSettings,
  deleteCalendar,
} from '@/lib/google-calendar'

// GET - Fetch calendar list or events from multiple calendars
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
    const listOnly = searchParams.get('listOnly') === 'true'

    if (listOnly) {
      // Just return the calendar list
      const calendars = await fetchCalendarList(session.accessToken)
      return NextResponse.json({ calendars })
    }

    // Fetch events from specified calendars
    const calendarIds = searchParams.get('calendarIds')?.split(',') || ['primary']
    const timeMin = searchParams.get('timeMin')
    const timeMax = searchParams.get('timeMax')

    const events = await fetchEventsFromMultipleCalendars(
      session.accessToken,
      calendarIds,
      timeMin ? new Date(timeMin) : undefined,
      timeMax ? new Date(timeMax) : undefined
    )

    return NextResponse.json({ events })
  } catch (error) {
    console.error('Error in calendars API:', error)
    return NextResponse.json(
      { error: 'Failed to fetch calendars' },
      { status: 500 }
    )
  }
}

// POST - Create a new calendar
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
    const { summary, description } = body

    if (!summary) {
      return NextResponse.json(
        { error: 'Missing required field: summary' },
        { status: 400 }
      )
    }

    const calendar = await createCalendar(session.accessToken, summary, description)
    return NextResponse.json({ calendar })
  } catch (error) {
    console.error('Error creating calendar:', error)
    return NextResponse.json(
      { error: 'Failed to create calendar' },
      { status: 500 }
    )
  }
}

// PATCH - Update calendar settings
export async function PATCH(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.accessToken) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { calendarId, summary, description, backgroundColor } = body

    if (!calendarId) {
      return NextResponse.json(
        { error: 'Missing required field: calendarId' },
        { status: 400 }
      )
    }

    const calendar = await updateCalendarSettings(session.accessToken, calendarId, {
      summary,
      description,
      backgroundColor,
    })

    return NextResponse.json({ calendar })
  } catch (error) {
    console.error('Error updating calendar:', error)
    return NextResponse.json(
      { error: 'Failed to update calendar' },
      { status: 500 }
    )
  }
}

// DELETE - Delete a calendar
export async function DELETE(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.accessToken) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      )
    }

    const searchParams = request.nextUrl.searchParams
    const calendarId = searchParams.get('calendarId')

    if (!calendarId) {
      return NextResponse.json(
        { error: 'Missing required parameter: calendarId' },
        { status: 400 }
      )
    }

    await deleteCalendar(session.accessToken, calendarId)
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting calendar:', error)
    return NextResponse.json(
      { error: 'Failed to delete calendar' },
      { status: 500 }
    )
  }
}
