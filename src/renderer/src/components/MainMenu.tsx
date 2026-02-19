import { logout } from '../services/firebase';
import type { TextureType } from '../types';
import { AuthPanel } from './AuthPanel';

const textures: TextureType[] = ['matte', 'neon', 'recycled', 'vellum'];

type Props = {
  firebaseEnabled: boolean;
  userEmail?: string;
  account: 'work' | 'personal';
  currentTexture: TextureType;
  isSyncing: boolean;
  queueSize: number;
  lastSyncedAt?: string;
  onSwitchAccount: (account: 'work' | 'personal') => void;
  onSelectTexture: (texture: TextureType) => Promise<void>;
  onCreateNote: () => Promise<void>;
  onSync: () => Promise<void>;
};

export function MainMenu({
  firebaseEnabled,
  userEmail,
  account,
  currentTexture,
  isSyncing,
  queueSize,
  lastSyncedAt,
  onSwitchAccount,
  onSelectTexture,
  onCreateNote,
  onSync
}: Props) {
  return (
    <main className="menu-shell">
      <section className="menu-panel">
        <div className="row">
          <button className={account === 'work' ? 'active' : ''} onClick={() => onSwitchAccount('work')}>
            Work
          </button>
          <button className={account === 'personal' ? 'active' : ''} onClick={() => onSwitchAccount('personal')}>
            Personal
          </button>
          <button className="ghost" onClick={() => window.traceDesktop?.closeMainMenu()}>
            Close
          </button>
        </div>

        <div className="row">
          <select value={currentTexture} onChange={(e) => onSelectTexture(e.target.value as TextureType)}>
            {textures.map((texture) => (
              <option key={texture} value={texture}>
                {texture}
              </option>
            ))}
          </select>
          <button onClick={onCreateNote}>New Note</button>
          <button onClick={onSync} disabled={!userEmail || isSyncing}>
            {isSyncing ? 'Syncing...' : 'Sync'}
          </button>
        </div>

        <p className="menu-meta">Queue: {queueSize}{lastSyncedAt ? ` • Synced ${new Date(lastSyncedAt).toLocaleTimeString()}` : ''}</p>

        {!userEmail && <AuthPanel firebaseEnabled={firebaseEnabled} />}
        {userEmail && (
          <div className="row">
            <span className="menu-user">{userEmail}</span>
            <button className="ghost" onClick={() => logout()}>
              Logout
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
