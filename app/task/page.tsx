'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/components/protected-route';
import { ProgressBar } from '@/components/progress-bar';
import { StatusBadge } from '@/components/status-badge';
import { useAuth } from '@/components/auth-provider';
import {
  deleteTask,
  fetchTaskById,
  fetchTaskLogs,
  updateTaskWithLog,
} from '@/lib/task-service';
import type { Task, TaskLog, TaskStatus } from '@/types';

const statuses: TaskStatus[] = ['Pending', 'In Progress', 'On Hold', 'Completed'];

export default function TaskPage() {
  return (
    <ProtectedRoute>
      {/* Suspense is required by Next.js when using useSearchParams in a static export */}
      <Suspense fallback={<p className="centered">Loading task details...</p>}>
        <TaskDetail />
      </Suspense>
    </ProtectedRoute>
  );
}

function TaskDetail() {
  const searchParams = useSearchParams();
  const taskId = searchParams.get('id'); // Grabs the ID from ?id=...
  const router = useRouter();

  const { appUser, isAdmin } = useAuth();
  const [task, setTask] = useState<Task | null>(null);
  const [logs, setLogs] = useState<TaskLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ status: 'In Progress' as TaskStatus, progress: 0, comment: '' });

  useEffect(() => {
    const load = async () => {
      if (!taskId) return; // Safety check
      setLoading(true);
      const [taskData, taskLogs] = await Promise.all([
        fetchTaskById(taskId),
        fetchTaskLogs(taskId),
      ]);
      setTask(taskData);
      setLogs(taskLogs);
      if (taskData) {
        setForm({ status: taskData.status, progress: taskData.progress, comment: '' });
      }
      setLoading(false);
    };

    void load();
  }, [taskId]); // Now listens for changes to taskId instead of params.taskId

  const submitUpdate = async (event: FormEvent) => {
    event.preventDefault();
    if (!task || !appUser) return;

    await updateTaskWithLog({
      taskId: task.id,
      status: form.status,
      progress: Number(form.progress),
      comment: form.comment,
      actor: appUser,
    });

    // Manually refresh data after update
    if (taskId) {
      const [taskData, taskLogs] = await Promise.all([
        fetchTaskById(taskId),
        fetchTaskLogs(taskId),
      ]);
      setTask(taskData);
      setLogs(taskLogs);
    }
  };

  const removeTask = async () => {
    if (!task || !isAdmin) return;
    await deleteTask(task.id);
    router.replace('/');
  };

  if (!taskId) return <p className="centered">No task ID provided.</p>;
  if (loading) return <p className="centered">Loading...</p>;
  if (!task) return <p className="centered">Task not found.</p>;

  return (
    <main className="container">
      <div className="task-header">
        <Link href="/">← Back to Dashboard</Link>
        {isAdmin ? (
          <button className="danger" onClick={() => void removeTask()}>
            Delete Task
          </button>
        ) : null}
      </div>

      <article className="card">
        <h1>{task.title}</h1>
        <p>{task.description}</p>
        <p>
          Assigned to <strong>{task.assignedToName}</strong> by {task.createdByName}
        </p>
        <StatusBadge status={task.status} />
        <ProgressBar progress={task.progress} />
      </article>

      {isAdmin ? (
        <article className="card">
          <h2>Update Task</h2>
          <form className="create-form" onSubmit={submitUpdate}>
            <select
              value={form.status}
              onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value as TaskStatus }))}
            >
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={0}
              max={100}
              value={form.progress}
              onChange={(e) => setForm((prev) => ({ ...prev, progress: Number(e.target.value) }))}
            />
            <textarea
              placeholder="Work log comment"
              required
              value={form.comment}
              onChange={(e) => setForm((prev) => ({ ...prev, comment: e.target.value }))}
            />
            <button type="submit">Add Update</button>
          </form>
        </article>
      ) : null}

      <article className="card">
        <h2>Work Log Timeline</h2>
        {logs.length === 0 ? <p>No updates yet.</p> : null}
        <ul className="timeline">
          {logs.map((log) => (
            <li key={log.id}>
              <p>
                <strong>{log.updatedByName}</strong> · {log.timestamp?.toDate?.().toLocaleString?.() ?? '-'}
              </p>
              <p>{log.comment}</p>
              <p>
                Status: {log.statusAfterUpdate} | Progress: {log.progressUpdate}%
              </p>
            </li>
          ))}
        </ul>
      </article>
    </main>
  );
}