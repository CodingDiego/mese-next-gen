import { useEffect, useMemo, useRef } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { loadSavedLogin } from './auth/credentials';
import { useGamesQuery, useLoginMutation, useMessagesQuery, useSessionQuery } from './hooks/queries';
import { Login } from './components/Login';
import { Sidebar } from './components/Sidebar';
import { MeseGame } from './components/MeseGame';
import { RtmeseGame } from './components/RtmeseGame';
import { AdminPanel } from './components/AdminPanel';
import { Messages, type MessageItem } from './components/Messages';

function AppShell() {
  const {
    currentGame,
    gameType,
    setGameType,
    localMessages,
    addMessage,
    loadGame,
  } = useApp();
  const sessionQuery = useSessionQuery();
  const user = sessionQuery.data?.user ?? null;
  const isAdmin = Boolean(sessionQuery.data?.isAdmin);
  const gamesQuery = useGamesQuery(Boolean(user));
  const messagesQuery = useMessagesQuery(Boolean(user));
  const loginMutation = useLoginMutation();
  const didAutoLogin = useRef(false);

  useEffect(() => {
    if (didAutoLogin.current || sessionQuery.isLoading || user) return;
    const saved = loadSavedLogin();
    if (!saved) return;
    didAutoLogin.current = true;
    loginMutation.mutate(saved, {
      onSuccess: (data) => addMessage(`Login: ${data.user}`),
      onError: () => addMessage('Saved login failed'),
    });
  }, [addMessage, loginMutation, sessionQuery.isLoading, user]);

  const messages = useMemo<MessageItem[]>(() => {
    const remote = messagesQuery.data?.map((message) => ({
      id: `remote-${message.id}`,
      text: `[Admin] ${message.body}`,
    })) ?? [];
    return [...localMessages, ...remote].slice(0, 50);
  }, [localMessages, messagesQuery.data]);

  return (
    <div className="app">
      <Sidebar
        connected={!sessionQuery.isError}
        user={user}
        subscribes={gamesQuery.data ?? {}}
        currentGame={currentGame}
        gameType={gameType}
        onLoadGame={loadGame}
        onSetGameType={setGameType}
        onMessage={addMessage}
      />

      <main className="main">
        <Messages messages={messages} />

        {!user && <Login />}

        {user && currentGame && gameType === 'mese' && (
          <MeseGame game={currentGame} user={user} onMessage={addMessage} />
        )}

        {user && currentGame && gameType === 'rtmese' && (
          <RtmeseGame game={currentGame} user={user} onMessage={addMessage} />
        )}

        {isAdmin && <AdminPanel onMessage={addMessage} />}
      </main>
    </div>
  );
}

export function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
