<template>
  <section
    class="streak-hero-card"
    aria-label="Sequência atual e ritmo semanal"
  >
    <div class="hero-top">
      <div>
        <span class="hero-eyebrow">Sequência atual</span>
        <div class="hero-metric">
          <span class="hero-value hb-tabular-nums">{{ currentStreak }}</span>
          <span class="hero-unit">{{ currentStreak === 1 ? 'dia' : 'dias' }}</span>
        </div>
      </div>

      <div
        class="hero-flame"
        aria-hidden="true"
      >
        <svg
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M12 2c.5 3.2-1.5 5.2-3 7.2C7.4 11.2 6.5 12.8 6.5 15a5.5 5.5 0 0 0 11 0c0-3.2-2.2-5.6-3.2-7-.5 1.2-1.4 2-2.3 2.4.8-2.4.7-5.3 0-8.4Z" />
        </svg>
      </div>
    </div>

    <div
      class="rhythm-days"
      role="list"
    >
      <div
        v-for="day in weekRhythm"
        :key="day.isoDate"
        class="rhythm-day"
        role="listitem"
        :aria-label="getDayAriaLabel(day)"
      >
        <span :class="['rhythm-weekday', { 'rhythm-weekday--today': isToday(day) }]">
          {{ isToday(day) ? 'Hoje' : day.weekdayAbbr }}
        </span>
        <div :class="['rhythm-circle', `rhythm-circle--${day.status}`, { 'rhythm-circle--today-ring': isToday(day) }]">
          <span
            v-if="day.status === 'frozen'"
            aria-hidden="true"
            class="rhythm-freeze-mark"
          >✳</span>
          <span
            v-else
            class="hb-tabular-nums"
          >{{ day.dayNumber }}</span>
        </div>
      </div>
    </div>

    <p class="hero-message">
      {{ motivationalMessage }}
    </p>

    <button
      v-if="!isActiveToday"
      type="button"
      class="hero-cta"
      @click="emit('open-today')"
    >
      Ver hábitos de hoje
    </button>

    <div class="hero-footer">
      <span class="hero-footer-item">
        Recorde:
        <strong class="hero-footer-strong hb-tabular-nums">
          {{ longestStreak }} {{ longestStreak === 1 ? 'dia' : 'dias' }}
        </strong>
      </span>

      <span class="hero-footer-item hero-footer-item--freeze">
        <svg
          class="freeze-icon"
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="currentColor"
          fill-opacity="0.16"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M12 3l7 3v5c0 4.8-3 8.8-7 10-4-1.2-7-5.2-7-10V6l7-3Z" />
        </svg>
        <strong class="hero-footer-strong hb-tabular-nums">
          {{ availableFreezes }} de {{ maxFreezes }}
        </strong>
        proteções
      </span>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import dayjs from '@/lib/dayjs';
import { MAX_STREAK_FREEZES, type WeekRhythmDay } from '@/services/streakService';

const props = withDefaults(
  defineProps<{
    currentStreak: number;
    longestStreak: number;
    availableFreezes: number;
    weekRhythm: WeekRhythmDay[];
    isActiveToday?: boolean;
    wasProtectedRecently?: boolean;
    todayIso?: string;
  }>(),
  {
    isActiveToday: false,
    wasProtectedRecently: false,
    todayIso: undefined,
  }
);

const emit = defineEmits<{
  (e: 'open-today'): void;
}>();

const maxFreezes = MAX_STREAK_FREEZES;
const resolvedTodayIso = computed(() => props.todayIso ?? dayjs().format('YYYY-MM-DD'));

function isToday(day: WeekRhythmDay): boolean {
  return day.isoDate === resolvedTodayIso.value;
}

const motivationalMessage = computed(() => {
  if (props.isActiveToday) {
    return 'Ótimo ritmo! Você já garantiu sua sequência de hoje.';
  }
  if (props.wasProtectedRecently) {
    return 'Sua sequência foi protegida automaticamente. Conclua seus hábitos hoje para continuar firme.';
  }
  if (props.currentStreak > 0) {
    return `Conclua seus hábitos hoje para manter sua sequência de ${props.currentStreak} ${props.currentStreak === 1 ? 'dia' : 'dias'}.`;
  }
  return 'Conclua um hábito hoje para começar sua sequência.';
});

const STATUS_LABELS: Record<WeekRhythmDay['status'], string> = {
  completed: 'todos os hábitos concluídos',
  partial: 'concluído parcialmente',
  frozen: 'dia protegido automaticamente',
  today: 'hoje',
  missed: 'sem registros',
  future: 'dia futuro',
};

function getDayAriaLabel(day: WeekRhythmDay): string {
  return `${day.weekdayFull}, dia ${day.dayNumber}: ${STATUS_LABELS[day.status]}`;
}
</script>

<style scoped>
.streak-hero-card {
  background: var(--color-background-secondary);
  border-radius: var(--radius-2xl);
  border: 1px solid var(--color-border-default);
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.hero-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.hero-eyebrow {
  display: block;
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--color-text-secondary);
  margin-bottom: 4px;
}

.hero-metric {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.hero-value {
  font-size: 3rem;
  font-weight: 800;
  line-height: 1;
  color: var(--color-text-primary);
}

.hero-unit {
  font-size: 1rem;
  font-weight: 600;
  color: var(--color-text-secondary);
}

.hero-flame {
  color: var(--color-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  padding-top: 2px;
}

.rhythm-days {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 6px;
}

.rhythm-day {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.rhythm-weekday {
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--color-text-secondary);
}

.rhythm-weekday--today {
  color: var(--color-primary);
  font-weight: 700;
}

.rhythm-circle {
  width: 38px;
  height: 38px;
  border-radius: var(--radius-full);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.75rem;
  font-weight: 600;
  border: 1.5px solid transparent;
}

.rhythm-circle--missed {
  background: var(--color-background-elevated);
  color: var(--color-text-secondary);
}

.rhythm-circle--future {
  background: transparent;
  border: 1px dashed var(--color-border-strong);
  color: var(--color-text-secondary);
}

.rhythm-circle--today,
.rhythm-circle--today-ring {
  border: 2px solid var(--color-primary);
  color: var(--color-text-primary);
  font-weight: 700;
}

.rhythm-circle--completed {
  background: var(--color-primary);
  border-color: var(--color-primary);
  color: var(--color-neutral-900);
  font-weight: 700;
}

.rhythm-circle--partial {
  background: var(--habit-bg-40);
  border-color: var(--habit-border-80);
  color: var(--color-text-primary);
}

.rhythm-circle--frozen {
  background: var(--color-freeze-soft);
  border-color: var(--color-freeze);
  color: var(--color-freeze);
}

.rhythm-freeze-mark {
  font-size: 0.9rem;
  line-height: 1;
}

.hero-message {
  margin: 0;
  font-size: 0.9375rem;
  line-height: 1.45;
  color: var(--color-text-primary);
}

.hero-cta {
  width: 100%;
  min-height: var(--hb-touch-min);
  border: none;
  border-radius: var(--hb-radius-pill);
  background: var(--color-primary);
  color: var(--color-neutral-900);
  font-size: 0.9375rem;
  font-weight: 700;
  cursor: pointer;
  transition: background var(--hb-duration-fast) var(--hb-easing-standard);
}

.hero-cta:active {
  background: var(--color-primary-hover);
}

.hero-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 14px;
  border-top: 1px solid var(--color-border-default);
  font-size: 0.875rem;
  color: var(--color-text-secondary);
}

.hero-footer-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.hero-footer-strong {
  color: var(--color-text-primary);
  font-weight: 700;
}

.freeze-icon {
  color: var(--color-freeze);
  flex-shrink: 0;
}
</style>
