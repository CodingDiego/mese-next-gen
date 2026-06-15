import type { GameState, SettingsOverride } from './types';
import { initGame, execStep } from './engine';
import { getPreset } from './presets';

/**
 * Initialize a classic (turn-based / period-based) MESE game.
 * Returns serializable game state.
 */
export function classicInit(
  playerCount: number,
  presetName: string,
  settingsOverrides: SettingsOverride[],
): GameState {
  const preset = getPreset(presetName);
  const game = initGame(playerCount, preset.totalTick, preset.delta);

  for (const overrides of settingsOverrides) {
    applyOverrides(game, overrides);
  }

  return game;
}

/**
 * Apply setting overrides to a game (used for alloc / between periods).
 */
export function applyOverrides(game: GameState, overrides: SettingsOverride): void {
  for (const [key, value] of Object.entries(overrides)) {
    if (key in game.settings && typeof value === 'number') {
      (game.settings as unknown as Record<string, number>)[key] = value;
    }
  }
}

/**
 * Submit a player's decisions for the current period.
 * Returns whether the submission was accepted (period matches).
 */
export function classicSubmit(
  game: GameState,
  player: number,
  period: number,
  price: number,
  prod: number,
  mk: number,
  ci: number,
  rd: number,
): boolean {
  if (Math.round(game.now_period) !== period) return false;
  if (player < 0 || player >= game.player_count) return false;

  game.decisions.price[player] = price;
  game.decisions.prod_rate[player] = game.data.size[player] > 0 ? prod / game.data.size[player] : 0;
  game.decisions.mk[player] = mk;
  game.decisions.ci[player] = ci;
  game.decisions.rd[player] = rd;

  return true;
}

/**
 * Attempt to close the current period (run one simulation step).
 * Returns true if the period was successfully closed (all players submitted
 * is the caller's responsibility to check before calling).
 */
export function classicClose(game: GameState): boolean {
  return execStep(game);
}

/**
 * Allocate additional periods with optional setting changes.
 */
export function classicAlloc(game: GameState, settingsList: SettingsOverride[]): void {
  for (const overrides of settingsList) {
    applyOverrides(game, overrides);
  }
  game.total_tick += settingsList.length;
}
