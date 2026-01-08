import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import {
  getCalendarEvent,
  updateCalendarEvent,
  deleteCalendarEvent,
} from '@/lib/google-calendar'

// GET - Get single event
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ eventId: string }> }
) {
  try {
    const session = await auth()
    const { eventId } = await params

    if (!session?.accessToken) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      )
    }

    const event = await getCalendarEvent(session.accessToken, eventId)
    return NextResponse.json({ event })
  } catch (error) {
    console.error('Error getting event:', error)
    return NextResponse.json(
      { error: 'Failed to get event' },
      { status: 500 }
    )
  }
}

// PATCH - Update event
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ eventId: string }> }
) {
  try {
    const session = await auth()
    const { eventId } = await params

    if (!session?.accessToken) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const {
      title,
      description,
      location,
      start,
      end,
      allDay,
      colorId,
      recurrence,
      attendees,
      addMeet,
      removeMeet,
      reminders,
      visibility,
    } = body

    const event = await updateCalendarEvent(session.accessToken, eventId, {
      title,
      description,
      location,
      start: start ? new Date(start) : undefined,
      end: end ? new Date(end) : undefined,
      allDay,
      colorId,
      recurrence,
      attendees,
      addMeet,
      removeMeet,
      reminders,
      visibility,
    })

    return NextResponse.json({ event })
  } catch (error) {
    console.error('Error updating event:', error)
    return NextResponse.json(
      { error: 'Failed to update event' },
      { status: 500 }
    )
  }
}

// DELETE - Delete event
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ eventId: string }> }
) {
  try {
    const session = await auth()
    const { eventId } = await params

    if (!session?.accessToken) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      )
    }

    const searchParams = request.nextUrl.searchParams
    const sendUpdates = searchParams.get('sendUpdates') === 'true'

    await deleteCalendarEvent(session.accessToken, eventId, sendUpdates)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting event:', error)
    return NextResponse.json(
      { error: 'Failed to delete event' },
      { status: 500 }
    )
  }
}
