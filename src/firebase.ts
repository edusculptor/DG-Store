import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, User } from 'firebase/auth';
import {
  doc,
  Firestore,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
} from 'firebase/firestore';

export const ADMIN_EMAIL = 'edusculptor@gmail.com';

export function isAdminAccount(user: User | null): boolean {
  if (!user || !user.email) return false;
  return user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
}

const firebaseConfig = {
  apiKey: 'AIzaSyBCLd19z9PAdXljreAsaALgr_4OYK7nmYg',
  authDomain: 'dg-store-874a4.firebaseapp.com',
  projectId: 'dg-store-874a4',
  storageBucket: 'dg-store-874a4.firebasestorage.app',
  messagingSenderId: '514668106111',
  appId: '1:514668106111:web:cea60df500f4e459a70a4a',
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

function initDb(): Firestore {
  try {
    return initializeFirestore(app, {
      experimentalAutoDetectLongPolling: true,
    });
  } catch {
    return getFirestore(app);
  }
}

export const db = initDb();
export const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  const errMessage = error instanceof Error ? error.message : String(error);
  const errInfo: FirestoreErrorInfo = {
    error: errMessage,
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  const lower = errMessage.toLowerCase();
  if (
    lower.includes('offline') ||
    lower.includes('not_found') ||
    lower.includes('does not exist') ||
    lower.includes('unavailable')
  ) {
    console.warn('Firestore Connection Notice:', JSON.stringify(errInfo));
  } else {
    console.error('Firestore Error:', JSON.stringify(errInfo));
  }
  return errInfo;
}

export async function testConnection(): Promise<{
  connected: boolean;
  issue?: 'database_missing_or_offline' | 'unknown';
}> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return { connected: true };
  } catch (error) {
    const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
    if (
      msg.includes('the client is offline') ||
      msg.includes('not_found') ||
      msg.includes('does not exist')
    ) {
      console.warn(
        'Firestore database (default) for project dg-store-874a4 is offline or not yet created. Using local browser persistence until Firestore is enabled in Firebase Console.'
      );
      return { connected: false, issue: 'database_missing_or_offline' };
    }
    if (msg.includes('permission')) {
      // A permission-denied response confirms Firestore IS reachable and active
      return { connected: true };
    }
    return { connected: false, issue: 'unknown' };
  }
}

export default app;
