import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { queryKeys } from '../lib/queryKeys';
import { useAdminListQuery } from '../hooks/queries';

interface Props {
  onMessage: (msg: string) => void;
}

function parsePlayerList(csv: string): string[] {
  return csv.split(',').map((segment: string) => segment.trim()).filter(Boolean);
}

function parseJsonField<T>(value: string, fallback: T): T {
  if (!value.trim()) return fallback;
  return JSON.parse(value) as T;
}

export function AdminPanel({ onMessage }: Props) {
  const queryClient = useQueryClient();
  const adminListQuery = useAdminListQuery(true);
  const [broadcastMsg, setBroadcastMsg] = useState('');

  const [meseGame, setMeseGame] = useState('');
  const [mesePlayers, setMesePlayers] = useState('');
  const [mesePreset, setMesePreset] = useState('standard');
  const [meseSettings, setMeseSettings] = useState('[{}]');

  const [rtGame, setRtGame] = useState('');
  const [rtPlayers, setRtPlayers] = useState('');
  const [rtTicks, setRtTicks] = useState('600');
  const [rtDelay, setRtDelay] = useState('30');
  const [rtEvents, setRtEvents] = useState('[{}]');

  const invalidateAdmin = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.list });
    void queryClient.invalidateQueries({ queryKey: queryKeys.games.all });
  };

  const sendMessage = useMutation({
    mutationFn: api.sendMessage,
    onSuccess: () => {
      setBroadcastMsg('');
      void queryClient.invalidateQueries({ queryKey: queryKeys.messages.all });
    },
    onError: () => onMessage('Broadcast failed'),
  });

  const initMese = useMutation({
    mutationFn: api.adminMeseInit,
    onSuccess: () => {
      onMessage('MESE game created');
      invalidateAdmin();
    },
    onError: () => onMessage('Could not create MESE game'),
  });

  const allocMese = useMutation({
    mutationFn: api.adminMeseAlloc,
    onSuccess: () => {
      onMessage('Period allocated');
      void queryClient.invalidateQueries({ queryKey: queryKeys.mese.report(meseGame) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.meseReport(meseGame) });
    },
    onError: () => onMessage('Could not allocate period'),
  });

  const initRt = useMutation({
    mutationFn: api.adminRtmeseInit,
    onSuccess: () => {
      onMessage('RT game created');
      invalidateAdmin();
    },
    onError: () => onMessage('Could not create RT game'),
  });

  const scheduleRt = useMutation({
    mutationFn: api.adminRtmeseSchedule,
    onSuccess: () => {
      onMessage('Game scheduled');
      void queryClient.invalidateQueries({ queryKey: queryKeys.rtmese.report(rtGame) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.rtmeseReport(rtGame) });
    },
    onError: () => onMessage('Could not schedule game'),
  });

  const stopRt = useMutation({
    mutationFn: api.adminRtmeseStop,
    onSuccess: () => {
      onMessage('Game stopped');
      void queryClient.invalidateQueries({ queryKey: queryKeys.rtmese.report(rtGame) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.rtmeseReport(rtGame) });
    },
    onError: () => onMessage('Could not stop game'),
  });

  const broadcast = (e: FormEvent) => {
    e.preventDefault();
    if (broadcastMsg) sendMessage.mutate(broadcastMsg);
  };

  const initMeseGame = (e: FormEvent) => {
    e.preventDefault();
    try {
      initMese.mutate({
        game: meseGame,
        players: parsePlayerList(mesePlayers),
        preset: mesePreset,
        settings: parseJsonField<unknown[]>(meseSettings, [{}]),
      });
    } catch {
      onMessage('Invalid settings JSON');
    }
  };

  const allocMesePeriod = () => {
    try {
      allocMese.mutate({
        game: meseGame,
        settings: parseJsonField<unknown[]>(meseSettings, [{}]),
      });
    } catch {
      onMessage('Invalid settings JSON');
    }
  };

  const showMeseReport = async () => {
    try {
      const data = await queryClient.fetchQuery({
        queryKey: queryKeys.admin.meseReport(meseGame),
        queryFn: () => api.adminMeseReport(meseGame),
      });
      onMessage(`Report: ${JSON.stringify(data.report).slice(0, 200)}...`);
    } catch {
      onMessage('Could not load report');
    }
  };

  const initRtGame = (e: FormEvent) => {
    e.preventDefault();
    try {
      initRt.mutate({
        game: rtGame,
        players: parsePlayerList(rtPlayers),
        ticks: parseInt(rtTicks, 10),
        events: parseJsonField<unknown[]>(rtEvents, [{}]),
      });
    } catch {
      onMessage('Invalid events JSON');
    }
  };

  const showRtReport = async () => {
    try {
      const data = await queryClient.fetchQuery({
        queryKey: queryKeys.admin.rtmeseReport(rtGame),
        queryFn: () => api.adminRtmeseReport(rtGame),
      });
      onMessage(`RT Report: ${JSON.stringify(data.report).slice(0, 200)}...`);
    } catch {
      onMessage('Could not load RT report');
    }
  };

  const users = adminListQuery.data?.users ?? [];
  const games = adminListQuery.data?.games ?? [];

  return (
    <div className="admin-panel">
      <h2>Admin Panel</h2>

      <div className="admin-grid">
        <div className="card">
          <h3>Users & Games</h3>
          <button type="button" className="btn-secondary" onClick={() => void adminListQuery.refetch()}>Refresh</button>
          <div className="admin-lists">
            <div>
              <h4>Users ({users.length})</h4>
              <ul>{users.map((u) => <li key={u}>{u}</li>)}</ul>
            </div>
            <div>
              <h4>Games ({games.length})</h4>
              <ul>{games.map((g) => <li key={g}>{g}</li>)}</ul>
            </div>
          </div>
        </div>

        <div className="card">
          <h3>Broadcast</h3>
          <form onSubmit={broadcast} className="admin-form">
            <input value={broadcastMsg} onChange={(e) => setBroadcastMsg(e.target.value)} placeholder="Message" />
            <button type="submit" disabled={sendMessage.isPending}>Send</button>
          </form>
        </div>

        <div className="card">
          <h3>MESE Classic</h3>
          <form onSubmit={initMeseGame} className="admin-form">
            <input value={meseGame} onChange={(e) => setMeseGame(e.target.value)} placeholder="Game name" />
            <input value={mesePlayers} onChange={(e) => setMesePlayers(e.target.value)} placeholder="player1,player2,..." />
            <select value={mesePreset} onChange={(e) => setMesePreset(e.target.value)}>
              <option value="standard">Standard (12 periods)</option>
              <option value="short">Short (6 periods)</option>
              <option value="long">Long (24 periods)</option>
            </select>
            <textarea value={meseSettings} onChange={(e) => setMeseSettings(e.target.value)} rows={2} placeholder="[{}]" />
            <div className="btn-row">
              <button type="submit" disabled={initMese.isPending}>Create Game</button>
              <button type="button" onClick={allocMesePeriod} disabled={allocMese.isPending}>Alloc Period</button>
              <button type="button" onClick={() => void showMeseReport()}>Report</button>
            </div>
          </form>
        </div>

        <div className="card">
          <h3>MESE Realtime</h3>
          <form onSubmit={initRtGame} className="admin-form">
            <input value={rtGame} onChange={(e) => setRtGame(e.target.value)} placeholder="Game name" />
            <input value={rtPlayers} onChange={(e) => setRtPlayers(e.target.value)} placeholder="player1,player2,..." />
            <input value={rtTicks} onChange={(e) => setRtTicks(e.target.value)} placeholder="Ticks (e.g. 600)" type="number" />
            <input value={rtDelay} onChange={(e) => setRtDelay(e.target.value)} placeholder="Delay ticks" type="number" />
            <textarea value={rtEvents} onChange={(e) => setRtEvents(e.target.value)} rows={2} placeholder="[{}]" />
            <div className="btn-row">
              <button type="submit" disabled={initRt.isPending}>Create Game</button>
              <button type="button" onClick={() => scheduleRt.mutate({ game: rtGame, delay: parseInt(rtDelay, 10) })} disabled={scheduleRt.isPending}>Schedule</button>
              <button type="button" onClick={() => stopRt.mutate(rtGame)} disabled={stopRt.isPending}>Stop</button>
              <button type="button" onClick={() => void showRtReport()}>Report</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
