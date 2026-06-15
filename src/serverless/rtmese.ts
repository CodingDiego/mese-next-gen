import { config } from '../config';
import { getGame, saveGameState, setGameRuntime, withGameLock, type Conn, type GameDoc } from '../db/index';
import { execStep, initGame } from '../simulation/index';
import type { GameSettings, RtGameState } from '../simulation/types';

export interface RealtimeRuntime {
  running: boolean;
  scheduledAt: number;
  delayTicks: number;
  intervalMs: number;
  startTick?: number;
}

export interface RealtimeAdvanceResult {
  state: RtGameState;
  runtime: RealtimeRuntime | null;
  playing: boolean;
  delay: number;
}

export function initRealtimeGameState(
  count: number,
  ticks: number,
  events: Record<number, Partial<GameSettings>>,
): RtGameState {
  const game = initGame(count, ticks, config.rtmeseDelta) as RtGameState;
  game.events = events;
  game.submissions = {};
  return game;
}

function execRealtimeStep(game: RtGameState): boolean {
  const event = game.events[game.now_tick];
  if (event) {
    const settings = game.settings as unknown as Record<string, number>;
    for (const [key, value] of Object.entries(event)) {
      if (typeof settings[key] === 'number' && typeof value === 'number') {
        settings[key] = value;
      }
    }
  }

  const submissions = game.submissions[game.now_tick];
  if (submissions) {
    for (const [playerIndex, values] of Object.entries(submissions)) {
      const i = Number(playerIndex);
      game.decisions.price[i] = values[0];
      game.decisions.prod_rate[i] = values[1];
      game.decisions.mk[i] = values[2];
      game.decisions.ci[i] = values[3];
      game.decisions.rd[i] = values[4];
    }
  }

  return execStep(game);
}

export function advanceRealtimeState(
  state: RtGameState,
  runtime: RealtimeRuntime | null,
  nowMs = Date.now(),
): RealtimeAdvanceResult {
  if (!runtime?.running) {
    return { state, runtime: null, playing: false, delay: 0 };
  }

  const intervalMs = Math.max(runtime.intervalMs, 1);
  const elapsedTicks = Math.max(0, Math.floor((nowMs - runtime.scheduledAt) / intervalMs));
  const delay = Math.max(runtime.delayTicks - elapsedTicks, 0);
  const startTick = runtime.startTick ?? 0;
  const targetTick = Math.min(
    state.total_tick,
    startTick + Math.max(0, elapsedTicks - runtime.delayTicks),
  );

  let stillRunning = state.now_tick < state.total_tick;
  while (state.now_tick < targetTick && stillRunning) {
    stillRunning = execRealtimeStep(state);
  }

  const nextRuntime = stillRunning ? runtime : null;
  return {
    state,
    runtime: nextRuntime,
    playing: Boolean(nextRuntime),
    delay: nextRuntime ? delay : 0,
  };
}

export async function advanceRealtimeGame(
  gameName: string,
  nowMs = Date.now(),
): Promise<{ doc: GameDoc | null; playing: boolean; delay: number }> {
  return withGameLock(gameName, async (tx: Conn) => {
    const doc = await getGame(gameName, tx);
    if (!doc || doc.type !== 'rtmese') return { doc, playing: false, delay: 0 };

    const beforeTick = (doc.state as RtGameState).now_tick;
    const advanced = advanceRealtimeState(doc.state as RtGameState, doc.runtime, nowMs);
    if (advanced.runtime !== doc.runtime || advanced.state.now_tick !== beforeTick) {
      const saved = await saveGameState(gameName, advanced.state, advanced.runtime, tx);
      return { doc: saved, playing: advanced.playing, delay: advanced.delay };
    }

    return { doc, playing: advanced.playing, delay: advanced.delay };
  });
}

export async function scheduleRealtimeGame(gameName: string, delayTicks: number): Promise<GameDoc | null> {
  return withGameLock(gameName, async (tx: Conn) => {
    const doc = await getGame(gameName, tx);
    if (!doc || doc.type !== 'rtmese') return null;
    if (doc.runtime?.running) return doc;

    const state = doc.state as RtGameState;
    const runtime: RealtimeRuntime = {
      running: true,
      scheduledAt: Date.now(),
      delayTicks,
      intervalMs: config.rtmeseInterval,
      startTick: state.now_tick,
    };

    return setGameRuntime(gameName, runtime, tx);
  });
}

export async function stopRealtimeGame(gameName: string): Promise<GameDoc | null> {
  return withGameLock(gameName, async (tx: Conn) => {
    const doc = await getGame(gameName, tx);
    if (!doc || doc.type !== 'rtmese') return null;
    const advanced = advanceRealtimeState(doc.state as RtGameState, doc.runtime);
    return saveGameState(gameName, advanced.state, null, tx);
  });
}
