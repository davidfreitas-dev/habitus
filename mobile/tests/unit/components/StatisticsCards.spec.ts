import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import StreakHeroCard from '@/components/features/habits/StreakHeroCard.vue';
import StreakProtectionCard from '@/components/features/habits/StreakProtectionCard.vue';
import type { WeekRhythmDay } from '@/services/streakService';

const sampleWeek: WeekRhythmDay[] = [
  { isoDate: '2026-12-14', dayNumber: 14, weekdayShort: 'S', weekdayAbbr: 'Seg', weekdayFull: 'Segunda', status: 'missed' },
  { isoDate: '2026-12-15', dayNumber: 15, weekdayShort: 'T', weekdayAbbr: 'Ter', weekdayFull: 'Terça', status: 'missed' },
  { isoDate: '2026-12-16', dayNumber: 16, weekdayShort: 'Q', weekdayAbbr: 'Qua', weekdayFull: 'Quarta', status: 'missed' },
  { isoDate: '2026-12-17', dayNumber: 17, weekdayShort: 'Q', weekdayAbbr: 'Qui', weekdayFull: 'Quinta', status: 'missed' },
  { isoDate: '2026-12-18', dayNumber: 18, weekdayShort: 'S', weekdayAbbr: 'Sex', weekdayFull: 'Sexta', status: 'today' },
  { isoDate: '2026-12-19', dayNumber: 19, weekdayShort: 'S', weekdayAbbr: 'Sáb', weekdayFull: 'Sábado', status: 'future' },
  { isoDate: '2026-12-20', dayNumber: 20, weekdayShort: 'D', weekdayAbbr: 'Dom', weekdayFull: 'Domingo', status: 'future' },
];

describe('StreakHeroCard.vue', () => {
  it('renders streak metrics, marks Hoje, shows CTA when inactive today and emits open-today', async () => {
    const wrapper = mount(StreakHeroCard, {
      props: {
        currentStreak: 0,
        longestStreak: 0,
        availableFreezes: 1,
        weekRhythm: sampleWeek,
        isActiveToday: false,
        todayIso: '2026-12-18',
      },
    });

    expect(wrapper.text()).toContain('Sequência atual');
    expect(wrapper.text()).toContain('Hoje');
    expect(wrapper.text()).toContain('Recorde:');
    expect(wrapper.text()).toContain('1 de 2');
    expect(wrapper.find('.hero-cta').exists()).toBe(true);

    await wrapper.find('.hero-cta').trigger('click');
    expect(wrapper.emitted('open-today')).toHaveLength(1);
  });

  it('hides CTA when today is already completed', () => {
    const wrapper = mount(StreakHeroCard, {
      props: {
        currentStreak: 4,
        longestStreak: 10,
        availableFreezes: 2,
        weekRhythm: sampleWeek,
        isActiveToday: true,
        todayIso: '2026-12-18',
      },
    });

    expect(wrapper.find('.hero-cta').exists()).toBe(false);
    expect(wrapper.text()).toContain('Ótimo ritmo');
  });
});

describe('StreakProtectionCard.vue', () => {
  it('renders progress toward next freeze when below max', () => {
    const wrapper = mount(StreakProtectionCard, {
      props: {
        availableFreezes: 1,
        daysTowardNextFreeze: 3,
      },
    });

    expect(wrapper.text()).toContain('Proteções de sequência');
    expect(wrapper.text()).toContain('3 de 7 dias para a próxima proteção');
    expect(wrapper.findAll('.protection-slot--active')).toHaveLength(1);
  });

  it('renders max reached message when user has 2 freezes', () => {
    const wrapper = mount(StreakProtectionCard, {
      props: {
        availableFreezes: 2,
        daysTowardNextFreeze: 7,
      },
    });

    expect(wrapper.text()).toContain('limite máximo de 2 proteções');
    expect(wrapper.findAll('.protection-slot--active')).toHaveLength(2);
  });
});
