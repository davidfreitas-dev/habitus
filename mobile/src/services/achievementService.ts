import dayjs from '@/lib/dayjs';
import {
  addDaysToIsoDate,
  computeStreakState,
  extractActiveDates,
  extractCompletedDates,
  isValidIsoDate,
} from '@/services/streakService';
import type { SummaryDay } from '@/types';

export type AchievementId =
  | 'first-step'
  | 'perfect-day'
  | 'seven-day-streak'
  | 'back-on-track'
  | 'perfect-week'
  | 'thirty-active-days'
  | 'thirty-day-streak'
  | 'hundred-checkins'
  | 'hundred-active-days';

export type AchievementIconKey =
  | 'sprout'
  | 'sparkle'
  | 'flame'
  | 'compass'
  | 'medal'
  | 'calendar'
  | 'chevrons'
  | 'check-circle'
  | 'trophy';

export interface AchievementItem {
  id: AchievementId;
  gridTitle: string;
  title: string;
  description: string;
  emoji: string;
  iconKey: AchievementIconKey;
  unlocked: boolean;
  unlockedDate: string | null;
  statusLabel: string;
  progressCurrent: number;
  progressTarget: number;
  progressLabel: string;
}

export interface AchievementsSummary {
  items: AchievementItem[];
  unlockedCount: number;
  totalCount: number;
  nextAchievement: AchievementItem | null;
}

const DAY_MS = 86_400_000;
const LOCKED_STATUS_LABEL = 'Ainda não alcançada';

function formatDayMonthPtBr(isoDate: string): string {
  const parsed = dayjs(isoDate);
  return parsed.isValid() ? parsed.format('DD/MM') : isoDate;
}

function findStreakMilestoneDate(
  uniqueSortedDates: readonly string[],
  frozenSet: ReadonlySet<string>,
  targetDays: number,
): string | null {
  if (uniqueSortedDates.length === 0) {
    return null;
  }

  const completedSet = new Set(uniqueSortedDates);
  const firstDate = uniqueSortedDates[0];
  const lastDate = uniqueSortedDates[uniqueSortedDates.length - 1];

  let runningStreak = 0;
  for (let cursor = firstDate; cursor <= lastDate; cursor = addDaysToIsoDate(cursor, 1)) {
    if (completedSet.has(cursor)) {
      runningStreak += 1;
      if (runningStreak >= targetDays) {
        return cursor;
      }
    } else if (frozenSet.has(cursor) && runningStreak > 0) {
      continue;
    } else {
      runningStreak = 0;
    }
  }

  return null;
}

function findReturnAfterPauseDate(uniqueSortedActiveDates: readonly string[]): string | null {
  for (let i = 1; i < uniqueSortedActiveDates.length; i += 1) {
    const prevMs = Date.parse(`${uniqueSortedActiveDates[i - 1]}T00:00:00Z`);
    const currMs = Date.parse(`${uniqueSortedActiveDates[i]}T00:00:00Z`);
    if (!Number.isNaN(prevMs) && !Number.isNaN(currMs)) {
      const diffDays = Math.round((currMs - prevMs) / DAY_MS);
      if (diffDays >= 3) {
        return uniqueSortedActiveDates[i];
      }
    }
  }
  return null;
}

function buildStatusLabel(unlocked: boolean, unlockedDate: string | null): string {
  if (!unlocked) {
    return LOCKED_STATUS_LABEL;
  }
  if (unlockedDate) {
    return `Alcançada em ${formatDayMonthPtBr(unlockedDate)}`;
  }
  return 'Alcançada';
}

function buildAchievement(
  meta: Omit<
    AchievementItem,
    'unlocked' | 'unlockedDate' | 'statusLabel' | 'progressCurrent' | 'progressTarget' | 'progressLabel'
  >,
  unlocked: boolean,
  unlockedDate: string | null,
  progress: { current: number; target: number; label: string },
): AchievementItem {
  const clampedCurrent = unlocked
    ? progress.target
    : Math.max(0, Math.min(progress.current, progress.target));

  return {
    ...meta,
    unlocked,
    unlockedDate: unlocked ? unlockedDate : null,
    statusLabel: buildStatusLabel(unlocked, unlockedDate),
    progressCurrent: clampedCurrent,
    progressTarget: progress.target,
    progressLabel: progress.label,
  };
}

export function computeAchievements(input: {
  summary: Iterable<SummaryDay>;
  frozenDates?: Iterable<string>;
}): AchievementsSummary {
  const summaryList = Array.from(input.summary);
  const activeDates = extractActiveDates(summaryList);
  const completedDates = extractCompletedDates(summaryList);

  const completedSet = new Set(completedDates);
  const frozenSet = new Set<string>();
  if (input.frozenDates) {
    for (const date of input.frozenDates) {
      if (isValidIsoDate(date) && !completedSet.has(date)) {
        frozenSet.add(date);
      }
    }
  }

  let totalCheckins = 0;
  let hundredCheckinsDate: string | null = null;
  const sortedSummary = [...summaryList]
    .filter((item) => isValidIsoDate(item.date.slice(0, 10)) && item.completed > 0)
    .sort((a, b) => a.date.localeCompare(b.date));

  for (const day of sortedSummary) {
    totalCheckins += day.completed;
    if (hundredCheckinsDate === null && totalCheckins >= 100) {
      hundredCheckinsDate = day.date.slice(0, 10);
    }
  }

  const streakWithFreezes = computeStreakState({
    completedDates,
    frozenDates: frozenSet,
  });
  const streakStrict = computeStreakState({
    completedDates,
    frozenDates: [],
  });

  const sevenDayStreakDate = findStreakMilestoneDate(completedDates, frozenSet, 7);
  const thirtyDayStreakDate = findStreakMilestoneDate(completedDates, frozenSet, 30);
  const perfectWeekDate = findStreakMilestoneDate(completedDates, new Set(), 7);
  const backOnTrackDate = findReturnAfterPauseDate(activeDates);

  const items: AchievementItem[] = [
    buildAchievement(
      {
        id: 'first-step',
        gridTitle: '1º passo',
        title: 'Primeiro passo',
        description: 'Conclua pelo menos um hábito no dia pela primeira vez.',
        emoji: '🌱',
        iconKey: 'sprout',
      },
      activeDates.length >= 1,
      activeDates[0] ?? null,
      {
        current: Math.min(totalCheckins, 1),
        target: 1,
        label: `${Math.min(totalCheckins, 1)} de 1 hábito concluído`,
      },
    ),
    buildAchievement(
      {
        id: 'perfect-day',
        gridTitle: 'Dia 100%',
        title: 'Dia perfeito',
        description: 'Complete todos os hábitos planejados para um dia.',
        emoji: '✨',
        iconKey: 'sparkle',
      },
      completedDates.length >= 1,
      completedDates[0] ?? null,
      {
        current: Math.min(completedDates.length, 1),
        target: 1,
        label: `${Math.min(completedDates.length, 1)} de 1 dia completo`,
      },
    ),
    buildAchievement(
      {
        id: 'seven-day-streak',
        gridTitle: '7 dias',
        title: 'Uma semana firme',
        description: 'Mantenha sua sequência ativa por 7 dias (com apoio de proteções se precisar).',
        emoji: '🔥',
        iconKey: 'flame',
      },
      sevenDayStreakDate !== null,
      sevenDayStreakDate,
      {
        current: Math.min(streakWithFreezes.bestStreak, 7),
        target: 7,
        label: `${Math.min(streakWithFreezes.bestStreak, 7)} de 7 dias seguidos`,
      },
    ),
    buildAchievement(
      {
        id: 'back-on-track',
        gridTitle: 'Retorno',
        title: 'Volta ao ritmo',
        description: 'Retome seus hábitos após uma pausa de 2 ou mais dias. Recomeçar faz parte.',
        emoji: '🧭',
        iconKey: 'compass',
      },
      backOnTrackDate !== null,
      backOnTrackDate,
      {
        current: backOnTrackDate !== null ? 1 : 0,
        target: 1,
        label: backOnTrackDate !== null ? '1 de 1 retorno registrado' : 'Retome após uma pausa de 2+ dias',
      },
    ),
    buildAchievement(
      {
        id: 'perfect-week',
        gridTitle: 'Semana 100%',
        title: 'Semana perfeita',
        description: 'Complete 100% dos hábitos por 7 dias seguidos sem usar proteções.',
        emoji: '🏅',
        iconKey: 'medal',
      },
      perfectWeekDate !== null,
      perfectWeekDate,
      {
        current: Math.min(streakStrict.bestStreak, 7),
        target: 7,
        label: `${Math.min(streakStrict.bestStreak, 7)} de 7 dias perfeitos seguidos`,
      },
    ),
    buildAchievement(
      {
        id: 'thirty-active-days',
        gridTitle: '30 dias',
        title: 'Mês presente',
        description: 'Registre atividade em 30 dias diferentes no seu calendário.',
        emoji: '📅',
        iconKey: 'calendar',
      },
      activeDates.length >= 30,
      activeDates[29] ?? null,
      {
        current: Math.min(activeDates.length, 30),
        target: 30,
        label: `${Math.min(activeDates.length, 30)} de 30 dias ativos`,
      },
    ),
    buildAchievement(
      {
        id: 'thirty-day-streak',
        gridTitle: '30 seguidos',
        title: 'Sequência de 30 dias',
        description: 'Sustente sua sequência de hábitos completos por 30 dias.',
        emoji: '🚀',
        iconKey: 'chevrons',
      },
      thirtyDayStreakDate !== null,
      thirtyDayStreakDate,
      {
        current: Math.min(streakWithFreezes.bestStreak, 30),
        target: 30,
        label: `${Math.min(streakWithFreezes.bestStreak, 30)} de 30 dias seguidos`,
      },
    ),
    buildAchievement(
      {
        id: 'hundred-checkins',
        gridTitle: '100 checks',
        title: 'Centenário',
        description: 'Alcance a marca de 100 hábitos concluídos no total.',
        emoji: '💎',
        iconKey: 'check-circle',
      },
      totalCheckins >= 100,
      hundredCheckinsDate,
      {
        current: Math.min(totalCheckins, 100),
        target: 100,
        label: `${Math.min(totalCheckins, 100)} de 100 hábitos concluídos`,
      },
    ),
    buildAchievement(
      {
        id: 'hundred-active-days',
        gridTitle: '100 dias',
        title: 'Hábito consolidado',
        description: 'Mantenha presença ativa em 100 dias ao longo da sua jornada.',
        emoji: '🏆',
        iconKey: 'trophy',
      },
      activeDates.length >= 100,
      activeDates[99] ?? null,
      {
        current: Math.min(activeDates.length, 100),
        target: 100,
        label: `${Math.min(activeDates.length, 100)} de 100 dias ativos`,
      },
    ),
  ];

  const nextAchievement = items.find((item) => !item.unlocked) ?? null;

  return {
    items,
    unlockedCount: items.filter((item) => item.unlocked).length,
    totalCount: items.length,
    nextAchievement,
  };
}
