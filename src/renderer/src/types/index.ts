export type AccountType = 'work' | 'personal';

export type TextureType = 'matte' | 'neon' | 'recycled' | 'vellum';

export interface Task {
  id: string;
  text: string;
  completed: boolean;
  createdAt: string;
  completedAt?: string;
}

export interface Note {
  id: string;
  title: string;
  account: AccountType;
  texture: TextureType;
  pinned: boolean;
  tasks: Task[];
  archived: boolean;
  x: number;
  y: number;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  uid: string;
  email: string;
}

export interface SyncState {
  lastSyncedAt?: string;
  isSyncing: boolean;
  offlineQueue: number;
}
