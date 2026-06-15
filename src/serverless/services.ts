import { config } from '../config';
import * as db from '../db/index';
import {
  classicAlloc,
  classicClose,
  classicInit,
  classicSubmit,
  printPlayerReport,
  printPublicReport,
} from '../simulation/index';
import type { GameState, GameSettings, RtGameState, SettingsOverride } from '../simulation/types';
import {
  clientPasswordToken,
  clientTokensEqual,
  hashStoredPassword,
  verifyStoredPassword,
} from '../util/password';
import { HttpError } from './http';
import { advanceRealtimeGame, advanceRealtimeState, initRealtimeGameState, scheduleRealtimeGame, stopRealtimeGame } from './rtmese';

function findPlayer(players: string[], user?: string): number {
  if (!user) return -1;
  return players.findIndex((player) => player === user);
}

function gamePayload(
  gameName: string,
  uid: number,
  players: string[],
  state: GameState,
  player: number,
  extras: Record<string, unknown> = {},
) {
  const report = player >= 0 ? printPlayerReport(state, player) : printPublicReport(state);
  return {
    ...report,
    ...extras,
    game: gameName,
    uid,
    players,
  };
}

export async function login(user: string, clientToken: string): Promise<{ user: string; isAdmin: boolean; isNew: boolean }> {
  const existing = await db.getUser(user);
  let isNew = false;

  if (!existing) {
    await db.setUserPassword(user, await hashStoredPassword(clientToken));
    isNew = true;
  } else {
    const match = existing.password ? await verifyStoredPassword(existing.password, clientToken) : false;
    if (!match) throw new HttpError(401, 'login_failed', 'Wrong password');
  }

  const adminToken = clientPasswordToken(config.adminPassword);
  const isAdmin = user === config.adminUser && clientTokensEqual(clientToken, adminToken);
  return { user, isAdmin, isNew };
}

export async function changePassword(user: string, password: string, newPassword: string): Promise<void> {
  const existing = await db.getUser(user);
  if (!existing?.password) throw new HttpError(404, 'user_not_found');
  const match = await verifyStoredPassword(existing.password, password);
  if (!match) throw new HttpError(401, 'password_failed', 'Wrong password');
  await db.setUserPassword(user, await hashStoredPassword(newPassword));
}

export async function listPlayerGames(user: string): Promise<Record<string, boolean>> {
  const subscribes = await db.getUserSubscribes(user);
  if (!subscribes) throw new HttpError(404, 'user_not_found');
  return subscribes;
}

export async function setSubscription(user: string, game: string, enabled: boolean): Promise<Record<string, boolean>> {
  if (enabled && !(await db.gameExists(game))) {
    throw new HttpError(404, 'game_not_found');
  }
  const subscribes = await db.setUserSubscribe(user, game, enabled);
  if (!subscribes) throw new HttpError(403, 'subscription_not_allowed');
  return subscribes;
}

export async function getMeseReport(gameName: string, user?: string) {
  const doc = await db.getGame(gameName);
  if (!doc) throw new HttpError(404, 'game_not_found');
  if (doc.type !== 'mese') throw new HttpError(409, 'wrong_type');
  return gamePayload(gameName, doc.uid, doc.players, doc.state as GameState, findPlayer(doc.players, user));
}

export async function submitMese(gameName: string, user: string, input: {
  period: number;
  price: number;
  prod: number;
  mk: number;
  ci: number;
  rd: number;
}) {
  return db.withGameLock(gameName, async (tx) => {
    const doc = await db.getGame(gameName, tx);
    if (!doc) throw new HttpError(404, 'game_not_found');
    if (doc.type !== 'mese') throw new HttpError(409, 'wrong_type');
    const player = findPlayer(doc.players, user);
    if (player < 0) throw new HttpError(403, 'submit_not_allowed');

    const state = doc.state as GameState;
    const accepted = classicSubmit(state, player, input.period, input.price, input.prod, input.mk, input.ci, input.rd);
    if (!accepted) throw new HttpError(409, 'submit_declined');

    classicClose(state);
    const saved = await db.saveGameState(gameName, state, doc.runtime, tx);
    return gamePayload(gameName, saved?.uid ?? Date.now(), doc.players, state, player);
  });
}

export async function initMese(input: {
  game: string;
  players: string[];
  preset: string;
  settings: SettingsOverride[];
}): Promise<void> {
  if (input.players.length > config.meseMaxPlayers) {
    throw new HttpError(400, 'player_limit', String(config.meseMaxPlayers));
  }
  if (await db.gameExists(input.game)) throw new HttpError(409, 'game_exists');

  const state = classicInit(input.players.length, input.preset, input.settings);
  await db.upsertGame(input.game, 'mese', input.players, JSON.stringify(state));
  for (const player of input.players) {
    await db.setUserSubscribe(player, input.game, true);
  }
}

export async function allocMese(gameName: string, settings: SettingsOverride[]): Promise<void> {
  await db.withGameLock(gameName, async (tx) => {
    const doc = await db.getGame(gameName, tx);
    if (!doc) throw new HttpError(404, 'game_not_found');
    if (doc.type !== 'mese') throw new HttpError(409, 'wrong_type');
    const state = doc.state as GameState;
    classicAlloc(state, settings);
    await db.saveGameState(gameName, state, doc.runtime, tx);
  });
}

function eventsArrayToMap(events: Array<Record<string, Partial<GameSettings>>>): Record<number, Partial<GameSettings>> {
  const map: Record<number, Partial<GameSettings>> = {};
  for (const eventObj of events) {
    for (const [tick, settings] of Object.entries(eventObj)) {
      map[Number(tick)] = settings;
    }
  }
  return map;
}

export async function initRtmese(input: {
  game: string;
  players: string[];
  ticks: number;
  events: Array<Record<string, Partial<GameSettings>>>;
}): Promise<void> {
  if (input.players.length > config.rtmeseMaxPlayers) {
    throw new HttpError(400, 'player_limit', String(config.rtmeseMaxPlayers));
  }
  if (await db.gameExists(input.game)) throw new HttpError(409, 'game_exists');

  const state = initRealtimeGameState(input.players.length, input.ticks, eventsArrayToMap(input.events));
  await db.upsertGame(input.game, 'rtmese', input.players, JSON.stringify(state));
  for (const player of input.players) {
    await db.setUserSubscribe(player, input.game, true);
  }
}

export async function scheduleRtmese(gameName: string, delay: number): Promise<void> {
  const doc = await scheduleRealtimeGame(gameName, delay);
  if (!doc) throw new HttpError(404, 'game_not_found');
  if (doc.runtime?.running && (doc.state as RtGameState).now_tick > 0) return;
}

export async function stopRtmese(gameName: string): Promise<void> {
  const doc = await stopRealtimeGame(gameName);
  if (!doc) throw new HttpError(404, 'game_not_found');
}

export async function getRtmeseReport(gameName: string, user?: string) {
  const advanced = await advanceRealtimeGame(gameName);
  const doc = advanced.doc;
  if (!doc) throw new HttpError(404, 'game_not_found');
  if (doc.type !== 'rtmese') throw new HttpError(409, 'wrong_type');
  return gamePayload(gameName, doc.uid, doc.players, doc.state as RtGameState, findPlayer(doc.players, user), {
    playing: advanced.playing,
    delay: advanced.delay,
  });
}

export async function submitRtmese(gameName: string, user: string, input: {
  price: number;
  prod_rate: number;
  mk: number;
  ci: number;
  rd: number;
}): Promise<void> {
  await db.withGameLock(gameName, async (tx) => {
    const doc = await db.getGame(gameName, tx);
    if (!doc) throw new HttpError(404, 'game_not_found');
    if (doc.type !== 'rtmese') throw new HttpError(409, 'wrong_type');

    const advanced = advanceRealtimeState(doc.state as RtGameState, doc.runtime);
    if (!advanced.playing) throw new HttpError(409, 'game_not_running');

    const player = findPlayer(doc.players, user);
    if (player < 0) throw new HttpError(403, 'submit_not_allowed');

    const state = advanced.state;
    state.submissions[state.now_tick] ??= {};
    state.submissions[state.now_tick][player] = [
      input.price,
      input.prod_rate,
      input.mk,
      input.ci,
      input.rd,
    ];

    await db.saveGameState(gameName, state, advanced.runtime, tx);
  });
}
