import { createHmac, timingSafeEqual } from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { parse, serialize } from 'cookie';
import { config } from '../config';

const COOKIE_NAME = 'mese_session';

export interface SessionData {
  user: string;
  sudo: boolean;
  exp: number;
}

function encode(value: unknown): string {
  return Buffer.from(JSON.stringify(value), 'utf8').toString('base64url');
}

function decode<T>(value: string): T | null {
  try {
    return JSON.parse(Buffer.from(value, 'base64url').toString('utf8')) as T;
  } catch {
    return null;
  }
}

function sign(payload: string): string {
  return createHmac('sha256', config.sessionSecret).update(payload).digest('base64url');
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function createSession(user: string, sudo: boolean): SessionData {
  return {
    user,
    sudo,
    exp: Math.floor(Date.now() / 1000) + config.sessionMaxAgeSeconds,
  };
}

export function readSession(req: VercelRequest): SessionData | null {
  const header = req.headers.cookie;
  if (!header) return null;
  const raw = parse(header)[COOKIE_NAME];
  if (!raw) return null;

  const [payload, signature] = raw.split('.');
  if (!payload || !signature || !safeEqual(signature, sign(payload))) return null;

  const session = decode<SessionData>(payload);
  if (!session || !session.user || session.exp < Math.floor(Date.now() / 1000)) return null;
  return session;
}

export function setSessionCookie(res: VercelResponse, session: SessionData): void {
  const payload = encode(session);
  res.setHeader('Set-Cookie', serialize(COOKIE_NAME, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: config.sessionMaxAgeSeconds,
  }));
}

export function clearSessionCookie(res: VercelResponse): void {
  res.setHeader('Set-Cookie', serialize(COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  }));
}
