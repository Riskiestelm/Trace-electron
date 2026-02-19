import { create } from 'zustand';
import { db } from '../db/database';
import type { AccountType, Note, SyncState, Task, TextureType, UserProfile } from '../types';
import { fetchNotes, firebaseEnabled, upsertNote } from '../services/firebase';
import { createId } from '../utils/id';

type WindowMap = Record<string, number>;

interface TraceStore {
  notes: Note[];
  currentAccount: AccountType;
  currentTexture: Record<AccountType, TextureType>;
  user: UserProfile | null;
  authReady: boolean;
  sync: SyncState;
  openNoteWindows: WindowMap;
  loadLocalData: () => Promise<void>;
  setUser: (user: UserProfile | null) => void;
  setAuthReady: (ready: boolean) => void;
  switchAccount: (account: AccountType) => void;
  setTexture: (account: AccountType, texture: TextureType) => Promise<void>;
  addTask: (noteId: string, text: string) => Promise<void>;
  completeTask: (noteId: string, taskId: string) => Promise<void>;
  createNote: () => Promise<Note>;
  archiveNote: (noteId: string) => Promise<void>;
  syncNow: () => Promise<void>;
  createNoteWindow: (noteId: string) => Promise<void>;
  closeNoteWindow: (noteId: string) => Promise<void>;
  createAndOpenNoteWindow: () => Promise<void>;
  updateNoteBounds: (payload: { noteId: string; x: number; y: number; width?: number; height?: number }) => Promise<void>;
  setNotePinned: (noteId: string, pinned: boolean) => Promise<void>;
}

const now = () => new Date().toISOString();

const defaultNote = (account: AccountType): Note => ({
  id: createId('note'),
  title: account === 'work' ? 'Work Focus' : 'Personal Focus',
  account,
  texture: account === 'work' ? 'matte' : 'neon',
  pinned: true,
  tasks: [],
  archived: false,
  x: 24,
  y: 24,
  createdAt: now(),
  updatedAt: now()
});

async function queueAndPersist(note: Note) {
  await db.notes.put(note);
  await db.syncQueue.add({
    type: note.archived ? 'archive-note' : 'upsert-note',
    noteId: note.id,
    payload: note,
    createdAt: now()
  });
}

export const useTraceStore = create<TraceStore>((set, get) => ({
  notes: [],
  currentAccount: 'work',
  currentTexture: { work: 'matte', personal: 'neon' },
  user: null,
  authReady: false,
  sync: { isSyncing: false, offlineQueue: 0 },
  openNoteWindows: {},

  loadLocalData: async () => {
    const normalized = await db.notes.filter((note) => !note.archived).toArray();

    const queueCount = await db.syncQueue.count();
    set({ notes: normalized, sync: { ...get().sync, offlineQueue: queueCount } });
  },

  setUser: (user) => set({ user }),
  setAuthReady: (ready) => set({ authReady: ready }),

  switchAccount: (account) => set({ currentAccount: account }),

  setTexture: async (account, texture) => {
    const notes = get().notes.map((note) => (note.account === account ? { ...note, texture, updatedAt: now() } : note));

    for (const note of notes.filter((n) => n.account === account)) {
      await queueAndPersist(note);
    }

    set({ notes, currentTexture: { ...get().currentTexture, [account]: texture } });
  },

  addTask: async (noteId, text) => {
    const task: Task = {
      id: createId('task'),
      text,
      completed: false,
      createdAt: now()
    };

    let updated: Note | undefined;

    const notes = get().notes.map((note) => {
      if (note.id !== noteId) return note;
      updated = { ...note, tasks: [...note.tasks, task], updatedAt: now() };
      return updated;
    });

    if (!updated) return;
    await queueAndPersist(updated);
    set({ notes, sync: { ...get().sync, offlineQueue: get().sync.offlineQueue + 1 } });
  },

  completeTask: async (noteId, taskId) => {
    let updated: Note | undefined;

    const notes = get().notes.map((note) => {
      if (note.id !== noteId) return note;
      const tasks = note.tasks.map((task) =>
        task.id === taskId ? { ...task, completed: !task.completed, completedAt: now() } : task
      );
      updated = { ...note, tasks, updatedAt: now() };
      return updated;
    });

    if (!updated) return;
    await queueAndPersist(updated);
    set({ notes, sync: { ...get().sync, offlineQueue: get().sync.offlineQueue + 1 } });
  },

  createNote: async () => {
    const account = get().currentAccount;
    const note = defaultNote(account);
    await queueAndPersist(note);

    set({ notes: [...get().notes, note], sync: { ...get().sync, offlineQueue: get().sync.offlineQueue + 1 } });
    return note;
  },

  archiveNote: async (noteId) => {
    let updated: Note | undefined;

    const notes = get().notes.filter((note) => {
      if (note.id !== noteId) return true;
      updated = { ...note, archived: true, updatedAt: now() };
      return false;
    });

    if (!updated) return;
    await queueAndPersist(updated);

    set({
      notes,
      sync: { ...get().sync, offlineQueue: get().sync.offlineQueue + 1 },
      openNoteWindows: Object.fromEntries(Object.entries(get().openNoteWindows).filter(([id]) => id !== noteId))
    });
  },

  syncNow: async () => {
    const { user } = get();
    if (!user || !firebaseEnabled) return;

    set({ sync: { ...get().sync, isSyncing: true } });

    const queue = await db.syncQueue.toArray();

    for (const operation of queue) {
      await upsertNote(user.uid, operation.payload);
      if (operation.id) await db.syncQueue.delete(operation.id);
    }

    const remoteNotes = await fetchNotes(user.uid);
    if (remoteNotes.length > 0) {
      for (const note of remoteNotes) {
        await db.notes.put(note);
      }
      set({ notes: remoteNotes });
    }

    set({
      sync: {
        isSyncing: false,
        offlineQueue: 0,
        lastSyncedAt: now()
      }
    });
  },

  createNoteWindow: async (noteId) => {
    const note = get().notes.find((entry) => entry.id === noteId);
    const windowId = await window.traceDesktop?.createNoteWindow(noteId, note?.pinned ?? true);
    if (!windowId) return;

    set({ openNoteWindows: { ...get().openNoteWindows, [noteId]: windowId } });
  },

  closeNoteWindow: async (noteId) => {
    await window.traceDesktop?.closeNoteWindow(noteId);
    set({
      openNoteWindows: Object.fromEntries(Object.entries(get().openNoteWindows).filter(([id]) => id !== noteId))
    });
  },

  createAndOpenNoteWindow: async () => {
    const note = await get().createNote();
    await get().createNoteWindow(note.id);
  },

  updateNoteBounds: async ({ noteId, x, y }) => {
    let updated: Note | undefined;
    const notes = get().notes.map((note) => {
      if (note.id !== noteId) return note;
      updated = { ...note, x, y, updatedAt: now() };
      return updated;
    });

    if (!updated) return;
    await db.notes.put(updated);
    set({ notes });
  },

  setNotePinned: async (noteId, pinned) => {
    let updated: Note | undefined;
    const notes = get().notes.map((note) => {
      if (note.id !== noteId) return note;
      updated = { ...note, pinned, updatedAt: now() };
      return updated;
    });

    if (!updated) return;
    await queueAndPersist(updated);
    set({
      notes,
      sync: { ...get().sync, offlineQueue: get().sync.offlineQueue + 1 }
    });
  }
}));
