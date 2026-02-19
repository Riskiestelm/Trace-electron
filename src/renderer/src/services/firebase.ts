import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User
} from 'firebase/auth';
import {
  collection,
  doc,
  getDocs,
  getFirestore,
  serverTimestamp,
  setDoc,
  where,
  query
} from 'firebase/firestore';
import type { Note } from '../types';

const firebaseConfig = {
  apiKey: "AIzaSyDarl-dEtaGe4Ejy9zxJwT08iMp7KTj7YE",
  authDomain: "trace-app-81407.firebaseapp.com",
  projectId: "trace-app-81407",
  storageBucket: "trace-app-81407.firebasestorage.app",
  messagingSenderId: "894445874941",
  appId: "1:894445874941:web:d57b83d02b5245b9ef9894"
};

const hasFirebaseConfig = Object.values(firebaseConfig).every(Boolean);

const app = hasFirebaseConfig ? initializeApp(firebaseConfig) : null;
const auth = app ? getAuth(app) : null;
const firestore = app ? getFirestore(app) : null;

export const firebaseEnabled = Boolean(app && auth && firestore);

export function watchAuth(callback: (user: User | null) => void) {
  if (!auth) {
    callback(null);
    return () => undefined;
  }
  return onAuthStateChanged(auth, callback);
}

export async function login(email: string, password: string) {
  if (!auth) return null;
  return signInWithEmailAndPassword(auth, email, password);
}

export async function register(email: string, password: string) {
  if (!auth) return null;
  return createUserWithEmailAndPassword(auth, email, password);
}

export async function logout() {
  if (!auth) return;
  await signOut(auth);
}

export async function upsertNote(uid: string, note: Note) {
  if (!firestore) return;

  const ref = doc(firestore, 'users', uid, 'notes', note.id);
  await setDoc(
    ref,
    {
      ...note,
      syncedAt: serverTimestamp()
    },
    { merge: true }
  );
}

export async function fetchNotes(uid: string): Promise<Note[]> {
  if (!firestore) return [];

  const notesRef = collection(firestore, 'users', uid, 'notes');
  const q = query(notesRef, where('archived', '==', false));
  const snapshot = await getDocs(q);

  return snapshot.docs.map((entry) => entry.data() as Note);
}
