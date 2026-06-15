import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { MessageItem } from '../components/Messages';

export interface AppContextValue {
  currentGame: string | null;
  gameType: 'mese' | 'rtmese';
  setGameType: (t: 'mese' | 'rtmese') => void;
  localMessages: MessageItem[];
  addMessage: (msg: string) => void;
  loadGame: (game: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [currentGame, setCurrentGame] = useState<string | null>(null);
  const [gameType, setGameType] = useState<'mese' | 'rtmese'>('mese');
  const [localMessages, setLocalMessages] = useState<MessageItem[]>([]);

  const addMessage = useCallback((msg: string) => {
    setLocalMessages((prev) => [
      { id: `local-${Date.now()}-${Math.random().toString(36).slice(2)}`, text: msg },
      ...prev,
    ].slice(0, 50));
  }, []);

  const loadGame = useCallback((game: string) => {
    setCurrentGame(game);
    window.location.hash = game;
  }, []);

  useEffect(() => {
    const onHash = () => {
      const h = window.location.hash.slice(1);
      if (h) setCurrentGame(h);
    };
    window.addEventListener('hashchange', onHash);
    onHash();
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const value = useMemo<AppContextValue>(() => ({
    currentGame,
    gameType,
    setGameType,
    localMessages,
    addMessage,
    loadGame,
  }), [addMessage, currentGame, gameType, loadGame, localMessages]);

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}
