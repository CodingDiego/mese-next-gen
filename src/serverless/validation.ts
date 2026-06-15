import { z } from 'zod';
import { gameNameRe, presetRe } from '../util/verify';

export const gameNameSchema = z.string().max(32).regex(gameNameRe);
export const clientTokenSchema = z.string().regex(/^[0-9a-f]{64}$/i).transform((value) => value.toLowerCase());
export const settingsOverrideSchema = z.record(z.string(), z.number()).default({});

export const loginSchema = z.object({
  user: gameNameSchema,
  password: clientTokenSchema,
});

export const passwordSchema = z.object({
  password: clientTokenSchema,
  newPassword: clientTokenSchema,
});

export const subscriptionSchema = z.object({
  game: gameNameSchema,
  enabled: z.boolean(),
});

export const messageSchema = z.object({
  message: z.string().trim().min(1).max(256),
});

export const meseInitSchema = z.object({
  game: gameNameSchema,
  players: z.array(gameNameSchema).min(1),
  preset: z.string().regex(presetRe),
  settings: z.array(settingsOverrideSchema),
});

export const meseAllocSchema = z.object({
  settings: z.array(settingsOverrideSchema),
});

export const meseSubmitSchema = z.object({
  period: z.number().int(),
  price: z.number(),
  prod: z.number().int(),
  mk: z.number(),
  ci: z.number(),
  rd: z.number(),
});

export const rtmeseInitSchema = z.object({
  game: gameNameSchema,
  players: z.array(gameNameSchema).min(1),
  ticks: z.number().int().positive(),
  events: z.array(z.record(z.string(), z.record(z.string(), z.number()))),
});

export const rtmeseScheduleSchema = z.object({
  delay: z.number().int().min(0),
});

export const rtmeseSubmitSchema = z.object({
  price: z.number(),
  prod_rate: z.number(),
  mk: z.number(),
  ci: z.number(),
  rd: z.number(),
});
