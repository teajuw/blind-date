import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { fetchTasks, fetchTaskLists, createTask } from '@/lib/google-calendar'

// GET - Fetch tasks and task lists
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
    const listId = searchParams.get('listId') || '@default'
    const showCompleted = searchParams.get('showCompleted') === 'true'
    const listsOnly = searchParams.get('listsOnly') === 'true'

    if (listsOnly) {
      const taskLists = await fetchTaskLists(session.accessToken)
      return NextResponse.json({ taskLists })
    }

    const [tasks, taskLists] = await Promise.all([
      fetchTasks(session.accessToken, listId, showCompleted),
      fetchTaskLists(session.accessToken),
    ])

    return NextResponse.json({ tasks, taskLists })
  } catch (error) {
    console.error('Error fetching tasks:', error)
    return NextResponse.json(
      { error: 'Failed to fetch tasks' },
      { status: 500 }
    )
  }
}

// POST - Create task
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
    const { title, notes, due, listId } = body

    if (!title) {
      return NextResponse.json(
        { error: 'Missing required field: title' },
        { status: 400 }
      )
    }

    const task = await createTask(
      session.accessToken,
      {
        title,
        notes,
        due: due ? new Date(due) : undefined,
      },
      listId || '@default'
    )

    return NextResponse.json({ task })
  } catch (error) {
    console.error('Error creating task:', error)
    return NextResponse.json(
      { error: 'Failed to create task' },
      { status: 500 }
    )
  }
}
