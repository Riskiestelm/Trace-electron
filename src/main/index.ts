import { app, BrowserWindow, globalShortcut, ipcMain, screen, type BrowserWindowConstructorOptions } from 'electron';
import fs from 'node:fs';
import path from 'node:path';

type AccountType = 'work' | 'personal';

type WindowState = {
  launcherVisible: boolean;
  openNoteIds: string[];
  noteBounds: Record<string, { x: number; y: number; width: number; height: number }>;
  notePinned: Record<string, boolean>;
};

const DEFAULT_STATE: WindowState = {
  launcherVisible: true,
  openNoteIds: [],
  noteBounds: {},
  notePinned: {}
};

let launcherWindow: BrowserWindow | null = null;
let mainMenuWindow: BrowserWindow | null = null;
const noteWindows = new Map<string, BrowserWindow>();

let windowState: WindowState = { ...DEFAULT_STATE };
let windowStatePath = '';

function loadState() {
  try {
    const raw = fs.readFileSync(windowStatePath, 'utf-8');
    windowState = { ...DEFAULT_STATE, ...(JSON.parse(raw) as Partial<WindowState>) };
  } catch {
    windowState = { ...DEFAULT_STATE };
  }
}

function saveState() {
  fs.writeFileSync(windowStatePath, JSON.stringify(windowState, null, 2), 'utf-8');
}

function resolveURL(view: 'launcher' | 'menu' | 'note', noteId?: string, account?: AccountType) {
  const query = new URLSearchParams({ view });
  if (noteId) query.set('noteId', noteId);
  if (account) query.set('account', account);

  const base = process.env.VITE_DEV_SERVER_URL;
  if (base) {
    return `${base}?${query.toString()}`;
  }

  // FIXED: Changed from '../../dist/index.html' to '../dist/index.html'
  // Because in production, this file is at: dist-electron/main/index.js
  // And we need to go up one level to reach dist/
  const indexPath = path.join(app.getAppPath(), 'dist', 'index.html');
return `file://${indexPath}?${query.toString()}`;
}

function createLauncherWindow() {
  const display = screen.getPrimaryDisplay().workArea;

  launcherWindow = new BrowserWindow({
    width: 80,
    height: 80,
    x: display.x + 12,
    y: display.y + display.height - 92,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: false,
    skipTaskbar: true,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  launcherWindow.loadURL(resolveURL('launcher'));
  if (!windowState.launcherVisible) launcherWindow.hide();

  launcherWindow.on('closed', () => {
    launcherWindow = null;
  });
}

function hideMainMenu() {
  if (!mainMenuWindow) return;
  mainMenuWindow.hide();
}

function createMainMenuWindow() {
  if (mainMenuWindow) return;

  mainMenuWindow = new BrowserWindow({
    width: 400,
    height: 300,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: false,
    show: false,
    skipTaskbar: true,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainMenuWindow.loadURL(resolveURL('menu'));

  mainMenuWindow.on('blur', () => {
    hideMainMenu();
  });

  mainMenuWindow.on('closed', () => {
    mainMenuWindow = null;
  });
}

function openMainMenu(account?: AccountType) {
  if (!launcherWindow) return;
  if (!mainMenuWindow) createMainMenuWindow();
  if (!mainMenuWindow) return;

  const [x, y] = launcherWindow.getPosition();
  const menuX = Math.max(8, x);
  const menuY = Math.max(8, y - 312);
  mainMenuWindow.setPosition(menuX, menuY);

  mainMenuWindow.show();
  mainMenuWindow.focus();

  if (account) {
    mainMenuWindow.webContents.send('account-shortcut', account);
  }
}

function applyNoteWindowBounds(noteId: string, window: BrowserWindow) {
  const bounds = windowState.noteBounds[noteId];
  if (!bounds) return;

  window.setBounds(bounds);
}

function applyWorkspaceVisibility(window: BrowserWindow) {
  if (process.platform === 'darwin') {
    window.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    return;
  }
  window.setVisibleOnAllWorkspaces(true);
}

function createNoteWindow(noteId: string, pinned = true) {
  if (noteWindows.has(noteId)) {
    const existing = noteWindows.get(noteId)!;
    existing.show();
    existing.focus();
    return existing;
  }

  const isPinned = windowState.notePinned[noteId] ?? pinned;
  const options: BrowserWindowConstructorOptions = {
    width: 320,
    height: 450,
    minWidth: 260,
    minHeight: 320,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    hasShadow: true,
    fullscreenable: false,
    skipTaskbar: true,
    resizable: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  };

  if (process.platform === 'win32') {
    (options as { type?: string }).type = 'toolbar';
  }

  const noteWindow = new BrowserWindow(options);
  noteWindow.setAlwaysOnTop(true, 'floating');
  applyWorkspaceVisibility(noteWindow);
  if (process.platform === 'darwin') {
    noteWindow.setWindowButtonVisibility(false);
  }
  if (!isPinned) {
    noteWindow.setAlwaysOnTop(false);
  }

  noteWindow.loadURL(resolveURL('note', noteId));
  applyNoteWindowBounds(noteId, noteWindow);

  noteWindow.once('ready-to-show', () => {
    noteWindow.show();
  });

  const persistBounds = () => {
    const bounds = noteWindow.getBounds();
    windowState.noteBounds[noteId] = bounds;
    saveState();
    noteWindow.webContents.send('note-window-bounds', {
      noteId,
      x: bounds.x,
      y: bounds.y,
      width: bounds.width,
      height: bounds.height
    });
  };

  noteWindow.on('move', persistBounds);
  noteWindow.on('resize', persistBounds);

  noteWindow.on('closed', () => {
    noteWindows.delete(noteId);
    windowState.openNoteIds = windowState.openNoteIds.filter((id) => id !== noteId);
    saveState();
  });

  noteWindows.set(noteId, noteWindow);
  if (!windowState.openNoteIds.includes(noteId)) {
    windowState.openNoteIds.push(noteId);
  }
  windowState.notePinned[noteId] = isPinned;
  saveState();

  return noteWindow;
}

function toggleLauncherVisibility() {
  if (!launcherWindow) return;

  if (launcherWindow.isVisible()) {
    launcherWindow.hide();
    hideMainMenu();
    windowState.launcherVisible = false;
  } else {
    launcherWindow.show();
    windowState.launcherVisible = true;
  }

  saveState();
}

function restoreOpenNoteWindows() {
  for (const noteId of windowState.openNoteIds) {
    createNoteWindow(noteId, windowState.notePinned[noteId] ?? true);
  }
}

app.whenReady().then(() => {
  windowStatePath = path.join(app.getPath('userData'), 'trace-window-state.json');
  loadState();

  createLauncherWindow();
  createMainMenuWindow();
  restoreOpenNoteWindows();

  globalShortcut.register('CommandOrControl+Shift+T', () => {
    toggleLauncherVisibility();
  });

  globalShortcut.register('CommandOrControl+Shift+W', () => {
    if (launcherWindow && !launcherWindow.isVisible()) {
      launcherWindow.show();
      windowState.launcherVisible = true;
      saveState();
    }
    openMainMenu('work');
  });

  globalShortcut.register('CommandOrControl+Shift+P', () => {
    if (launcherWindow && !launcherWindow.isVisible()) {
      launcherWindow.show();
      windowState.launcherVisible = true;
      saveState();
    }
    openMainMenu('personal');
  });

  app.on('activate', () => {
    if (!launcherWindow) createLauncherWindow();
  });
});

ipcMain.handle('trace:open-main-menu', (_event, payload?: { account?: AccountType }) => {
  openMainMenu(payload?.account);
});

ipcMain.handle('trace:close-main-menu', () => {
  hideMainMenu();
});

ipcMain.handle('trace:create-note-window', (_event, payload: { noteId: string; pinned?: boolean }) => {
  const window = createNoteWindow(payload.noteId, payload.pinned ?? true);
  return window.id;
});

ipcMain.handle('trace:close-note-window', (_event, payload: { noteId: string }) => {
  const window = noteWindows.get(payload.noteId);
  if (window) {
    window.close();
  }
});

ipcMain.handle('trace:toggle-note-pin', (_event, payload: { noteId: string }) => {
  const window = noteWindows.get(payload.noteId);
  if (!window) return false;

  const nextValue = !window.isAlwaysOnTop();
  window.setAlwaysOnTop(nextValue, nextValue ? 'floating' : 'normal');
  applyWorkspaceVisibility(window);
  windowState.notePinned[payload.noteId] = nextValue;
  saveState();
  return nextValue;
});

ipcMain.on('note:toggle-pin', (event, noteId: string) => {
  const window = noteWindows.get(noteId);
  if (!window) return;

  const isPinned = window.isAlwaysOnTop();
  window.setAlwaysOnTop(!isPinned, 'floating');
  applyWorkspaceVisibility(window);
  windowState.notePinned[noteId] = !isPinned;
  saveState();
  event.reply('note:pin-state-changed', { noteId, isPinned: !isPinned });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('will-quit', () => {
  saveState();
  globalShortcut.unregisterAll();
});