'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import type { DocumentSnapshot } from 'firebase/firestore';
import { ProtectedRoute } from '@/components/protected-route';
import { ProgressBar } from '@/components/progress-bar';
import { StatusBadge } from '@/components/status-badge';
import { useAuth } from '@/components/auth-provider';
import {
  createTask,
  fetchTaskSummary,
  fetchTasks,
  fetchUsers,
} from '@/lib/task-service';
import type { AppUser, Task, TaskFilters, TaskStatus } from '@/types';

const statusOptions: Array<TaskStatus | 'All'> = [
  'All',
  'Pending',
  'In Progress',
  'On Hold',
  'Completed',
];

export default function HomePage() {
  return (
    <ProtectedRoute>
      <Dashboard />
    </ProtectedRoute>
  );
}

function Dashboard() {
  const { appUser, isAdmin, logout } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [summary, setSummary] = useState({ total: 0, pending: 0, inProgress: 0, completed: 0 });
  const [filters, setFilters] = useState<TaskFilters>({ status: 'All', assignedTo: 'All' });
  const [cursor, setCursor] = useState<DocumentSnapshot | null>(null);
  const [loading, setLoading] = useState(true);

  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({
    title: '',
    description: '',
    assignedTo: '',
    dueDate: '',
  });

  const loadTasks = async (append = false, nextCursor?: DocumentSnapshot | null) => {
    setLoading(true);
    const response = await fetchTasks(filters, append ? nextCursor ?? undefined : undefined);
    setTasks((prev) => (append ? [...prev, ...response.tasks] : response.tasks));
    setCursor(response.lastDoc);
    setLoading(false);
  };

  useEffect(() => {
    const boot = async () => {
      const [userList, taskSummary] = await Promise.all([fetchUsers(), fetchTaskSummary()]);
      setUsers(userList);
      setSummary(taskSummary);
    };
    void boot();
  }, []);

  useEffect(() => {
    void loadTasks();
  }, [filters.status, filters.assignedTo]);

  const canLoadMore = useMemo(() => tasks.length > 0 && !!cursor, [tasks.length, cursor]);

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    if (!appUser) return;

    const selected = users.find((user) => user.uid === createForm.assignedTo);
    if (!selected) return;

    await createTask(
      {
        title: createForm.title,
        description: createForm.description,
        assignedTo: selected.uid,
        assignedToName: selected.name,
        dueDate: createForm.dueDate ? new Date(createForm.dueDate) : null,
        status: 'Pending',
        progress: 0,
      },
      appUser,
    );

    setCreateForm({ title: '', description: '', assignedTo: '', dueDate: '' });
    setShowCreate(false);
    const nextSummary = await fetchTaskSummary();
    setSummary(nextSummary);
    await loadTasks();
  };

  return (
    <main className="container">
      <header className="topbar">
        <div>
          <h1>JDSWorkTracker</h1>
          <p>Welcome, {appUser?.name}</p>
        </div>
        <button className="secondary" onClick={() => void logout()}>
          Logout
        </button>
      </header>

      <section className="stats-grid">
        <StatCard label="Total Tasks" value={summary.total} />
        <StatCard label="Pending" value={summary.pending} />
        <StatCard label="In Progress" value={summary.inProgress} />
        <StatCard label="Completed" value={summary.completed} />
      </section>

      <section className="card filters">
        <h2>Tasks</h2>
        <div className="filter-row">
          <label>
            Status
            <select
              value={filters.status}
              onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value as TaskStatus | 'All' }))}
            >
              {statusOptions.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>

          <label>
            Assigned User
            <select
              value={filters.assignedTo}
              onChange={(e) => setFilters((prev) => ({ ...prev, assignedTo: e.target.value }))}
            >
              <option value="All">All</option>
              {users.map((user) => (
                <option key={user.uid} value={user.uid}>
                  {user.name}
                </option>
              ))}
            </select>
          </label>

          {isAdmin ? (
            <button onClick={() => setShowCreate((prev) => !prev)}>
              {showCreate ? 'Cancel' : 'Create Task'}
            </button>
          ) : null}
        </div>

        {showCreate && isAdmin ? (
          <form className="create-form" onSubmit={handleCreate}>
            <input
              placeholder="Task title"
              required
              value={createForm.title}
              onChange={(e) => setCreateForm((prev) => ({ ...prev, title: e.target.value }))}
            />
            <textarea
              placeholder="Description"
              required
              value={createForm.description}
              onChange={(e) => setCreateForm((prev) => ({ ...prev, description: e.target.value }))}
            />
            <select
              required
              value={createForm.assignedTo}
              onChange={(e) => setCreateForm((prev) => ({ ...prev, assignedTo: e.target.value }))}
            >
              <option value="">Assign user</option>
              {users.map((user) => (
                <option key={user.uid} value={user.uid}>
                  {user.name}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={createForm.dueDate}
              onChange={(e) => setCreateForm((prev) => ({ ...prev, dueDate: e.target.value }))}
            />
            <button type="submit">Save Task</button>
          </form>
        ) : null}

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Assigned To</th>
                <th>Status</th>
                <th>Progress</th>
                <th>Due Date</th>
                <th>Created Date</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((task) => (
                <tr key={task.id}>
                  <td>
                    <Link href={`/task?id=${task.id}`}>{task.title}</Link>
                  </td>
                  <td>{task.assignedToName}</td>
                  <td>
                    <StatusBadge status={task.status} />
                  </td>
                  <td>
                    <ProgressBar progress={task.progress} />
                  </td>
                  <td>{task.dueDate?.toDate?.().toLocaleDateString?.() ?? '-'}</td>
                  <td>{task.createdAt?.toDate?.().toLocaleDateString?.() ?? '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {loading ? <p>Loading tasks...</p> : null}

        {canLoadMore ? (
          <button onClick={() => void loadTasks(true, cursor)} className="secondary">
            Load More
          </button>
        ) : null}
      </section>
    </main>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <article className="card stat-card">
      <p>{label}</p>
      <h3>{value}</h3>
    </article>
  );
}
