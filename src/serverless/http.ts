import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ZodError, type ZodType } from 'zod';
import { readSession, type SessionData } from './session';

export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message = code,
  ) {
    super(message);
  }
}

export type ApiHandler = (req: VercelRequest, res: VercelResponse) => Promise<void>;

export function handler(fn: ApiHandler): ApiHandler {
  return async (req, res) => {
    try {
      await fn(req, res);
    } catch (error) {
      if (error instanceof HttpError) {
        res.status(error.status).json({ ok: false, error: error.code, message: error.message });
        return;
      }
      if (error instanceof ZodError) {
        res.status(400).json({ ok: false, error: 'invalid_request', issues: error.issues });
        return;
      }
      console.error(error);
      res.status(500).json({ ok: false, error: 'internal_error' });
    }
  };
}

export function allowMethods(req: VercelRequest, methods: string[]): void {
  if (!methods.includes(req.method ?? '')) {
    throw new HttpError(405, 'method_not_allowed');
  }
}

export function requireSession(req: VercelRequest): SessionData {
  const session = readSession(req);
  if (!session) throw new HttpError(401, 'unauthorized');
  return session;
}

export function requireAdmin(req: VercelRequest): SessionData {
  const session = requireSession(req);
  if (!session.sudo) throw new HttpError(403, 'forbidden');
  return session;
}

export function parseBody<T>(req: VercelRequest, schema: ZodType<T>): T {
  const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  return schema.parse(body ?? {});
}

export function routeParam(req: VercelRequest, name: string): string {
  const value = req.query[name];
  if (Array.isArray(value)) return value[0] ?? '';
  return value ?? '';
}

export function ok(res: VercelResponse, data: Record<string, unknown> = {}): void {
  res.status(200).json({ ok: true, ...data });
}
