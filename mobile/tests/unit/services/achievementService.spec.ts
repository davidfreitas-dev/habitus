import { describe, expect, it } from 'vitest';
import { computeAchievements } from '@/services/achievementService';

describe('achievementService', () => {
  it('returns 9 locked achievements when summary is empty', () => {
    const result = computeAchievements({ summary: [] });

    expect(result.totalCount).toBe(9);
    expect(result.unlockedCount).toBe(0);
    expect(result.items.every((item) => !item.unlocked)).toBe(true);
    expect(result.nextAchievement?.id).toBe('first-step');
    expect(result.nextAchievement?.progressLabel).toBe('0 de 1 hábito concluído');
  });

  it('unlocks first-step, perfect-day, seven-day-streak, perfect-week and back-on-track', () => {
    const summary = [
      { date: '2026-11-01', completed: 2, total: 2 },
      // Pausa de 3 dias (02, 03, 04) -> retorno no dia 05 desbloqueia back-on-track
      { date: '2026-11-05', completed: 2, total: 2 },
      { date: '2026-11-06', completed: 2, total: 2 },
      { date: '2026-11-07', completed: 2, total: 2 },
      { date: '2026-11-08', completed: 2, total: 2 },
      { date: '2026-11-09', completed: 2, total: 2 },
      { date: '2026-11-10', completed: 2, total: 2 },
      { date: '2026-11-11', completed: 2, total: 2 },
    ];

    const result = computeAchievements({ summary });
    const unlockedIds = result.items.filter((i) => i.unlocked).map((i) => i.id);

    expect(unlockedIds).toEqual([
      'first-step',
      'perfect-day',
      'seven-day-streak',
      'back-on-track',
      'perfect-week',
    ]);
    expect(result.items.find((i) => i.id === 'back-on-track')?.unlockedDate).toBe('2026-11-05');
  });

  it('bridges seven-day-streak with frozen dates while keeping perfect-week strict', () => {
    const summary = [
      { date: '2026-11-01', completed: 1, total: 1 },
      { date: '2026-11-02', completed: 1, total: 1 },
      { date: '2026-11-03', completed: 1, total: 1 },
      // 2026-11-04 protegido por freeze
      { date: '2026-11-05', completed: 1, total: 1 },
      { date: '2026-11-06', completed: 1, total: 1 },
      { date: '2026-11-07', completed: 1, total: 1 },
      { date: '2026-11-08', completed: 1, total: 1 },
    ];

    const result = computeAchievements({
      summary,
      frozenDates: ['2026-11-04'],
    });

    expect(result.items.find((i) => i.id === 'seven-day-streak')?.unlocked).toBe(true);
    expect(result.items.find((i) => i.id === 'perfect-week')?.unlocked).toBe(false);
  });
});
