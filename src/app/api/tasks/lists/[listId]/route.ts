import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'

// DELETE - Delete a task list
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ listId: string }> }
) {
  try {
    const session = await auth()

    if (!session?.accessToken) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      )
    }

    const { listId } = await params

    const response = await fetch(
      `https://tasks.googleapis.com/tasks/v1/users/@me/lists/${listId}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${session.accessToken}`,
        },
      }
    )

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Google Tasks API error:', response.status, errorText)
      return NextResponse.json(
        { error: 'Failed to delete task list' },
        { status: response.status }
      )
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting task list:', error)
    return NextResponse.json(
      { error: 'Failed to delete task list' },
      { status: 500 }
    )
  }
}

// PATCH - Update a task list (rename)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ listId: string }> }
) {
  try {
    const session = await auth()

    if (!session?.accessToken) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      )
    }

    const { listId } = await params
    const body = await request.json()
    const { title } = body

    if (!title) {
      return NextResponse.json(
        { error: 'Missing required field: title' },
        { status: 400 }
      )
    }

    const response = await fetch(
      `https://tasks.googleapis.com/tasks/v1/users/@me/lists/${listId}`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${session.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title }),
      }
    )

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Google Tasks API error:', response.status, errorText)
      return NextResponse.json(
        { error: 'Failed to update task list' },
        { status: response.status }
      )
    }

    const taskList = await response.json()
    return NextResponse.json({ taskList })
  } catch (error) {
    console.error('Error updating task list:', error)
    return NextResponse.json(
      { error: 'Failed to update task list' },
      { status: 500 }
    )
  }
}
