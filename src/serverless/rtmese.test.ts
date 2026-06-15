import { describe, expect, test } from 'bun:test';
import { initRealtimeGameState, advanceRealtimeState } from './rtmese';

describe('serverless realtime advancement', () => {
  test('advances pending ticks from elapsed time after the start delay', () => {
    const game = initRealtimeGameState(2, 10, {});
    const runtime = {
      running: true,
      scheduledAt: 1_000,
      delayTicks: 2,
      intervalMs: 1_000,
    };

    const result = advanceRealtimeState(game, runtime, 6_000);

    expect(result.state.now_tick).toBe(3);
    expect(result.playing).toBe(true);
    expect(result.delay).toBe(0);
  });

  test('does not double-advance when called again for the same elapsed time', () => {
    const game = initRealtimeGameState(2, 10, {});
    const runtime = {
      running: true,
      scheduledAt: 1_000,
      delayTicks: 0,
      intervalMs: 1_000,
    };

    const first = advanceRealtimeState(game, runtime, 3_000);
    const second = advanceRealtimeState(first.state, runtime, 3_000);

    expect(first.state.now_tick).toBe(2);
    expect(second.state.now_tick).toBe(2);
  });
});
