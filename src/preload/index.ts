import { contextBridge, ipcRenderer } from 'electron';

type AccountType = 'work' | 'personal';

contextBridge.exposeInMainWorld('traceDesktop', {
  onAccountShortcut: (callback: (account: AccountType) => void) => {
    const listener = (_event: unknown, account: AccountType) => callback(account);
    ipcRenderer.on('account-shortcut', listener);
    return () => ipcRenderer.removeListener('account-shortcut', listener);
  },
  onNoteWindowBounds: (callback: (payload: { noteId: string; x: number; y: number; width: number; height: number }) => void) => {
    const listener = (
      _event: unknown,
      payload: { noteId: string; x: number; y: number; width: number; height: number }
    ) => callback(payload);

    ipcRenderer.on('note-window-bounds', listener);
    return () => ipcRenderer.removeListener('note-window-bounds', listener);
  },
  onNotePinState: (callback: (payload: { noteId: string; isPinned: boolean }) => void) => {
    const listener = (_event: unknown, payload: { noteId: string; isPinned: boolean }) => callback(payload);
    ipcRenderer.on('note:pin-state-changed', listener);
    return () => ipcRenderer.removeListener('note:pin-state-changed', listener);
  },
  openMainMenu: (account?: AccountType) => ipcRenderer.invoke('trace:open-main-menu', { account }),
  closeMainMenu: () => ipcRenderer.invoke('trace:close-main-menu'),
  createNoteWindow: (noteId: string, pinned = true) => ipcRenderer.invoke('trace:create-note-window', { noteId, pinned }),
  closeNoteWindow: (noteId: string) => ipcRenderer.invoke('trace:close-note-window', { noteId }),
  toggleNotePin: (noteId: string) => ipcRenderer.invoke('trace:toggle-note-pin', { noteId }),
  toggleNotePinEvent: (noteId: string) => ipcRenderer.send('note:toggle-pin', noteId)
});
