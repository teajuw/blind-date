import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'

// POST - Create new task list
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
    const { title } = body

    if (!title) {
      return NextResponse.json(
        { error: 'Missing required field: title' },
        { status: 400 }
      )
    }

    const response = await fetch('https://tasks.googleapis.com/tasks/v1/users/@me/lists', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ title }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Google Tasks API error:', response.status, errorText)
      return NextResponse.json(
        { error: 'Failed to create task list' },
        { status: response.status }
      )
    }

    const taskList = await response.json()
    return NextResponse.json({ taskList })
  } catch (error) {
    console.error('Error creating task list:', error)
    return NextResponse.json(
      { error: 'Failed to create task list' },
      { status: 500 }
    )
  }
}
