<template>
  <section
    class="achievements-section"
    aria-label="Conquistas"
  >
    <div class="achievements-header">
      <h3 class="achievements-title">
        Conquistas
      </h3>
      <span class="achievements-count hb-tabular-nums">
        <strong class="achievements-count__value">{{ summary.unlockedCount }}</strong>
        de {{ summary.totalCount }}
      </span>
    </div>

    <button
      v-if="summary.nextAchievement"
      type="button"
      class="next-achievement-card"
      @click="selectedAchievement = summary.nextAchievement"
    >
      <div
        class="next-achievement-icon"
        aria-hidden="true"
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path
            v-for="(d, idx) in getIconPaths(summary.nextAchievement.iconKey)"
            :key="idx"
            :d="d"
          />
        </svg>
      </div>

      <div class="next-achievement-body">
        <span class="next-achievement-title">
          Próxima: {{ summary.nextAchievement.gridTitle }}
        </span>
        <div
          class="next-achievement-track"
          aria-hidden="true"
        >
          <div
            class="next-achievement-fill"
            :style="{ width: getProgressPercent(summary.nextAchievement) }"
          />
        </div>
        <span class="next-achievement-caption hb-tabular-nums">
          {{ summary.nextAchievement.progressLabel }}
        </span>
      </div>
    </button>

    <div
      v-else
      class="all-unlocked-banner"
    >
      Todas as conquistas foram desbloqueadas!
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
          class="achievement-icon"
          aria-hidden="true"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path
              v-for="(d, idx) in getIconPaths(item.iconKey)"
              :key="idx"
              :d="d"
            />
          </svg>
        </span>
        <span class="achievement-label">
          {{ item.gridTitle }}
        </span>
      </button>
    </div>

    <ion-modal
      :is-open="selectedAchievement !== null"
      :breakpoints="[0, 0.45]"
      :initial-breakpoint="0.45"
      @did-dismiss="selectedAchievement = null"
    >
      <div
        v-if="selectedAchievement"
        class="achievement-sheet"
      >
        <div
          :class="['achievement-sheet__icon', { 'achievement-sheet__icon--unlocked': selectedAchievement.unlocked }]"
          aria-hidden="true"
        >
          <svg
            width="30"
            height="30"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path
              v-for="(d, idx) in getIconPaths(selectedAchievement.iconKey)"
              :key="idx"
              :d="d"
            />
          </svg>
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
        <div
          v-if="!selectedAchievement.unlocked"
          class="achievement-sheet__progress"
        >
          <div class="next-achievement-track">
            <div
              class="next-achievement-fill"
              :style="{ width: getProgressPercent(selectedAchievement) }"
            />
          </div>
          <span class="next-achievement-caption hb-tabular-nums">
            {{ selectedAchievement.progressLabel }}
          </span>
        </div>
      </div>
    </ion-modal>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { IonModal } from '@ionic/vue';
import type {
  AchievementIconKey,
  AchievementItem,
  AchievementsSummary,
} from '@/services/achievementService';

defineProps<{
  summary: AchievementsSummary;
}>();

const selectedAchievement = ref<AchievementItem | null>(null);

const ICON_PATHS: Record<AchievementIconKey, string[]> = {
  sprout: [
    'M12 20v-8',
    'M12 12c-3.5 0-6-2.2-6-5.5 3.3 0 6 2 6 5.5Z',
    'M12 12c3.5 0 6-2.2 6-5.5-3.3 0-6 2-6 5.5Z',
  ],
  sparkle: [
    'M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3Z',
  ],
  flame: [
    'M12 2c.5 3.2-1.5 5.2-3 7.2C7.4 11.2 6.5 12.8 6.5 15a5.5 5.5 0 0 0 11 0c0-3.2-2.2-5.6-3.2-7-.5 1.2-1.4 2-2.3 2.4.8-2.4.7-5.3 0-8.4Z',
  ],
  compass: [
    'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z',
    'M15.5 8.5l-2.1 4.9-4.9 2.1 2.1-4.9 4.9-2.1Z',
  ],
  medal: [
    'M8.5 3h7l-2.5 5h-2L8.5 3Z',
    'M12 20a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z',
  ],
  calendar: [
    'M5 6h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z',
    'M16 3v4M8 3v4M3 10h18',
  ],
  chevrons: [
    'M7 11l5-5 5 5',
    'M7 17l5-5 5 5',
  ],
  'check-circle': [
    'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z',
    'M8.5 12.5l2.3 2.3 4.7-5.1',
  ],
  trophy: [
    'M8 4h8v5a4 4 0 0 1-8 0V4Z',
    'M8 6H5a2 2 0 0 0 0 4h3',
    'M16 6h3a2 2 0 0 1 0 4h-3',
    'M12 13v4M9 20h6M10 17h4',
  ],
};

function getIconPaths(key: AchievementIconKey): string[] {
  return ICON_PATHS[key] ?? ICON_PATHS.sparkle;
}

function getProgressPercent(item: AchievementItem): string {
  if (item.progressTarget <= 0) return '0%';
  const ratio = Math.min(1, Math.max(0, item.progressCurrent / item.progressTarget));
  return `${Math.round(ratio * 100)}%`;
}
</script>

<style scoped>
.achievements-section {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.achievements-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 0 2px;
}

.achievements-title {
  margin: 0;
  font-size: 1.125rem;
  font-weight: 800;
  color: var(--color-text-primary);
}

.achievements-count {
  font-size: 0.875rem;
  color: var(--color-text-secondary);
}

.achievements-count__value {
  color: var(--color-text-primary);
  font-weight: 700;
}

.next-achievement-card {
  width: 100%;
  text-align: left;
  background: var(--color-background-secondary);
  border: 1px solid rgba(163, 230, 53, 0.35);
  border-radius: var(--radius-xl);
  padding: 14px 16px;
  display: flex;
  align-items: center;
  gap: 14px;
  cursor: pointer;
}

.next-achievement-icon {
  width: 44px;
  height: 44px;
  border-radius: var(--radius-lg);
  background: rgba(163, 230, 53, 0.14);
  color: var(--color-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.next-achievement-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.next-achievement-title {
  font-size: 0.9375rem;
  font-weight: 700;
  color: var(--color-text-primary);
}

.next-achievement-track {
  width: 100%;
  height: 5px;
  border-radius: var(--hb-radius-pill);
  background: var(--color-background-elevated);
  overflow: hidden;
}

.next-achievement-fill {
  height: 100%;
  border-radius: var(--hb-radius-pill);
  background: var(--color-primary);
  transition: width var(--hb-duration-base) var(--hb-easing-standard);
}

.next-achievement-caption {
  font-size: 0.8125rem;
  color: var(--color-text-secondary);
}

.all-unlocked-banner {
  background: var(--color-background-secondary);
  border: 1px solid var(--color-primary);
  border-radius: var(--radius-xl);
  padding: 14px 16px;
  font-size: 0.9375rem;
  font-weight: 700;
  color: var(--color-text-primary);
  text-align: center;
}

.achievements-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.achievement-tile {
  min-height: 92px;
  padding: 14px 8px;
  border-radius: var(--radius-xl);
  border: 1px solid var(--color-border-default);
  background: var(--color-background-secondary);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  cursor: pointer;
  color: var(--color-text-secondary);
  transition: border-color var(--hb-duration-fast) var(--hb-easing-standard);
}

.achievement-tile--unlocked {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.achievement-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.achievement-label {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--color-text-secondary);
  text-align: center;
  line-height: 1.25;
}

.achievement-tile--unlocked .achievement-label {
  color: var(--color-text-primary);
}

.achievement-sheet {
  padding: 24px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.achievement-sheet__icon {
  width: 56px;
  height: 56px;
  border-radius: var(--radius-xl);
  background: var(--color-background-elevated);
  color: var(--color-text-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 4px;
}

.achievement-sheet__icon--unlocked {
  background: rgba(163, 230, 53, 0.16);
  color: var(--color-primary);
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
  margin: 4px 0 0;
  font-size: 0.9375rem;
  color: var(--color-text-secondary);
  max-width: 300px;
}

.achievement-sheet__progress {
  width: 100%;
  max-width: 260px;
  margin-top: 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
</style>
