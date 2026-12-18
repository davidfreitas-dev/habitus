import { describe, expect, it } from 'vitest';
import {
  buildCurrentWeekRhythm,
  computeStreakState,
  extractCompletedDates,
  reconcileAutoFreezes,
} from '@/services/streakService';

describe('streakService', () => {
  it('computes current and best streak and earns freezes every 7 completed days (capped at 2)', () => {
    const completedDates = [
      '2026-11-01',
      '2026-11-02',
      '2026-11-03',
      '2026-11-04',
      '2026-11-05',
      '2026-11-06',
      '2026-11-07',
      '2026-11-08',
      '2026-11-09',
      '2026-11-10',
      '2026-11-11',
      '2026-11-12',
      '2026-11-13',
      '2026-11-14',
    ];

    const state = computeStreakState({
      completedDates,
      todayIso: '2026-11-14',
    });

    expect(state.currentStreak).toBe(14);
    expect(state.bestStreak).toBe(14);
    expect(state.availableFreezes).toBe(2);
    expect(state.daysTowardNextFreeze).toBe(7);
    expect(state.isActiveToday).toBe(true);
  });

  it('auto-freezes a missed day when available freezes cover the gap', () => {
    const result = reconcileAutoFreezes({
      completedDates: ['2026-11-10', '2026-11-11'],
      frozenDates: [],
      todayIso: '2026-11-13',
    });

    expect(result.newlyFrozenDates).toEqual(['2026-11-12']);
    expect(result.frozenDates).toEqual(['2026-11-12']);
    expect(result.state.currentStreak).toBe(2);
    expect(result.state.availableFreezes).toBe(0);
    expect(result.state.wasProtectedRecently).toBe(true);
  });

  it('does not waste freezes when the gap exceeds available freezes', () => {
    const result = reconcileAutoFreezes({
      completedDates: ['2026-11-01', '2026-11-02'],
      frozenDates: [],
      todayIso: '2026-11-10',
    });

    expect(result.newlyFrozenDates).toEqual([]);
    expect(result.frozenDates).toEqual([]);
    expect(result.state.currentStreak).toBe(0);
    expect(result.state.availableFreezes).toBe(1);
  });

  it('builds Monday-to-Sunday week rhythm with completed, partial, frozen, today, missed and future', () => {
    const summary = [
      { date: '2026-11-16', completed: 3, total: 3 }, // Seg: completed
      { date: '2026-11-17', completed: 1, total: 3 }, // Ter: partial
      // Qua 2026-11-18: frozen
      // Qui 2026-11-19: missed
      // Sex 2026-11-20: today
    ];

    const rhythm = buildCurrentWeekRhythm({
      summary,
      frozenDates: ['2026-11-18'],
      todayIso: '2026-11-20',
    });

    expect(rhythm).toHaveLength(7);
    expect(rhythm.map((d) => d.status)).toEqual([
      'completed',
      'partial',
      'frozen',
      'missed',
      'today',
      'future',
      'future',
    ]);
  });

  it('extracts only days where all scheduled habits were completed', () => {
    const dates = extractCompletedDates([
      { date: '2026-11-01T00:00:00Z', completed: 2, total: 2 },
      { date: '2026-11-02', completed: 1, total: 2 },
      { date: '2026-11-03', completed: 0, total: 0 },
    ]);

    expect(dates).toEqual(['2026-11-01']);
  });
});
