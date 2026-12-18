<template>
  <section
    class="achievements-card"
    aria-label="Conquistas"
  >
    <div class="achievements-header">
      <h3 class="achievements-title">
        Conquistas
      </h3>
      <span class="achievements-count hb-tabular-nums">
        {{ summary.unlockedCount }}/{{ summary.totalCount }}
      </span>
    </div>

    <div class="achievements-grid">
      <button
        v-for="item in summary.items"
        :key="item.id"
        type="button"
        :class="['achievement-tile', { 'achievement-tile--unlocked': item.unlocked }]"
        :aria-label="`${item.title}: ${item.statusLabel}`"
        @click="selectedAchievement = item"
      >
        <span
          class="achievement-emoji"
          aria-hidden="true"
        >
          {{ item.emoji }}
        </span>
        <span class="achievement-label">
          {{ item.gridTitle }}
        </span>
      </button>
    </div>

    <ion-modal
      :is-open="selectedAchievement !== null"
      :breakpoints="[0, 0.4]"
      :initial-breakpoint="0.4"
      @did-dismiss="selectedAchievement = null"
    >
      <div
        v-if="selectedAchievement"
        class="achievement-sheet"
      >
        <div
          class="achievement-sheet__emoji"
          aria-hidden="true"
        >
          {{ selectedAchievement.emoji }}
        </div>
        <h4 class="achievement-sheet__title">
          {{ selectedAchievement.title }}
        </h4>
        <p class="achievement-sheet__status">
          {{ selectedAchievement.statusLabel }}
        </p>
        <p class="achievement-sheet__description">
          {{ selectedAchievement.description }}
        </p>
      </div>
    </ion-modal>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { IonModal } from '@ionic/vue';
import type { AchievementItem, AchievementsSummary } from '@/services/achievementService';

defineProps<{
  summary: AchievementsSummary;
}>();

const selectedAchievement = ref<AchievementItem | null>(null);
</script>

<style scoped>
.achievements-card {
  background: var(--color-background-secondary);
  border-radius: var(--radius-xl);
  padding: 1.25rem;
  border: 1px solid var(--color-border-default);
}

.achievements-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1rem;
}

.achievements-title {
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  color: var(--color-text-primary);
}

.achievements-count {
  font-size: 0.875rem;
  font-weight: 700;
  color: var(--color-text-secondary);
}

.achievements-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.625rem;
}

.achievement-tile {
  min-height: 76px;
  padding: 0.625rem 0.375rem;
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border-default);
  background: var(--color-background-primary);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  cursor: pointer;
  opacity: 0.5;
  transition: opacity var(--hb-duration-fast) var(--hb-easing-standard);
}

.achievement-tile--unlocked {
  opacity: 1;
  border-color: var(--color-primary);
  background: var(--color-background-secondary);
}

.achievement-emoji {
  font-size: 1.5rem;
  line-height: 1;
}

.achievement-label {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--color-text-primary);
  text-align: center;
}

.achievement-sheet {
  padding: 1.75rem 1.5rem;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
}

.achievement-sheet__emoji {
  font-size: 2.5rem;
}

.achievement-sheet__title {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 800;
  color: var(--color-text-primary);
}

.achievement-sheet__status {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 700;
  color: var(--color-success);
}

.achievement-sheet__description {
  margin: 0.25rem 0 0;
  font-size: 0.9375rem;
  color: var(--color-text-secondary);
  max-width: 300px;
}
</style>
