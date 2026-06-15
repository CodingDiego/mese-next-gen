import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  index,
  jsonb,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';
import type { GameState, RtGameState } from '../simulation/types';
import type { RealtimeRuntime } from '../serverless/rtmese';

export const users = pgTable('users', {
  username: varchar('username', { length: 32 }).primaryKey(),
  passwordHash: text('password_hash'),
});

export const games = pgTable(
  'games',
  {
    name: varchar('name', { length: 32 }).primaryKey(),
    uid: bigint('uid', { mode: 'number' }).notNull(),
    type: varchar('type', { length: 16 }).notNull(),
    players: jsonb('players').$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    state: jsonb('state').$type<GameState | RtGameState>().notNull(),
    runtime: jsonb('runtime').$type<RealtimeRuntime | null>(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('games_type_idx').on(table.type),
  ],
);

export const subscriptions = pgTable(
  'subscriptions',
  {
    username: varchar('username', { length: 32 }).notNull(),
    gameName: varchar('game_name', { length: 32 }).notNull(),
    enabled: boolean('enabled').notNull().default(true),
  },
  (table) => [
    primaryKey({ columns: [table.username, table.gameName] }),
    index('subscriptions_username_idx').on(table.username),
  ],
);

export const messages = pgTable('messages', {
  id: serial('id').primaryKey(),
  body: text('body').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const schema = {
  users,
  games,
  subscriptions,
  messages,
};

export type UserRow = typeof users.$inferSelect;
export type GameRow = typeof games.$inferSelect;
export type MessageRow = typeof messages.$inferSelect;
