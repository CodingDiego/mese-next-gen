import { useState, type FormEvent } from 'react';
import {
  DEFAULT_LOGIN_PASSWORD,
  DEFAULT_LOGIN_USER,
  hashClientPasswordToken,
  saveLogin,
} from '../auth/credentials';
import { useLoginMutation } from '../hooks/queries';
import { useApp } from '../context/AppContext';

export function Login() {
  const [name, setName] = useState(DEFAULT_LOGIN_USER);
  const [password, setPassword] = useState(DEFAULT_LOGIN_PASSWORD);
  const [remember, setRemember] = useState(true);
  const loginMutation = useLoginMutation();
  const { addMessage } = useApp();

  const submitLogin = async (user: string, plainPassword: string) => {
    if (!user || !plainPassword || loginMutation.isPending) return;
    const creds = {
      user,
      password: (await hashClientPasswordToken(plainPassword)).toLowerCase(),
    };

    loginMutation.mutate(creds, {
      onSuccess: (data) => {
        if (remember) saveLogin(creds);
        addMessage(data.isNew ? `New user: ${data.user}` : `Login: ${data.user}`);
      },
      onError: () => addMessage('Wrong password'),
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await submitLogin(name, password);
  };

  const useDefaultAdmin = async () => {
    setName(DEFAULT_LOGIN_USER);
    setPassword(DEFAULT_LOGIN_PASSWORD);
    await submitLogin(DEFAULT_LOGIN_USER, DEFAULT_LOGIN_PASSWORD);
  };

  return (
    <div className="card login-card">
      <h2>Admin Login</h2>
      <p className="login-hint">
        Default access: <strong>{DEFAULT_LOGIN_USER}</strong> / <strong>{DEFAULT_LOGIN_PASSWORD}</strong>
      </p>
      <form onSubmit={handleSubmit}>
        <label>
          Name
          <input
            type="text"
            maxLength={32}
            pattern="^[A-Za-z0-9_ ]+$"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
          />
        </label>
        <label>
          Password
          <input
            type="password"
            maxLength={32}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <label className="checkbox-label">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          Remember me
        </label>
        <button type="submit" disabled={loginMutation.isPending}>
          {loginMutation.isPending ? 'Signing in...' : 'Sign In'}
        </button>
        <button
          type="button"
          className="btn-secondary"
          disabled={loginMutation.isPending}
          onClick={() => void useDefaultAdmin()}
        >
          Use default admin
        </button>
      </form>
    </div>
  );
}
