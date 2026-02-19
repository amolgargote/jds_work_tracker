import type { TaskStatus } from '@/types';

export function StatusBadge({ status }: { status: TaskStatus }) {
  const className =
    status === 'Completed'
      ? 'status completed'
      : status === 'In Progress'
        ? 'status progress'
        : status === 'On Hold'
          ? 'status hold'
          : 'status pending';

  return <span className={className}>{status}</span>;
}
