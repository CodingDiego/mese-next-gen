import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
dotenv.config({ path: path.join(projectRoot, '.env') });

function envString(raw: string | undefined): string | undefined {
  if (raw === undefined) return undefined;
  let s = raw.trim();
  if (
    (s.startsWith('"') && s.endsWith('"') && s.length >= 2) ||
    (s.startsWith("'") && s.endsWith("'") && s.length >= 2)
  ) {
    s = s.slice(1, -1).trim();
  }
  return s;
}

export const config = {
  databaseUrl:
    envString(process.env.DATABASE_URL) ||
    'postgresql://postgres:postgres@localhost:5432/mese',
  sessionSecret:
    envString(process.env.SESSION_SECRET) ||
    'local-dev-change-me',
  sessionMaxAgeSeconds: parseInt(process.env.SESSION_MAX_AGE_SECONDS || '604800', 10),

  adminUser: envString(process.env.ADMIN_USER) || 'admin',
  adminPassword: envString(process.env.ADMIN_PASSWORD) || 'echopen',

  meseMaxPlayers: 32,

  rtmeseDelta: parseFloat(process.env.RTMESE_DELTA || '0.01'),
  rtmeseInterval: parseInt(process.env.RTMESE_INTERVAL || '1000', 10),
  rtmeseMaxPlayers: 32,
} as const;
