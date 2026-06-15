import { and, desc, eq, sql } from 'drizzle-orm';
import { getDb, type Db } from './client';
import { games, messages, subscriptions, users, type GameRow, type MessageRow, type UserRow } from './schema';
import type { GameState, RtGameState } from '../simulation/types';
import type { RealtimeRuntime } from '../serverless/rtmese';

type Conn = Db;

function conn(db?: Conn): Conn {
  return db ?? getDb();
}

function nowUid(): number {
  return Date.now();
}

export async function withGameLock<T>(game: string, fn: (tx: Conn) => Promise<T>): Promise<T> {
  return getDb().transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${game}))`);
    return fn(tx);
  });
}

export async function listUsers(db?: Conn): Promise<string[]> {
  const rows = await conn(db).select({ username: users.username }).from(users).orderBy(users.username);
  return rows.map((row) => row.username);
}

export interface UserDoc {
  _id: string;
  password?: string | null;
}

export async function getUser(user: string, db?: Conn): Promise<UserDoc | null> {
  const [row] = await conn(db).select().from(users).where(eq(users.username, user)).limit(1);
  if (!row) return null;
  return { _id: row.username, password: row.passwordHash };
}

export async function setUserPassword(user: string, hash: string, db?: Conn): Promise<void> {
  await conn(db)
    .insert(users)
    .values({ username: user, passwordHash: hash })
    .onConflictDoUpdate({
      target: users.username,
      set: { passwordHash: hash },
    });
}

export async function getUserSubscribes(user: string, db?: Conn): Promise<Record<string, boolean> | null> {
  const exists = await getUser(user, db);
  if (!exists) return null;
  const rows = await conn(db)
    .select({ gameName: subscriptions.gameName, enabled: subscriptions.enabled })
    .from(subscriptions)
    .where(eq(subscriptions.username, user));
  return Object.fromEntries(rows.map((row) => [row.gameName, row.enabled]));
}

export async function setUserSubscribe(
  user: string,
  game: string,
  enabled: boolean,
  db?: Conn,
): Promise<Record<string, boolean> | null> {
  const exists = await getUser(user, db);
  if (!exists) return null;
  await conn(db)
    .insert(subscriptions)
    .values({ username: user, gameName: game, enabled })
    .onConflictDoUpdate({
      target: [subscriptions.username, subscriptions.gameName],
      set: { enabled },
    });
  return getUserSubscribes(user, db);
}

export async function listGames(db?: Conn): Promise<string[]> {
  const rows = await conn(db).select({ name: games.name }).from(games).orderBy(games.name);
  return rows.map((row) => row.name);
}

export interface GameDoc {
  _id: string;
  uid: number;
  type: string;
  players: string[];
  data: string;
  state: GameState | RtGameState;
  runtime: RealtimeRuntime | null;
}

function toGameDoc(row: GameRow): GameDoc {
  return {
    _id: row.name,
    uid: row.uid,
    type: row.type,
    players: row.players ?? [],
    data: JSON.stringify(row.state),
    state: row.state,
    runtime: row.runtime ?? null,
  };
}

export async function getGame(game: string, db?: Conn): Promise<GameDoc | null> {
  const [row] = await conn(db).select().from(games).where(eq(games.name, game)).limit(1);
  return row ? toGameDoc(row) : null;
}

export async function getTypedGame(
  type: string,
  game: string,
  db?: Conn,
): Promise<{ uid: number; players: string[]; data: string } | 'not_found' | 'wrong_type'> {
  const doc = await getGame(game, db);
  if (!doc) return 'not_found';
  if (doc.type !== type) return 'wrong_type';
  return { uid: doc.uid, players: doc.players, data: doc.data };
}

export async function upsertGame(
  game: string,
  type: string,
  players: string[] | undefined,
  data: string | undefined,
  db?: Conn,
): Promise<void> {
  const current = await getGame(game, db);
  const nextPlayers = players ?? current?.players ?? [];
  const nextState = data !== undefined ? JSON.parse(data) as GameState | RtGameState : current?.state;
  if (!nextState) throw new Error(`Game "${game}" needs state for first insert`);

  await conn(db)
    .insert(games)
    .values({
      name: game,
      uid: nowUid(),
      type,
      players: nextPlayers,
      state: nextState,
      runtime: current?.runtime ?? null,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: games.name,
      set: {
        uid: nowUid(),
        type,
        players: nextPlayers,
        state: nextState,
        updatedAt: new Date(),
      },
    });
}

export async function saveGameState(
  game: string,
  state: GameState | RtGameState,
  runtime: RealtimeRuntime | null,
  db?: Conn,
): Promise<GameDoc | null> {
  const uid = nowUid();
  const [row] = await conn(db)
    .update(games)
    .set({ state, runtime, uid, updatedAt: new Date() })
    .where(eq(games.name, game))
    .returning();
  return row ? toGameDoc(row) : null;
}

export async function setGameRuntime(
  game: string,
  runtime: RealtimeRuntime | null,
  db?: Conn,
): Promise<GameDoc | null> {
  const uid = nowUid();
  const [row] = await conn(db)
    .update(games)
    .set({ runtime, uid, updatedAt: new Date() })
    .where(eq(games.name, game))
    .returning();
  return row ? toGameDoc(row) : null;
}

export async function gameExists(game: string, db?: Conn): Promise<boolean> {
  const [row] = await conn(db).select({ name: games.name }).from(games).where(eq(games.name, game)).limit(1);
  return row !== undefined;
}

export async function adminList(db?: Conn): Promise<{ users: string[]; games: string[] }> {
  const [userList, gameList] = await Promise.all([listUsers(db), listGames(db)]);
  return { users: userList, games: gameList };
}

export async function addMessage(body: string, db?: Conn): Promise<MessageRow> {
  const [row] = await conn(db).insert(messages).values({ body }).returning();
  return row;
}

export async function listMessages(afterId = 0, db?: Conn): Promise<MessageRow[]> {
  return conn(db)
    .select()
    .from(messages)
    .where(sql`${messages.id} > ${afterId}`)
    .orderBy(desc(messages.id))
    .limit(50);
}

export async function deleteSubscriptionForGame(game: string, db?: Conn): Promise<void> {
  await conn(db).delete(subscriptions).where(eq(subscriptions.gameName, game));
}

export type { Conn, UserRow, GameRow, MessageRow };
