# JDSWorkTracker

A full-stack task tracking system for JDS housing society with role-based access control using Next.js + Firebase.

## Features

- Google Sign-In authentication (Gmail accounts only)
- Role model: `admin` and `member`
- Admin can create/update/delete tasks and add task logs
- Member has read-only task and log access
- Dashboard summary cards: Total, Pending, In Progress, Completed
- Task table with:
  - status filter
  - assigned user filter
  - pagination (`20` per page)
- Task detail page with full description and timeline of work logs
- Automatic completion behavior:
  - if progress reaches `100`, status is forced to `Completed`
  - on completed status, `completedAt` is set
- Firestore security rules + indexes included
- Seed scripts for first admin and sample data

## Tech Stack

- Frontend: Next.js App Router + TypeScript
- Backend + Auth + DB: Firebase (Authentication + Firestore)
- Hosting: Firebase Hosting or Vercel free tier

## Project Structure

```txt
app/
  login/page.tsx
  tasks/[taskId]/page.tsx
  globals.css
  layout.tsx
  page.tsx
components/
  auth-provider.tsx
  progress-bar.tsx
  protected-route.tsx
  status-badge.tsx
lib/
  firebase.ts
  task-service.ts
scripts/
  seed-admin.ts
  seed-sample-data.ts
types/
  index.ts
firestore.rules
firestore.indexes.json
firebase.json
.env.example
```

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Copy env template:

```bash
cp .env.example .env.local
```

3. Fill Firebase client config in `.env.local`:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...
```

4. Start app:

```bash
npm run dev
```

Open `http://localhost:3000`.

## Firebase Setup Steps

1. Create Firebase project (Spark/free tier).
2. Enable **Authentication > Google** provider.
3. In Firestore, create DB in production mode.
4. Deploy security rules and indexes:

```bash
firebase deploy --only firestore:rules
firebase deploy --only firestore:indexes
```

5. Add your app and use Web SDK config in `.env.local`.

## Data Model

### `users/{uid}`

```ts
{
  uid: string;
  name: string;
  email: string;
  role: 'admin' | 'member';
  createdAt: timestamp;
  isActive: boolean;
}
```

### `tasks/{taskId}`

```ts
{
  title: string;
  description: string;
  assignedTo: uid;
  assignedToName: string;
  createdBy: uid;
  createdByName: string;
  status: 'Pending' | 'In Progress' | 'On Hold' | 'Completed';
  progress: number;
  assignedDate: timestamp;
  dueDate: timestamp | null;
  completedAt: timestamp | null;
  createdAt: timestamp;
  updatedAt: timestamp;
}
```

### `taskLogs/{logId}`

```ts
{
  taskId: string;
  updatedBy: uid;
  updatedByName: string;
  comment: string;
  progressUpdate: number;
  statusAfterUpdate: string;
  timestamp: timestamp;
}
```

## Seed First Admin User

1. Sign in once with the account that should be admin (creates `users/{uid}` as member).
2. Add admin script env vars to `.env.local`:

```env
FIREBASE_PROJECT_ID=...
FIREBASE_CLIENT_EMAIL=...
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\\n...\\n-----END PRIVATE KEY-----\\n"
FIRST_ADMIN_UID=...
```

3. Run:

```bash
npm run seed:admin
```

## Seed Sample Data

```bash
npm run seed:sample
```

Requires at least two users in Firestore.

## Deployment

### Firebase Hosting

```bash
npm run build
firebase deploy
```

### Vercel

- Import Git repo in Vercel
- Add `.env.local` values in project settings
- Build command: `npm run build`
- Output handled automatically by Next.js

## Notes

- Security rules block member writes and role tampering.
- Client side role checks only control UI; Firestore rules enforce authorization.
- Composite indexes are pre-defined in `firestore.indexes.json` for filter + sort queries.
