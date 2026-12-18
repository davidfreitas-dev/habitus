import dayjs from '@/lib/dayjs';
import {
  addDaysToIsoDate,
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
  | 'thirty-active-days'
  | 'thirty-day-streak'
  | 'perfect-week'
  | 'hundred-checkins'
  | 'hundred-active-days';

export interface AchievementItem {
  id: AchievementId;
  gridTitle: string;
  title: string;
  description: string;
  emoji: string;
  unlocked: boolean;
  unlockedDate: string | null;
  statusLabel: string;
}

export interface AchievementsSummary {
  items: AchievementItem[];
  unlockedCount: number;
  totalCount: number;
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
  meta: Omit<AchievementItem, 'unlocked' | 'unlockedDate' | 'statusLabel'>,
  unlocked: boolean,
  unlockedDate: string | null,
): AchievementItem {
  return {
    ...meta,
    unlocked,
    unlockedDate: unlocked ? unlockedDate : null,
    statusLabel: buildStatusLabel(unlocked, unlockedDate),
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
      },
      activeDates.length >= 1,
      activeDates[0] ?? null,
    ),
    buildAchievement(
      {
        id: 'perfect-day',
        gridTitle: 'Dia 100%',
        title: 'Dia perfeito',
        description: 'Complete todos os hábitos planejados para um dia.',
        emoji: '✨',
      },
      completedDates.length >= 1,
      completedDates[0] ?? null,
    ),
    buildAchievement(
      {
        id: 'seven-day-streak',
        gridTitle: '7 dias',
        title: 'Uma semana firme',
        description: 'Mantenha sua sequência ativa por 7 dias (com apoio de proteções se precisar).',
        emoji: '🔥',
      },
      sevenDayStreakDate !== null,
      sevenDayStreakDate,
    ),
    buildAchievement(
      {
        id: 'back-on-track',
        gridTitle: 'Retorno',
        title: 'Volta ao ritmo',
        description: 'Retome seus hábitos após uma pausa de 2 ou mais dias. Recomeçar faz parte.',
        emoji: '🧭',
      },
      backOnTrackDate !== null,
      backOnTrackDate,
    ),
    buildAchievement(
      {
        id: 'perfect-week',
        gridTitle: 'Sem. 100%',
        title: 'Semana perfeita',
        description: 'Complete 100% dos hábitos por 7 dias seguidos sem usar proteções.',
        emoji: '🏅',
      },
      perfectWeekDate !== null,
      perfectWeekDate,
    ),
    buildAchievement(
      {
        id: 'thirty-active-days',
        gridTitle: '30 dias',
        title: 'Mês presente',
        description: 'Registre atividade em 30 dias diferentes no seu calendário.',
        emoji: '📅',
      },
      activeDates.length >= 30,
      activeDates[29] ?? null,
    ),
    buildAchievement(
      {
        id: 'thirty-day-streak',
        gridTitle: '30 seguidos',
        title: 'Sequência de 30 dias',
        description: 'Sustente sua sequência de hábitos completos por 30 dias.',
        emoji: '🚀',
      },
      thirtyDayStreakDate !== null,
      thirtyDayStreakDate,
    ),
    buildAchievement(
      {
        id: 'hundred-checkins',
        gridTitle: '100 checks',
        title: 'Centenário',
        description: 'Alcance a marca de 100 hábitos concluídos no total.',
        emoji: '💎',
      },
      totalCheckins >= 100,
      hundredCheckinsDate,
    ),
    buildAchievement(
      {
        id: 'hundred-active-days',
        gridTitle: '100 dias',
        title: 'Hábito consolidado',
        description: 'Mantenha presença ativa em 100 dias ao longo da sua jornada.',
        emoji: '🏆',
      },
      activeDates.length >= 100,
      activeDates[99] ?? null,
    ),
  ];

  return {
    items,
    unlockedCount: items.filter((item) => item.unlocked).length,
    totalCount: items.length,
  };
}
