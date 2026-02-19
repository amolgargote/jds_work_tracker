import {
  Timestamp,
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  startAfter,
  updateDoc,
  where,
  deleteDoc,
  type DocumentSnapshot,
  type QueryConstraint,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { AppUser, Task, TaskFilters, TaskLog, TaskStatus } from '@/types';

const PAGE_SIZE = 20;

interface TaskInput {
  title: string;
  description: string;
  assignedTo: string;
  assignedToName: string;
  dueDate: Date | null;
  status: TaskStatus;
  progress: number;
}

interface UpdateInput {
  taskId: string;
  status: TaskStatus;
  progress: number;
  comment: string;
  actor: AppUser;
}

const normalizeTaskStatus = (status: TaskStatus, progress: number): TaskStatus => {
  if (progress >= 100) {
    return 'Completed';
  }
  return status;
};

export async function fetchUsers() {
  const q = query(collection(db, 'users'), where('isActive', '==', true), orderBy('name', 'asc'));
  const snap = await getDocs(q);
  return snap.docs.map((item) => item.data() as AppUser);
}

export async function createTask(payload: TaskInput, actor: AppUser) {
  const progress = Math.max(0, Math.min(100, payload.progress));
  const status = normalizeTaskStatus(payload.status, progress);
  const now = serverTimestamp();

  await addDoc(collection(db, 'tasks'), {
    title: payload.title,
    description: payload.description,
    assignedTo: payload.assignedTo,
    assignedToName: payload.assignedToName,
    createdBy: actor.uid,
    createdByName: actor.name,
    status,
    progress,
    assignedDate: Timestamp.fromDate(new Date()),
    dueDate: payload.dueDate ? Timestamp.fromDate(payload.dueDate) : null,
    completedAt: status === 'Completed' ? now : null,
    createdAt: now,
    updatedAt: now,
  });
}

export async function fetchTasks(
  filters: TaskFilters,
  cursor?: DocumentSnapshot,
): Promise<{ tasks: Task[]; lastDoc: DocumentSnapshot | null }> {
  const constraints: QueryConstraint[] = [orderBy('createdAt', 'desc'), limit(PAGE_SIZE)];

  if (filters.status && filters.status !== 'All') {
    constraints.unshift(where('status', '==', filters.status));
  }

  if (filters.assignedTo && filters.assignedTo !== 'All') {
    constraints.unshift(where('assignedTo', '==', filters.assignedTo));
  }

  if (cursor) {
    constraints.push(startAfter(cursor));
  }

  const q = query(collection(db, 'tasks'), ...constraints);
  const snap = await getDocs(q);

  return {
    tasks: snap.docs.map((item) => ({ id: item.id, ...(item.data() as Omit<Task, 'id'>) })),
    lastDoc: snap.docs.length ? snap.docs[snap.docs.length - 1] : null,
  };
}

export async function fetchTaskSummary() {
  const snap = await getDocs(collection(db, 'tasks'));
  const totals = { total: 0, pending: 0, inProgress: 0, completed: 0 };
  snap.forEach((docSnap) => {
    const status = docSnap.data().status as TaskStatus;
    totals.total += 1;
    if (status === 'Pending') totals.pending += 1;
    if (status === 'In Progress') totals.inProgress += 1;
    if (status === 'Completed') totals.completed += 1;
  });
  return totals;
}

export async function fetchTaskById(taskId: string): Promise<Task | null> {
  const taskSnap = await getDoc(doc(db, 'tasks', taskId));
  if (!taskSnap.exists()) {
    return null;
  }

  return { id: taskSnap.id, ...(taskSnap.data() as Omit<Task, 'id'>) };
}

export async function fetchTaskLogs(taskId: string): Promise<TaskLog[]> {
  const q = query(
    collection(db, 'taskLogs'),
    where('taskId', '==', taskId),
    orderBy('timestamp', 'desc'),
    limit(100),
  );
  const logs = await getDocs(q);
  return logs.docs.map((item) => ({ id: item.id, ...(item.data() as Omit<TaskLog, 'id'>) }));
}

export async function updateTaskWithLog(payload: UpdateInput) {
  const nextProgress = Math.max(0, Math.min(100, payload.progress));
  const nextStatus = normalizeTaskStatus(payload.status, nextProgress);
  const taskRef = doc(db, 'tasks', payload.taskId);

  await updateDoc(taskRef, {
    status: nextStatus,
    progress: nextProgress,
    completedAt: nextStatus === 'Completed' ? serverTimestamp() : null,
    updatedAt: serverTimestamp(),
  });

  await addDoc(collection(db, 'taskLogs'), {
    taskId: payload.taskId,
    updatedBy: payload.actor.uid,
    updatedByName: payload.actor.name,
    comment: payload.comment,
    progressUpdate: nextProgress,
    statusAfterUpdate: nextStatus,
    timestamp: serverTimestamp(),
  });
}

export async function deleteTask(taskId: string) {
  await deleteDoc(doc(db, 'tasks', taskId));
}
