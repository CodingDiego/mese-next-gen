import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { clearSavedLogin } from '../auth/credentials';
import { api } from '../lib/api';
import { queryKeys } from '../lib/queryKeys';
import { useLogoutMutation } from '../hooks/queries';
import type { Subscribes } from '../types';

interface Props {
  connected: boolean;
  user: string | null;
  subscribes: Subscribes;
  currentGame: string | null;
  gameType: 'mese' | 'rtmese';
  onLoadGame: (game: string) => void;
  onSetGameType: (t: 'mese' | 'rtmese') => void;
  onMessage: (msg: string) => void;
}

export function Sidebar({
  connected, user, subscribes, currentGame,
  gameType, onLoadGame, onSetGameType, onMessage,
}: Props) {
  const [subGame, setSubGame] = useState('');
  const [collapsed, setCollapsed] = useState(false);
  const queryClient = useQueryClient();
  const logoutMutation = useLogoutMutation();
  const subscribeMutation = useMutation({
    mutationFn: api.subscribe,
    onSuccess: (data) => {
      setSubGame('');
      queryClient.setQueryData(queryKeys.games.all, data);
      void queryClient.invalidateQueries({ queryKey: queryKeys.games.all });
    },
    onError: () => onMessage('Subscription failed'),
  });

  const handleSubscribe = (e: FormEvent) => {
    e.preventDefault();
    if (!subGame || subscribeMutation.isPending) return;
    subscribeMutation.mutate({ game: subGame, enabled: !subscribes[subGame] });
  };

  const activeGames = useMemo(() => Object.entries(subscribes)
    .filter((entry): entry is [string, true] => entry[1] === true)
    .map(([k]) => k)
    .sort((a, b) => a.localeCompare(b)), [subscribes]);

  if (collapsed) {
    return (
      <aside className="sidebar collapsed">
        <button type="button" className="sidebar-toggle" onClick={() => setCollapsed(false)} aria-label="Open sidebar">&gt;</button>
      </aside>
    );
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <button type="button" className="sidebar-toggle" onClick={() => setCollapsed(true)} aria-label="Collapse sidebar">&lt;</button>
        <h1>MESE</h1>
      </div>

      <div className="sidebar-status">
        <span className={`dot ${connected ? 'green' : 'red'}`} />
        {connected ? 'HTTP ready' : 'Offline'}
      </div>

      {user && (
        <>
          <div className="sidebar-section">
            <div className="sidebar-user">Player: <strong>{user}</strong></div>
          </div>

          <div className="sidebar-section">
            <div className="mode-switch" role="group" aria-label="Game mode">
              <button
                type="button"
                className={gameType === 'mese' ? 'active' : ''}
                onClick={() => onSetGameType('mese')}
              >
                Classic
              </button>
              <button
                type="button"
                className={gameType === 'rtmese' ? 'active' : ''}
                onClick={() => onSetGameType('rtmese')}
              >
                Realtime
              </button>
            </div>
          </div>

          <div className="sidebar-section">
            <h3>Subscribe</h3>
            <form onSubmit={handleSubscribe} className="subscribe-form">
              <input
                type="text"
                value={subGame}
                onChange={(e) => setSubGame(e.target.value)}
                placeholder="Game name"
                maxLength={32}
              />
              <button type="submit" disabled={subscribeMutation.isPending}>Toggle</button>
            </form>
          </div>

          {activeGames.length > 0 && (
            <div className="sidebar-section">
              <h3>Games</h3>
              <div className="game-list">
                {activeGames.map((g) => (
                  <button
                    key={g}
                    className={`game-btn ${g === currentGame ? 'active' : ''}`}
                    onClick={() => onLoadGame(g)}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="sidebar-section">
            <button className="btn-secondary" onClick={() => {
              clearSavedLogin();
              logoutMutation.mutate(undefined, {
                onSuccess: () => onMessage('Signed out'),
              });
            }}>
              Switch User
            </button>
          </div>
        </>
      )}
    </aside>
  );
}
