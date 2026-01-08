import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { updateTask, deleteTask, completeTask } from '@/lib/google-calendar'

// PATCH - Update task
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const session = await auth()
    const { taskId } = await params

    if (!session?.accessToken) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { title, notes, due, status, listId, complete } = body

    // Shortcut for completing task
    if (complete) {
      const task = await completeTask(
        session.accessToken,
        taskId,
        listId || '@default'
      )
      return NextResponse.json({ task })
    }

    const task = await updateTask(
      session.accessToken,
      taskId,
      {
        title,
        notes,
        due: due ? new Date(due) : undefined,
        status,
      },
      listId || '@default'
    )

    return NextResponse.json({ task })
  } catch (error) {
    console.error('Error updating task:', error)
    return NextResponse.json(
      { error: 'Failed to update task' },
      { status: 500 }
    )
  }
}

// DELETE - Delete task
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const session = await auth()
    const { taskId } = await params

    if (!session?.accessToken) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      )
    }

    const searchParams = request.nextUrl.searchParams
    const listId = searchParams.get('listId') || '@default'

    await deleteTask(session.accessToken, taskId, listId)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting task:', error)
    return NextResponse.json(
      { error: 'Failed to delete task' },
      { status: 500 }
    )
  }
}
