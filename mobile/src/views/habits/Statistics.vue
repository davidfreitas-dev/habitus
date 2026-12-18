<script setup lang="ts">
import {
  IonPage,
  IonContent,
  IonRefresher,
  IonRefresherContent,
  IonSkeletonText,
  type RefresherCustomEvent,
} from '@ionic/vue';
import { ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useHabitStore } from '@/stores/habitsStore';
import { useToast } from '@/composables/useToast';
import { useAnimatedNumber } from '@/composables/useAnimatedNumber';
import { useDeferredTour } from '@/composables/useDeferredTour';
import { statsSteps } from '@/onboarding/statsSteps';
import AppHeader from '@/components/app/AppHeader.vue';
import AppHeading from '@/components/app/AppHeading.vue';
import AppContainer from '@/components/app/AppContainer.vue';
import HabitBarChart from '@/components/features/habits/HabitBarChart.vue';
import HabitPeriodSelector from '@/components/features/habits/HabitPeriodSelector.vue';
import StreakHeroCard from '@/components/features/habits/StreakHeroCard.vue';
import StreakProtectionCard from '@/components/features/habits/StreakProtectionCard.vue';
import AchievementsCard from '@/components/features/habits/AchievementsCard.vue';
import OnboardingTour from '@/components/features/onboarding/OnboardingTour.vue';
import dayjs from '@/lib/dayjs';
import { getErrorMessage, type DailyStat, type StatsPeriod } from '@/types';

const ERROR_MSG = 'Erro ao carregar estatísticas';
const today = () => dayjs().format('YYYY-MM-DD');

const PERIOD_DESCRIPTIONS: Record<StatsPeriod, string> = {
  W: 'nos últimos 7 dias',
  M: 'nos últimos 30 dias',
  '3M': 'nos últimos 3 meses',
  '6M': 'nos últimos 6 meses',
  Y: 'no último ano',
};

const router = useRouter();
const activePeriod = ref<StatsPeriod>('W');
const statsData = ref<DailyStat[]>([]);
const currentStreak = ref(0);
const longestStreak = ref(0);
const isLoadingStats = ref(false);

const habitStore = useHabitStore();
const { showToast } = useToast();

const chartLabels = computed(() => statsData.value.map(item => item.label));
const chartValues = computed(() => statsData.value.map(item => item.percentage || 0));

const periodDescription = computed(
  () => PERIOD_DESCRIPTIONS[activePeriod.value] ?? PERIOD_DESCRIPTIONS.W,
);

const averagePercentage = computed(() => {
  if (statsData.value.length === 0) return 0;

  const totalCompleted = statsData.value.reduce((acc, item) => acc + (item.completed || 0), 0);
  const totalHabits = statsData.value.reduce((acc, item) => acc + (item.total || 0), 0);

  if (totalHabits === 0) return 0;
  return Math.round((totalCompleted / totalHabits) * 100);
});

const displayedPercentage = useAnimatedNumber(averagePercentage);

const loadStats = async (period: StatsPeriod | string) => {
  isLoadingStats.value = true;
  try {
    const [result] = await Promise.all([
      habitStore.getHabitStats(period, today()),
      habitStore.summary.length === 0
        ? habitStore.getHabitsSummary().catch(() => [])
        : Promise.resolve(habitStore.summary),
    ]);
    statsData.value = result.daily_stats;
    currentStreak.value = Math.max(result.current_streak, habitStore.streakState.currentStreak);
    longestStreak.value = Math.max(result.longest_streak, habitStore.streakState.bestStreak);
  } catch (err: unknown) {
    console.error('Error loading stats:', err);
    showToast('error', getErrorMessage(err, ERROR_MSG));
  } finally {
    isLoadingStats.value = false;
  }
};

watch(activePeriod, async (period) => {
  await loadStats(period);
});

const handleRefresh = async (event: RefresherCustomEvent) => {
  try {
    await loadStats(activePeriod.value);
  } finally {
    await event.target.complete();
  }
};

const goToTodayHabits = () => {
  void router.push('/tabs/home?action=today');
};

const onboardingTourRef = ref<InstanceType<typeof OnboardingTour> | null>(null);

useDeferredTour(onboardingTourRef, () => loadStats(activePeriod.value));
</script>

<template>
  <ion-page>
    <AppHeader>
      <AppHeading title="Estatísticas" class="ion-padding-horizontal ion-padding-top" />
    </AppHeader>
    <ion-content>
      <ion-refresher slot="fixed" @ion-refresh="handleRefresh">
        <ion-refresher-content />
      </ion-refresher>

      <AppContainer>
        <div class="stats-container">
          <StreakHeroCard
            id="onboarding-streaks-grid"
            :current-streak="currentStreak"
            :longest-streak="longestStreak"
            :available-freezes="habitStore.streakState.availableFreezes"
            :week-rhythm="habitStore.weekRhythm"
            :is-active-today="habitStore.streakState.isActiveToday"
            :was-protected-recently="habitStore.streakState.wasProtectedRecently"
            @open-today="goToTodayHabits"
          />

          <HabitPeriodSelector
            id="onboarding-period-selector"
            v-model="activePeriod"
          />

          <section
            class="chart-card"
            aria-label="Conclusão por dia"
          >
            <div class="chart-header">
              <h2 class="chart-title">
                Conclusão por dia
              </h2>
              <span class="chart-average hb-tabular-nums">
                Média:
                <strong class="chart-average__value">{{ displayedPercentage }}%</strong>
              </span>
            </div>

            <div v-if="isLoadingStats && statsData.length === 0" class="chart-skeleton">
              <ion-skeleton-text
                v-for="bar in 7"
                :key="bar"
                :animated="true"
                class="chart-skeleton-bar"
              />
            </div>

            <HabitBarChart
              v-else-if="statsData.length > 0"
              :data="chartValues"
              :labels="chartLabels"
            />

            <p class="chart-description">
              Cada barra mostra a porcentagem de hábitos concluídos naquele dia da semana, {{ periodDescription }}.
            </p>
          </section>

          <StreakProtectionCard
            :available-freezes="habitStore.streakState.availableFreezes"
            :days-toward-next-freeze="habitStore.streakState.daysTowardNextFreeze"
          />

          <AchievementsCard :summary="habitStore.achievementsSummary" />
        </div>
      </AppContainer>
    </ion-content>

    <OnboardingTour
      ref="onboardingTourRef"
      step-key="stats"
      :steps="statsSteps"
    />
  </ion-page>
</template>

<style scoped>
.stats-container {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding-bottom: 16px;
}

.chart-card {
  background: var(--color-background-secondary);
  border-radius: var(--radius-2xl);
  border: 1px solid var(--color-border-default);
  padding: 20px;
  color: var(--color-text-primary);
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.chart-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

.chart-title {
  margin: 0;
  font-size: 1.0625rem;
  font-weight: 700;
  color: var(--color-text-primary);
}

.chart-average {
  font-size: 0.875rem;
  color: var(--color-text-secondary);
}

.chart-average__value {
  color: var(--color-text-primary);
  font-weight: 700;
}

.chart-description {
  color: var(--color-text-secondary);
  font-size: 0.8125rem;
  line-height: 1.45;
  margin: 0;
}

.chart-skeleton {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  height: 200px;
  gap: 12px;
  padding-top: 16px;
}

.chart-skeleton-bar {
  flex: 1;
  height: 140px;
  border-radius: 8px;
}
</style>
