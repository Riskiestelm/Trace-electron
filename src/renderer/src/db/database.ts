import Dexie, { type Table } from 'dexie';
import type { Note } from '../types';

export interface QueuedSyncOperation {
  id?: number;
  type: 'upsert-note' | 'archive-note';
  noteId: string;
  payload: Note;
  createdAt: string;
}

class TraceDatabase extends Dexie {
  notes!: Table<Note, string>;
  syncQueue!: Table<QueuedSyncOperation, number>;

  constructor() {
    super('trace-desktop-db');

    this.version(1).stores({
      notes: 'id, account, archived, updatedAt',
      syncQueue: '++id, noteId, type, createdAt'
    });
  }
}

export const db = new TraceDatabase();
