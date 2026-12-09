import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';

export interface WorkspaceBackupSnapshot {
  version: number;
  shgs: Record<string, unknown>;
  users: Record<string, unknown>;
  updatedAt?: string | null;
}

/**
 * Recursively strips `undefined` object keys so Firestore never rejects
 * optional TypeScript fields inside native Maps and Lists.
 */
function stripUndefinedDeep<T>(value: T): T {
  if (value === null || value === undefined) {
    return value;
  }
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (val !== undefined) {
        out[key] = stripUndefinedDeep(val);
      }
    }
    return out as T;
  }
  return value;
}

export async function connectGoogleCloudBackup(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function disconnectGoogleCloudBackup(): Promise<void> {
  await signOut(auth);
}

export async function loadWorkspaceBackupFromFirestore(
  ownerUid: string
): Promise<WorkspaceBackupSnapshot | null> {
  const path = `workspaceBackups/${ownerUid}`;
  try {
    const ref = doc(db, 'workspaceBackups', ownerUid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      return null;
    }
    const data = snap.data() as Record<string, unknown>;
    const updatedTs = data.updatedAt as Timestamp | undefined;
    const updatedAt =
      updatedTs && typeof updatedTs.toDate === 'function'
        ? updatedTs.toDate().toISOString()
        : null;

    if (
      !data.shgs ||
      typeof data.shgs !== 'object' ||
      !data.users ||
      typeof data.users !== 'object'
    ) {
      return null;
    }

    return {
      version: typeof data.version === 'number' ? data.version : 1,
      shgs: data.shgs as Record<string, unknown>,
      users: data.users as Record<string, unknown>,
      updatedAt,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveWorkspaceBackupToFirestore(
  ownerUid: string,
  ownerEmail: string,
  shgs: Record<string, unknown>,
  users: Record<string, unknown>
): Promise<void> {
  const path = `workspaceBackups/${ownerUid}`;
  const cleanShgs = stripUndefinedDeep(shgs);
  const cleanUsers = stripUndefinedDeep(users);

  try {
    const ref = doc(db, 'workspaceBackups', ownerUid);
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        ownerUid,
        ownerEmail,
        version: 1,
        shgs: cleanShgs,
        users: cleanUsers,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ownerEmail,
        version: 1,
        shgs: cleanShgs,
        users: cleanUsers,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
