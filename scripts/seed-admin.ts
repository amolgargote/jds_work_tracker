import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';

const projectId = process.env.FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
const firstAdminUid = process.env.FIRST_ADMIN_UID;

if (!projectId || !clientEmail || !privateKey || !firstAdminUid) {
  throw new Error('Missing env vars. Required: FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY, FIRST_ADMIN_UID');
}

if (!getApps().length) {
  initializeApp({
    credential: cert({
      projectId,
      clientEmail,
      privateKey,
    }),
  });
}

const db = getFirestore();

async function run() {

  // Add this safety check:
  if (!firstAdminUid) {
    throw new Error("firstAdminUid is missing or undefined!");
  }

  const ref = db.collection('users').doc(firstAdminUid!);
  const snap = await ref.get();

  if (!snap.exists) {
    throw new Error(`User document users/${firstAdminUid} does not exist. Sign in once with that account before seeding admin role.`);
  }

  await ref.update({
    role: 'admin',
    isActive: true,
    updatedAt: FieldValue.serverTimestamp(),
  });

  console.log(`Promoted ${firstAdminUid} to admin.`);
}

void run();
