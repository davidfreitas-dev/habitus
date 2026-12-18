import dayjs from '@/lib/dayjs';
import type { SummaryDay } from '@/types';

export const INITIAL_STREAK_FREEZES = 1;
export const MAX_STREAK_FREEZES = 2;
export const DAYS_PER_EARNED_FREEZE = 7;

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

export interface StreakState {
  currentStreak: number;
  bestStreak: number;
  availableFreezes: number;
  daysTowardNextFreeze: number;
  frozenDates: string[];
  isActiveToday: boolean;
  wasProtectedRecently: boolean;
}

export interface ComputeStreakInput {
  completedDates: Iterable<string>;
  frozenDates?: Iterable<string>;
  todayIso?: string;
}

export interface ReconcileFreezesResult {
  frozenDates: string[];
  newlyFrozenDates: string[];
  state: StreakState;
}

export function isValidIsoDate(value: unknown): value is string {
  return typeof value === 'string' && ISO_DATE_PATTERN.test(value);
}

export function addDaysToIsoDate(isoDate: string, deltaDays: number): string {
  const baseMs = Date.parse(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(baseMs)) {
    return isoDate;
  }
  return new Date(baseMs + deltaDays * DAY_MS).toISOString().slice(0, 10);
}

export function extractCompletedDates(summary: Iterable<SummaryDay>): string[] {
  const unique = new Set<string>();
  for (const day of summary) {
    const isoDate = day.date.slice(0, 10);
    if (isValidIsoDate(isoDate) && day.total > 0 && day.completed >= day.total) {
      unique.add(isoDate);
    }
  }
  return Array.from(unique).sort();
}

export function extractActiveDates(summary: Iterable<SummaryDay>): string[] {
  const unique = new Set<string>();
  for (const day of summary) {
    const isoDate = day.date.slice(0, 10);
    if (isValidIsoDate(isoDate) && day.completed > 0) {
      unique.add(isoDate);
    }
  }
  return Array.from(unique).sort();
}

function normalizeFrozenDates(
  frozenDates: Iterable<string> | undefined,
  completedSet: ReadonlySet<string>,
): string[] {
  if (!frozenDates) {
    return [];
  }
  const unique = new Set<string>();
  for (const date of frozenDates) {
    if (isValidIsoDate(date) && !completedSet.has(date)) {
      unique.add(date);
    }
  }
  return Array.from(unique).sort();
}

export function computeStreakState(input: ComputeStreakInput): StreakState {
  const todayIso = input.todayIso ?? dayjs().format('YYYY-MM-DD');
  const completedSet = new Set<string>();
  for (const date of input.completedDates) {
    if (isValidIsoDate(date) && date <= todayIso) {
      completedSet.add(date);
    }
  }

  const sortedFrozen = normalizeFrozenDates(input.frozenDates, completedSet)
    .filter((date) => date <= todayIso);
  const frozenSet = new Set<string>(sortedFrozen);

  if (completedSet.size === 0) {
    return {
      currentStreak: 0,
      bestStreak: 0,
      availableFreezes: INITIAL_STREAK_FREEZES,
      daysTowardNextFreeze: 0,
      frozenDates: sortedFrozen,
      isActiveToday: false,
      wasProtectedRecently: false,
    };
  }

  const allDates = Array.from(new Set([...completedSet, ...frozenSet])).sort();
  const firstDate = allDates[0];
  const lastDate = allDates[allDates.length - 1];

  let bestStreak = 0;
  let runningStreak = 0;
  let availableFreezes = INITIAL_STREAK_FREEZES;
  let earnedMilestone = 0;

  for (let cursor = firstDate; cursor <= lastDate; cursor = addDaysToIsoDate(cursor, 1)) {
    if (completedSet.has(cursor)) {
      runningStreak += 1;
      if (runningStreak > bestStreak) {
        bestStreak = runningStreak;
      }
      const nextMilestone = Math.floor(runningStreak / DAYS_PER_EARNED_FREEZE);
      if (nextMilestone > earnedMilestone) {
        availableFreezes = Math.min(MAX_STREAK_FREEZES, availableFreezes + (nextMilestone - earnedMilestone));
        earnedMilestone = nextMilestone;
      }
    } else if (frozenSet.has(cursor) && runningStreak > 0) {
      availableFreezes = Math.max(0, availableFreezes - 1);
    } else {
      runningStreak = 0;
      earnedMilestone = 0;
    }
  }

  const yesterdayIso = addDaysToIsoDate(todayIso, -1);
  const anchor = completedSet.has(todayIso) || frozenSet.has(todayIso) ? todayIso : yesterdayIso;

  let currentStreak = 0;
  let hasCompletedInCurrentChain = false;

  if (completedSet.has(anchor) || frozenSet.has(anchor)) {
    for (let cursor = anchor; cursor >= firstDate; cursor = addDaysToIsoDate(cursor, -1)) {
      if (completedSet.has(cursor)) {
        currentStreak += 1;
        hasCompletedInCurrentChain = true;
      } else if (frozenSet.has(cursor)) {
        // Freeze preserva a sequência sem somar ao total de dias concluídos
        continue;
      } else {
        break;
      }
    }
  }

  if (!hasCompletedInCurrentChain) {
    currentStreak = 0;
  }

  const daysTowardNextFreeze =
    availableFreezes >= MAX_STREAK_FREEZES
      ? DAYS_PER_EARNED_FREEZE
      : currentStreak % DAYS_PER_EARNED_FREEZE;

  return {
    currentStreak,
    bestStreak,
    availableFreezes,
    daysTowardNextFreeze,
    frozenDates: sortedFrozen,
    isActiveToday: completedSet.has(todayIso),
    wasProtectedRecently: currentStreak > 0 && (frozenSet.has(yesterdayIso) || frozenSet.has(todayIso)),
  };
}

/**
 * Aplica proteções automáticas apenas quando o saldo disponível cobre toda a lacuna até ontem,
 * evitando desperdiçar freezes em uma sequência já quebrada.
 */
export function reconcileAutoFreezes(input: ComputeStreakInput): ReconcileFreezesResult {
  const todayIso = input.todayIso ?? dayjs().format('YYYY-MM-DD');
  const baseState = computeStreakState({
    completedDates: input.completedDates,
    frozenDates: input.frozenDates,
    todayIso,
  });

  const sortedCompleted = Array.from(
    new Set(Array.from(input.completedDates).filter((date) => isValidIsoDate(date) && date <= todayIso)),
  ).sort();

  if (sortedCompleted.length === 0) {
    return {
      frozenDates: baseState.frozenDates,
      newlyFrozenDates: [],
      state: baseState,
    };
  }

  const lastCompletedDate = sortedCompleted[sortedCompleted.length - 1];
  const yesterdayIso = addDaysToIsoDate(todayIso, -1);

  if (lastCompletedDate >= yesterdayIso) {
    return {
      frozenDates: baseState.frozenDates,
      newlyFrozenDates: [],
      state: baseState,
    };
  }

  const existingFrozenSet = new Set(baseState.frozenDates);
  const missingDates: string[] = [];

  for (
    let cursor = addDaysToIsoDate(lastCompletedDate, 1);
    cursor <= yesterdayIso;
    cursor = addDaysToIsoDate(cursor, 1)
  ) {
    if (!existingFrozenSet.has(cursor)) {
      missingDates.push(cursor);
    }
  }

  if (missingDates.length === 0 || missingDates.length > baseState.availableFreezes) {
    return {
      frozenDates: baseState.frozenDates,
      newlyFrozenDates: [],
      state: baseState,
    };
  }

  const nextFrozenDates = Array.from(new Set([...baseState.frozenDates, ...missingDates])).sort();
  const nextState = computeStreakState({
    completedDates: sortedCompleted,
    frozenDates: nextFrozenDates,
    todayIso,
  });

  return {
    frozenDates: nextState.frozenDates,
    newlyFrozenDates: missingDates,
    state: nextState,
  };
}

export type WeekRhythmDayStatus = 'completed' | 'partial' | 'frozen' | 'today' | 'missed' | 'future';

export interface WeekRhythmDay {
  isoDate: string;
  dayNumber: number;
  weekdayShort: string;
  weekdayAbbr: string;
  weekdayFull: string;
  status: WeekRhythmDayStatus;
}

const WEEKDAY_SHORT_LABELS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'] as const;
const WEEKDAY_ABBR_LABELS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const;
const WEEKDAY_FULL_LABELS = [
  'Domingo',
  'Segunda',
  'Terça',
  'Quarta',
  'Quinta',
  'Sexta',
  'Sábado',
] as const;

export function buildCurrentWeekRhythm(input: {
  summary: Iterable<SummaryDay>;
  frozenDates?: Iterable<string>;
  todayIso?: string;
}): WeekRhythmDay[] {
  const todayIso = input.todayIso ?? dayjs().format('YYYY-MM-DD');
  const baseMs = Date.parse(`${todayIso}T00:00:00Z`);
  if (Number.isNaN(baseMs)) {
    return [];
  }

  const completedSet = new Set(extractCompletedDates(input.summary).filter((d) => d <= todayIso));
  const partialSet = new Set(
    extractActiveDates(input.summary).filter((d) => d <= todayIso && !completedSet.has(d)),
  );
  const frozenSet = new Set(
    normalizeFrozenDates(input.frozenDates, completedSet).filter((d) => d <= todayIso),
  );

  const dayOfWeek = new Date(baseMs).getUTCDay();
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const mondayIso = addDaysToIsoDate(todayIso, mondayOffset);

  const days: WeekRhythmDay[] = [];
  for (let offset = 0; offset < 7; offset += 1) {
    const isoDate = addDaysToIsoDate(mondayIso, offset);
    const utcDate = new Date(`${isoDate}T00:00:00Z`);
    const weekdayIdx = utcDate.getUTCDay();
    const dayNumber = utcDate.getUTCDate();

    let status: WeekRhythmDayStatus;
    if (completedSet.has(isoDate)) {
      status = 'completed';
    } else if (partialSet.has(isoDate)) {
      status = 'partial';
    } else if (frozenSet.has(isoDate)) {
      status = 'frozen';
    } else if (isoDate === todayIso) {
      status = 'today';
    } else if (isoDate > todayIso) {
      status = 'future';
    } else {
      status = 'missed';
    }

    days.push({
      isoDate,
      dayNumber,
      weekdayShort: WEEKDAY_SHORT_LABELS[weekdayIdx],
      weekdayAbbr: WEEKDAY_ABBR_LABELS[weekdayIdx],
      weekdayFull: WEEKDAY_FULL_LABELS[weekdayIdx],
      status,
    });
  }

  return days;
}
