import { FormEvent, useState } from 'react';
import { login, register } from '../services/firebase';

type Props = {
  firebaseEnabled: boolean;
};

export function AuthPanel({ firebaseEnabled }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const onSubmit = async (event: FormEvent, mode: 'login' | 'register') => {
    event.preventDefault();
    setError('');

    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(email, password);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Authentication failed';
      setError(message);
    }
  };

  return (
    <form className="auth-panel">
      <h2>Sign in to Sync</h2>
      {!firebaseEnabled && <p className="warning">Set `VITE_FIREBASE_*` env vars to enable auth/sync.</p>}
      <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <input
        type="password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
      />
      <div className="row">
        <button disabled={!firebaseEnabled} onClick={(e) => onSubmit(e, 'login')}>
          Login
        </button>
        <button disabled={!firebaseEnabled} onClick={(e) => onSubmit(e, 'register')}>
          Register
        </button>
      </div>
      {error && <p className="error">{error}</p>}
    </form>
  );
}
