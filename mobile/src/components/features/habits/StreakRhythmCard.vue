<template>
  <section
    class="rhythm-card"
    aria-label="Ritmo da semana e proteções de sequência"
  >
    <div class="rhythm-header">
      <div>
        <h3 class="rhythm-title">
          Ritmo da semana
        </h3>
        <p class="rhythm-subtitle">
          {{ subtitleText }}
        </p>
      </div>

      <div
        class="freeze-pill"
        :aria-label="`${availableFreezes} de ${maxFreezes} proteções disponíveis`"
      >
        <span aria-hidden="true">❄️</span>
        <span class="hb-tabular-nums">{{ availableFreezes }}/{{ maxFreezes }}</span>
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
        <span class="rhythm-weekday">{{ day.weekdayShort }}</span>
        <div :class="['rhythm-dot', `rhythm-dot--${day.status}`]">
          <span
            v-if="day.status === 'completed'"
            aria-hidden="true"
          >✓</span>
          <span
            v-else-if="day.status === 'frozen'"
            aria-hidden="true"
          >❄️</span>
          <span
            v-else-if="day.status === 'partial'"
            aria-hidden="true"
          >•</span>
          <span
            v-else
            class="hb-tabular-nums"
          >{{ day.dayNumber }}</span>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { MAX_STREAK_FREEZES, type WeekRhythmDay } from '@/services/streakService';

const props = defineProps<{
  weekRhythm: WeekRhythmDay[];
  availableFreezes: number;
  wasProtectedRecently?: boolean;
}>();

const maxFreezes = MAX_STREAK_FREEZES;

const subtitleText = computed(() => {
  if (props.wasProtectedRecently) {
    return 'Sua sequência foi protegida automaticamente.';
  }
  return 'A cada 7 dias completos você ganha +1 proteção.';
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
.rhythm-card {
  background: var(--color-background-secondary);
  border-radius: var(--radius-xl);
  padding: 1.25rem;
  border: 1px solid var(--color-border-default);
}

.rhythm-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.rhythm-title {
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  color: var(--color-text-primary);
}

.rhythm-subtitle {
  margin: 0.25rem 0 0;
  font-size: 0.8125rem;
  color: var(--color-text-secondary);
}

.freeze-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.3rem 0.65rem;
  border-radius: var(--hb-radius-pill);
  background: var(--color-background-elevated);
  color: var(--color-text-primary);
  font-size: 0.8125rem;
  font-weight: 700;
  flex-shrink: 0;
}

.rhythm-days {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 0.375rem;
}

.rhythm-day {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.375rem;
}

.rhythm-weekday {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--color-text-secondary);
}

.rhythm-dot {
  width: 36px;
  height: 36px;
  border-radius: var(--radius-full);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.8125rem;
  font-weight: 700;
  border: 1.5px solid transparent;
}

.rhythm-dot--completed {
  background: var(--color-primary);
  color: var(--color-neutral-900);
}

.rhythm-dot--partial {
  background: var(--habit-bg-40);
  border-color: var(--habit-border-60);
  color: var(--color-text-primary);
}

.rhythm-dot--frozen {
  background: var(--color-background-elevated);
  border-color: var(--color-secondary-accent);
  color: var(--color-text-primary);
}

.rhythm-dot--today {
  border-color: var(--color-primary);
  color: var(--color-text-primary);
}

.rhythm-dot--missed {
  background: var(--color-background-primary);
  color: var(--color-text-secondary);
}

.rhythm-dot--future {
  color: var(--color-text-disabled);
}
</style>
