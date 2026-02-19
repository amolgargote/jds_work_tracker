import { Timestamp } from 'firebase/firestore';

export type UserRole = 'admin' | 'member';

export interface AppUser {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: Timestamp;
  isActive: boolean;
}

export type TaskStatus = 'Pending' | 'In Progress' | 'On Hold' | 'Completed';

export interface Task {
  id: string;
  title: string;
  description: string;
  assignedTo: string;
  assignedToName: string;
  createdBy: string;
  createdByName: string;
  status: TaskStatus;
  progress: number;
  assignedDate: Timestamp;
  dueDate: Timestamp | null;
  completedAt: Timestamp | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface TaskLog {
  id: string;
  taskId: string;
  updatedBy: string;
  updatedByName: string;
  comment: string;
  progressUpdate: number;
  statusAfterUpdate: TaskStatus;
  timestamp: Timestamp;
}

export interface TaskFilters {
  status?: TaskStatus | 'All';
  assignedTo?: string | 'All';
}
