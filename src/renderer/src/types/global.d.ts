declare global {
  interface Window {
    traceDesktop?: {
      onAccountShortcut: (callback: (account: 'work' | 'personal') => void) => () => void;
      onNoteWindowBounds: (
        callback: (payload: { noteId: string; x: number; y: number; width: number; height: number }) => void
      ) => () => void;
      onNotePinState: (callback: (payload: { noteId: string; isPinned: boolean }) => void) => () => void;
      openMainMenu: (account?: 'work' | 'personal') => Promise<void>;
      closeMainMenu: () => Promise<void>;
      createNoteWindow: (noteId: string, pinned?: boolean) => Promise<number>;
      closeNoteWindow: (noteId: string) => Promise<void>;
      toggleNotePin: (noteId: string) => Promise<boolean>;
      toggleNotePinEvent: (noteId: string) => void;
    };
  }
}

export {};
