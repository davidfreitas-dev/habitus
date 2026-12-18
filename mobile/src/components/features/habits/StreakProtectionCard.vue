<template>
  <section
    class="protection-card"
    aria-label="Proteções de sequência"
  >
    <div class="protection-header">
      <h3 class="protection-title">
        Proteções de sequência
      </h3>

      <div
        class="protection-slots"
        :aria-label="`${availableFreezes} de ${maxFreezes} proteções disponíveis`"
      >
        <span
          v-for="slot in maxFreezes"
          :key="slot"
          :class="['protection-slot', { 'protection-slot--active': slot <= availableFreezes }]"
          aria-hidden="true"
        >
          <svg
            v-if="slot <= availableFreezes"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="currentColor"
            fill-opacity="0.16"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M12 3l7 3v5c0 4.8-3 8.8-7 10-4-1.2-7-5.2-7-10V6l7-3Z" />
          </svg>
          <span
            v-else
            class="protection-slot-empty"
          />
        </span>
      </div>
    </div>

    <p class="protection-description">
      Uma proteção mantém sua sequência se você falhar um dia. A cada {{ daysPerFreeze }} dias completos você ganha mais uma.
    </p>

    <div
      class="protection-track"
      role="progressbar"
      :aria-valuenow="progressDays"
      :aria-valuemin="0"
      :aria-valuemax="daysPerFreeze"
    >
      <div
        class="protection-fill"
        :style="{ width: progressWidth }"
      />
    </div>

    <p class="protection-caption hb-tabular-nums">
      {{ captionText }}
    </p>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { DAYS_PER_EARNED_FREEZE, MAX_STREAK_FREEZES } from '@/services/streakService';

const props = defineProps<{
  availableFreezes: number;
  daysTowardNextFreeze: number;
}>();

const maxFreezes = MAX_STREAK_FREEZES;
const daysPerFreeze = DAYS_PER_EARNED_FREEZE;

const isMaxed = computed(() => props.availableFreezes >= maxFreezes);
const progressDays = computed(() =>
  isMaxed.value ? daysPerFreeze : Math.max(0, Math.min(props.daysTowardNextFreeze, daysPerFreeze)),
);

const progressWidth = computed(() => {
  const pct = (progressDays.value / daysPerFreeze) * 100;
  return pct === 0 ? '8px' : `${pct}%`;
});

const captionText = computed(() => {
  if (isMaxed.value) {
    return `Você já atingiu o limite máximo de ${maxFreezes} proteções.`;
  }
  return `${progressDays.value} de ${daysPerFreeze} dias para a próxima proteção`;
});
</script>

<style scoped>
.protection-card {
  background: var(--color-background-secondary);
  border-radius: var(--radius-2xl);
  border: 1px solid var(--color-border-default);
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.protection-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.protection-title {
  margin: 0;
  font-size: 1.0625rem;
  font-weight: 700;
  color: var(--color-text-primary);
}

.protection-slots {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.protection-slot {
  width: 24px;
  height: 24px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--color-freeze);
}

.protection-slot-empty {
  width: 19px;
  height: 19px;
  border-radius: var(--radius-full);
  border: 1.5px dashed var(--color-border-strong);
}

.protection-description {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.45;
  color: var(--color-text-secondary);
}

.protection-track {
  width: 100%;
  height: 6px;
  border-radius: var(--hb-radius-pill);
  background: var(--color-background-elevated);
  overflow: hidden;
}

.protection-fill {
  height: 100%;
  min-width: 6px;
  border-radius: var(--hb-radius-pill);
  background: var(--color-primary);
  transition: width var(--hb-duration-base) var(--hb-easing-standard);
}

.protection-caption {
  margin: 0;
  font-size: 0.8125rem;
  color: var(--color-text-secondary);
}
</style>
