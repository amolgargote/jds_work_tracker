import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { FieldValue, Timestamp, getFirestore } from 'firebase-admin/firestore';

const projectId = process.env.FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

if (!projectId || !clientEmail || !privateKey) {
  throw new Error('Missing env vars for Firebase admin SDK.');
}

if (!getApps().length) {
  initializeApp({
    credential: cert({ projectId, clientEmail, privateKey }),
  });
}

const db = getFirestore();

async function run() {
  const users = await db.collection('users').limit(2).get();
  if (users.size < 2) {
    throw new Error('Need at least two users to seed sample task data.');
  }

  const [creator, assignee] = users.docs;

  const taskRef = await db.collection('tasks').add({
    title: 'Sample Plumbing Repair',
    description: 'Resolve water leakage issue in Block A corridor.',
    assignedTo: assignee.id,
    assignedToName: assignee.data().name,
    createdBy: creator.id,
    createdByName: creator.data().name,
    status: 'In Progress',
    progress: 40,
    assignedDate: Timestamp.now(),
    dueDate: null,
    completedAt: null,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  await db.collection('taskLogs').add({
    taskId: taskRef.id,
    updatedBy: creator.id,
    updatedByName: creator.data().name,
    comment: 'Inspection completed and vendor contacted.',
    progressUpdate: 40,
    statusAfterUpdate: 'In Progress',
    timestamp: FieldValue.serverTimestamp(),
  });

  console.log('Sample task and log created.');
}

void run();
