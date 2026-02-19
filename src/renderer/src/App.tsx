import { useEffect, useMemo } from 'react';
import { firebaseEnabled, watchAuth } from './services/firebase';
import { useTraceStore } from './store/traceStore';
import { LauncherWidget } from './components/LauncherWidget';
import { MainMenu } from './components/MainMenu';
import { NoteWindow } from './components/NoteWindow';

function getWindowContext() {
  const params = new URLSearchParams(window.location.search);
  const view = (params.get('view') ?? 'menu') as 'launcher' | 'menu' | 'note';
  const noteId = params.get('noteId') ?? undefined;
  const account = params.get('account') as 'work' | 'personal' | null;
  return { view, noteId, account };
}

export function App() {
  const notes = useTraceStore((state) => state.notes);
  const account = useTraceStore((state) => state.currentAccount);
  const user = useTraceStore((state) => state.user);
  const authReady = useTraceStore((state) => state.authReady);
  const currentTexture = useTraceStore((state) => state.currentTexture);
  const sync = useTraceStore((state) => state.sync);
  const setUser = useTraceStore((state) => state.setUser);
  const setAuthReady = useTraceStore((state) => state.setAuthReady);
  const loadLocalData = useTraceStore((state) => state.loadLocalData);
  const switchAccount = useTraceStore((state) => state.switchAccount);
  const setTexture = useTraceStore((state) => state.setTexture);
  const createAndOpenNoteWindow = useTraceStore((state) => state.createAndOpenNoteWindow);
  const syncNow = useTraceStore((state) => state.syncNow);
  const updateNoteBounds = useTraceStore((state) => state.updateNoteBounds);

  const context = getWindowContext();

  useEffect(() => {
    loadLocalData();

    const unsubscribe = watchAuth((authUser) => {
      if (authUser) {
        setUser({ uid: authUser.uid, email: authUser.email ?? 'unknown@example.com' });
      } else {
        setUser(null);
      }
      setAuthReady(true);
    });

    const stopShortcut = window.traceDesktop?.onAccountShortcut((shortcutAccount) => {
      switchAccount(shortcutAccount);
    });

    const stopBounds = window.traceDesktop?.onNoteWindowBounds((payload) => {
      void updateNoteBounds(payload);
    });

    return () => {
      unsubscribe();
      stopShortcut?.();
      stopBounds?.();
    };
  }, [loadLocalData, setAuthReady, setUser, switchAccount, updateNoteBounds]);

  useEffect(() => {
    if (context.view !== 'menu') return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        void window.traceDesktop?.closeMainMenu();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [context.view]);

  useEffect(() => {
    if (context.account === 'work' || context.account === 'personal') {
      switchAccount(context.account);
    }
  }, [context.account, switchAccount]);

  const note = useMemo(() => {
    if (!context.noteId) return undefined;
    return notes.find((entry) => entry.id === context.noteId);
  }, [context.noteId, notes]);

  if (!authReady) return <main className="app"><p>Loading...</p></main>;

  if (context.view === 'launcher') {
    return (
      <main className="launcher-shell">
        <LauncherWidget />
      </main>
    );
  }

  if (context.view === 'note') {
    if (!note) return <main className="note-shell"><p className="missing">Note not found.</p></main>;
    return <NoteWindow note={note} />;
  }

  return (
    <MainMenu
      firebaseEnabled={firebaseEnabled}
      userEmail={user?.email}
      account={account}
      currentTexture={currentTexture[account]}
      isSyncing={sync.isSyncing}
      queueSize={sync.offlineQueue}
      lastSyncedAt={sync.lastSyncedAt}
      onSwitchAccount={switchAccount}
      onSelectTexture={(texture) => setTexture(account, texture)}
      onCreateNote={createAndOpenNoteWindow}
      onSync={syncNow}
    />
  );
}
