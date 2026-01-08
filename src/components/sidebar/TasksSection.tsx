'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useCalendarStore } from '@/store/calendar'
import type { Task, TaskList } from '@/types'

export function TasksSection() {
  const { data: session } = useSession()
  const { tasks, setTasks, updateTaskLocal, removeTask, addTask } = useCalendarStore()

  const [taskLists, setTaskLists] = useState<TaskList[]>([])
  const [selectedListId, setSelectedListId] = useState('@default')
  const [isLoading, setIsLoading] = useState(false)
  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [isAddingTask, setIsAddingTask] = useState(false)
  const [showCompleted, setShowCompleted] = useState(false)
  const [showListManager, setShowListManager] = useState(false)
  const [newListTitle, setNewListTitle] = useState('')
  const [isCreatingList, setIsCreatingList] = useState(false)

  // Fetch tasks
  useEffect(() => {
    if (!session?.accessToken) return

    const fetchTasks = async () => {
      setIsLoading(true)
      try {
        const response = await fetch(
          `/api/tasks?listId=${selectedListId}&showCompleted=${showCompleted}`
        )
        if (response.ok) {
          const data = await response.json()
          setTasks(
            data.tasks.map((t: Task) => ({
              ...t,
              due: t.due ? new Date(t.due) : undefined,
              completed: t.completed ? new Date(t.completed) : undefined,
            }))
          )
          if (data.taskLists) {
            setTaskLists(data.taskLists)
          }
        }
      } catch (error) {
        console.error('Error fetching tasks:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchTasks()
  }, [session?.accessToken, selectedListId, showCompleted, setTasks])

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTaskTitle.trim()) return

    setIsAddingTask(true)
    try {
      const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTaskTitle,
          listId: selectedListId,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        addTask({
          ...data.task,
          due: data.task.due ? new Date(data.task.due) : undefined,
        })
        setNewTaskTitle('')
      }
    } catch (error) {
      console.error('Error creating task:', error)
    } finally {
      setIsAddingTask(false)
    }
  }

  const handleCompleteTask = async (task: Task) => {
    // Optimistic update
    const wasCompleted = task.status === 'completed'
    updateTaskLocal(task.id, {
      status: wasCompleted ? 'needsAction' : 'completed',
    })

    try {
      const response = await fetch(`/api/tasks/${task.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: wasCompleted ? 'needsAction' : 'completed',
          listId: task.taskListId,
        }),
      })

      if (!response.ok) {
        // Revert on error
        updateTaskLocal(task.id, { status: task.status })
      }
    } catch (error) {
      console.error('Error updating task:', error)
      updateTaskLocal(task.id, { status: task.status })
    }
  }

  const handleDeleteTask = async (task: Task) => {
    // Optimistic remove
    removeTask(task.id)

    try {
      const response = await fetch(
        `/api/tasks/${task.id}?listId=${task.taskListId}`,
        { method: 'DELETE' }
      )

      if (!response.ok) {
        // Re-add on error
        addTask(task)
      }
    } catch (error) {
      console.error('Error deleting task:', error)
      addTask(task)
    }
  }

  const handleCreateList = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newListTitle.trim()) return

    setIsCreatingList(true)
    try {
      const response = await fetch('/api/tasks/lists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newListTitle }),
      })

      if (response.ok) {
        const data = await response.json()
        setTaskLists((prev) => [...prev, data.taskList])
        setSelectedListId(data.taskList.id)
        setNewListTitle('')
        setShowListManager(false)
      }
    } catch (error) {
      console.error('Error creating list:', error)
    } finally {
      setIsCreatingList(false)
    }
  }

  const handleDeleteList = async (listId: string) => {
    if (listId === '@default' || taskLists.find((l) => l.id === listId && l.title === 'My Tasks')) {
      return // Can't delete default list
    }

    if (!confirm('Delete this list and all its tasks?')) return

    try {
      const response = await fetch(`/api/tasks/lists/${listId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        setTaskLists((prev) => prev.filter((l) => l.id !== listId))
        if (selectedListId === listId) {
          setSelectedListId('@default')
        }
      }
    } catch (error) {
      console.error('Error deleting list:', error)
    }
  }

  if (!session) {
    return null
  }

  const pendingTasks = tasks.filter((t) => t.status === 'needsAction')
  const completedTasks = tasks.filter((t) => t.status === 'completed')

  const currentList = taskLists.find((l) => l.id === selectedListId)

  return (
    <div className="border-t border-[var(--border)] flex flex-col">
      {/* Header */}
      <div className="p-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
          Tasks
        </h3>
        <button
          onClick={() => setShowListManager(!showListManager)}
          className="text-xs text-[var(--accent)] hover:underline"
        >
          {showListManager ? 'Done' : 'Lists'}
        </button>
      </div>

      {/* List manager */}
      {showListManager && (
        <div className="px-3 pb-2 space-y-2">
          {/* List tabs */}
          <div className="flex flex-wrap gap-1">
            {taskLists.map((list) => (
              <button
                key={list.id}
                onClick={() => setSelectedListId(list.id)}
                className={`text-xs px-2 py-1 rounded-sm flex items-center gap-1 ${
                  selectedListId === list.id
                    ? 'bg-[var(--accent)] text-white'
                    : 'bg-[var(--bg-tertiary)] hover:bg-[var(--bg-secondary)]'
                }`}
              >
                {list.title}
                {list.title !== 'My Tasks' && selectedListId === list.id && (
                  <span
                    onClick={(e) => {
                      e.stopPropagation()
                      handleDeleteList(list.id)
                    }}
                    className="ml-1 hover:text-red-300 cursor-pointer"
                  >
                    ×
                  </span>
                )}
              </button>
            ))}
          </div>
          {/* Create new list */}
          <form onSubmit={handleCreateList} className="flex gap-1">
            <input
              type="text"
              value={newListTitle}
              onChange={(e) => setNewListTitle(e.target.value)}
              placeholder="New list name..."
              disabled={isCreatingList}
              className="flex-1 px-2 py-1 text-xs bg-[var(--bg-tertiary)] border border-[var(--border)] rounded-sm focus:border-[var(--accent)] outline-none"
            />
            <button
              type="submit"
              disabled={!newListTitle.trim() || isCreatingList}
              className="px-2 py-1 text-xs bg-[var(--accent)] text-white rounded-sm hover:bg-[var(--accent-dark)] disabled:opacity-50"
            >
              +
            </button>
          </form>
        </div>
      )}

      {/* Current list indicator (when list manager closed) */}
      {!showListManager && taskLists.length > 1 && (
        <div className="px-3 pb-1">
          <span className="text-[10px] text-[var(--text-muted)]">
            List: {currentList?.title || 'My Tasks'}
          </span>
        </div>
      )}

      {/* Add task form */}
      <form onSubmit={handleAddTask} className="px-3 pb-2">
        <div className="flex gap-1">
          <input
            type="text"
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            placeholder="Add task..."
            disabled={isAddingTask}
            className="flex-1 px-2 py-1 text-sm bg-[var(--bg-tertiary)] border border-[var(--border)] rounded-sm focus:border-[var(--accent)] outline-none"
          />
          <button
            type="submit"
            disabled={!newTaskTitle.trim() || isAddingTask}
            className="px-2 py-1 text-sm bg-[var(--accent)] text-white rounded-sm hover:bg-[var(--accent-dark)] disabled:opacity-50"
          >
            +
          </button>
        </div>
      </form>

      {/* Task list */}
      <div className="flex-1 overflow-y-auto px-3 pb-3 max-h-[200px]">
        {isLoading ? (
          <p className="text-xs text-[var(--text-muted)] text-center py-2">
            Loading...
          </p>
        ) : pendingTasks.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)] text-center py-2">
            No tasks
          </p>
        ) : (
          <div className="space-y-1">
            {pendingTasks.map((task) => (
              <div
                key={task.id}
                className="flex items-start gap-2 p-1.5 rounded-sm hover:bg-[var(--bg-tertiary)] group"
              >
                <button
                  onClick={() => handleCompleteTask(task)}
                  className="mt-0.5 w-4 h-4 rounded-sm border border-[var(--text-muted)] hover:border-[var(--accent)] flex-shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-sm truncate">{task.title}</div>
                  {task.due && (
                    <div className="text-[10px] text-[var(--text-muted)] font-mono">
                      Due: {task.due.toLocaleDateString()}
                    </div>
                  )}
                </div>
                <button
                  onClick={() => handleDeleteTask(task)}
                  className="opacity-0 group-hover:opacity-100 text-xs text-[var(--text-muted)] hover:text-[var(--accent)] px-1"
                >
                  x
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Completed tasks toggle */}
        {completedTasks.length > 0 && showCompleted && (
          <div className="mt-2 pt-2 border-t border-[var(--border)]">
            <div className="text-[10px] text-[var(--text-muted)] uppercase mb-1">
              Completed
            </div>
            <div className="space-y-1">
              {completedTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-start gap-2 p-1.5 rounded-sm hover:bg-[var(--bg-tertiary)] group opacity-60"
                >
                  <button
                    onClick={() => handleCompleteTask(task)}
                    className="mt-0.5 w-4 h-4 rounded-sm border border-[var(--text-muted)] bg-[var(--text-muted)] flex-shrink-0 flex items-center justify-center text-[var(--bg-primary)] text-[10px]"
                  >
                    ✓
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm truncate line-through">{task.title}</div>
                  </div>
                  <button
                    onClick={() => handleDeleteTask(task)}
                    className="opacity-0 group-hover:opacity-100 text-xs text-[var(--text-muted)] hover:text-[var(--accent)] px-1"
                  >
                    x
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Show completed toggle */}
      <div className="px-3 pb-2">
        <button
          onClick={() => setShowCompleted(!showCompleted)}
          className="text-xs text-[var(--accent)] hover:underline"
        >
          {showCompleted ? 'Hide' : 'Show'} completed ({completedTasks.length})
        </button>
      </div>
    </div>
  )
}
