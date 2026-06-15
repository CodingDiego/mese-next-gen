import type { SettingsOverride } from './types';

export interface Preset {
  totalTick: number;
  delta: number;
  overrides: SettingsOverride[];
}

export const presets: Record<string, Preset> = {
  standard: {
    totalTick: 12,
    delta: 1,
    overrides: [{}],
  },
  short: {
    totalTick: 6,
    delta: 1,
    overrides: [{}],
  },
  long: {
    totalTick: 24,
    delta: 1,
    overrides: [{}],
  },
};

export function getPreset(name: string): Preset {
  const p = presets[name];
  if (!p) throw new Error(`Unknown preset: ${name}`);
  return p;
}
