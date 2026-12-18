<template>
  <Teleport to="body">
    <div
      v-if="isActive && currentStep"
      class="hb-tutorial"
      role="dialog"
      aria-modal="true"
      :aria-labelledby="titleId"
      :aria-describedby="descId"
    >
      <!-- Scrim escuro com recorte SVG sobre o alvo -->
      <svg
        class="hb-tutorial__scrim"
        aria-hidden="true"
        @click.stop
      >
        <defs>
          <mask :id="maskId">
            <rect
              x="0"
              y="0"
              width="100%"
              height="100%"
              fill="white"
            />
            <rect
              v-if="spotlightRect"
              :x="spotlightRect.left"
              :y="spotlightRect.top"
              :width="spotlightRect.width"
              :height="spotlightRect.height"
              :rx="spotlightRadius"
              :ry="spotlightRadius"
              fill="black"
            />
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          class="hb-tutorial__scrim-fill"
          :mask="`url(#${maskId})`"
        />
      </svg>

      <!-- Anel visual ao redor do elemento destacado -->
      <div
        v-if="spotlightRect"
        class="hb-tutorial__spotlight-ring"
        :style="ringStyle"
        aria-hidden="true"
      />

      <!-- Bolha de instrução -->
      <div
        ref="bubbleRef"
        class="hb-tutorial__bubble"
        :style="bubbleStyle"
      >
        <span
          v-if="arrowSide !== 'none'"
          :class="['hb-tutorial__arrow', `hb-tutorial__arrow--${arrowSide}`]"
          :style="arrowStyle"
          aria-hidden="true"
        />

        <div class="hb-tutorial__header">
          <span class="hb-text-caption hb-tabular-nums hb-tutorial__counter">
            {{ stepCounterLabel }}
          </span>
          <button
            type="button"
            class="hb-tutorial__skip"
            @click="completeTour"
          >
            Pular
          </button>
        </div>

        <div class="hb-tutorial__body">
          <h2
            :id="titleId"
            class="hb-tutorial__title"
          >
            {{ currentStep.content.title }}
          </h2>
          <p
            :id="descId"
            class="hb-tutorial__description"
          >
            {{ currentStep.content.description }}
          </p>
        </div>

        <div class="hb-tutorial__footer">
          <div
            class="hb-tutorial__dots"
            aria-hidden="true"
          >
            <span
              v-for="(step, index) in activeSteps"
              :key="`${step.attachTo.element}-${index}`"
              :class="[
                'hb-tutorial__dot',
                { 'hb-tutorial__dot--active': index === currentStepIndex },
              ]"
            />
          </div>

          <div class="hb-tutorial__actions">
            <button
              v-if="!isFirstStep"
              type="button"
              class="hb-tutorial__btn hb-tutorial__btn--secondary"
              @click="previousStep"
            >
              Voltar
            </button>
            <button
              type="button"
              class="hb-tutorial__btn hb-tutorial__btn--primary"
              @click="nextStep"
            >
              {{ isLastStep ? 'Entendi' : 'Próximo' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { useBackButton } from '@ionic/vue';
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onDeactivated,
  onMounted,
  ref,
  useId,
  watch,
} from 'vue';
import { useOnboarding, type OnboardingStepKey } from '@/composables/useOnboarding';
import type { OnboardingStepEntity } from '@/types/onboarding';
import { prefersReducedMotion } from '@/utils/motion';

interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

const VIEWPORT_MARGIN = 16;
const BUBBLE_MAX_WIDTH = 340;
const BUBBLE_GAP = 14;
const DEFAULT_PADDING = 8;
const DEFAULT_RADIUS = 16;

const props = withDefaults(
  defineProps<{
    stepKey: OnboardingStepKey;
    steps: OnboardingStepEntity[];
    enabled?: boolean;
  }>(),
  {
    enabled: true,
  }
);

const { isStepSeen, markStepSeen } = useOnboarding();

const maskId = useId();
const titleId = useId();
const descId = useId();

const isActive = ref(false);
const activeSteps = ref<OnboardingStepEntity[]>([]);
const currentStepIndex = ref(0);

const bubbleRef = ref<HTMLElement | null>(null);
const spotlightRect = ref<RectBox | null>(null);
const bubblePosition = ref<{ top: number; left: number; width: number }>({
  top: VIEWPORT_MARGIN,
  left: VIEWPORT_MARGIN,
  width: BUBBLE_MAX_WIDTH,
});
const arrowSide = ref<'top' | 'bottom' | 'none'>('top');
const arrowLeft = ref(48);

let rafId: number | null = null;
let scrollSettleTimerId: ReturnType<typeof setTimeout> | null = null;

const currentStep = computed<OnboardingStepEntity | null>(
  () => activeSteps.value[currentStepIndex.value] ?? null,
);
const totalSteps = computed(() => activeSteps.value.length);
const isFirstStep = computed(() => currentStepIndex.value === 0);
const isLastStep = computed(
  () => activeSteps.value.length > 0 && currentStepIndex.value >= activeSteps.value.length - 1,
);
const stepCounterLabel = computed(
  () => `${currentStepIndex.value + 1} de ${totalSteps.value}`,
);

const spotlightRadius = computed(() => {
  if (!spotlightRect.value) {
    return DEFAULT_RADIUS;
  }
  return Math.min(DEFAULT_RADIUS, spotlightRect.value.width / 2, spotlightRect.value.height / 2);
});

const ringStyle = computed(() => {
  if (!spotlightRect.value) {
    return undefined;
  }
  const rect = spotlightRect.value;
  return {
    top: `${rect.top}px`,
    left: `${rect.left}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    borderRadius: `${spotlightRadius.value}px`,
  };
});

const bubbleStyle = computed(() => ({
  top: `${bubblePosition.value.top}px`,
  left: `${bubblePosition.value.left}px`,
  width: `${bubblePosition.value.width}px`,
}));

const arrowStyle = computed(() => ({
  left: `${arrowLeft.value}px`,
}));

function findVisibleTarget(selector: string): HTMLElement | null {
  if (typeof document === 'undefined' || !selector) {
    return null;
  }

  const candidates = Array.from(document.querySelectorAll<HTMLElement>(selector));
  for (const element of candidates) {
    if (!element.isConnected) {
      continue;
    }
    if (element.closest('.ion-page-hidden')) {
      continue;
    }
    const style = window.getComputedStyle(element);
    if (style.display === 'none' || style.visibility === 'hidden') {
      continue;
    }
    return element;
  }

  return null;
}

function clamp(value: number, min: number, max: number): number {
  if (max < min) {
    return min;
  }
  return Math.min(Math.max(value, min), max);
}

function measureBubbleHeight(): number {
  const height = bubbleRef.value?.getBoundingClientRect().height ?? 0;
  return height > 0 ? height : 200;
}

function updateGeometry(): void {
  const step = currentStep.value;
  if (!isActive.value || !step) {
    spotlightRect.value = null;
    return;
  }

  const targetEl = findVisibleTarget(step.attachTo.element);
  if (!targetEl) {
    spotlightRect.value = null;
    return;
  }

  const viewportWidth = window.innerWidth || 390;
  const viewportHeight = window.innerHeight || 844;
  const raw = targetEl.getBoundingClientRect();

  const paddedTop = Math.max(4, raw.top - DEFAULT_PADDING);
  const paddedLeft = Math.max(4, raw.left - DEFAULT_PADDING);
  const paddedRight = Math.min(viewportWidth - 4, raw.right + DEFAULT_PADDING);
  const paddedBottom = Math.min(viewportHeight - 4, raw.bottom + DEFAULT_PADDING);

  const box: RectBox = {
    top: paddedTop,
    left: paddedLeft,
    width: Math.max(0, paddedRight - paddedLeft),
    height: Math.max(0, paddedBottom - paddedTop),
  };
  spotlightRect.value = box;

  const bubbleWidth = Math.min(BUBBLE_MAX_WIDTH, Math.max(240, viewportWidth - VIEWPORT_MARGIN * 2));
  const bubbleHeight = measureBubbleHeight();

  const targetCenterX = box.left + box.width / 2;
  const maxBubbleLeft = Math.max(VIEWPORT_MARGIN, viewportWidth - bubbleWidth - VIEWPORT_MARGIN);
  const resolvedLeft = clamp(targetCenterX - bubbleWidth / 2, VIEWPORT_MARGIN, maxBubbleLeft);

  const spaceBelow = viewportHeight - (box.top + box.height) - BUBBLE_GAP - VIEWPORT_MARGIN;
  const spaceAbove = box.top - BUBBLE_GAP - VIEWPORT_MARGIN;
  const preferred = step.options?.popper?.placement ?? 'auto';

  let placeBelow: boolean;
  if (preferred === 'bottom') {
    placeBelow = spaceBelow >= bubbleHeight || spaceBelow >= spaceAbove;
  } else if (preferred === 'top') {
    placeBelow = !(spaceAbove >= bubbleHeight || spaceAbove >= spaceBelow);
  } else {
    placeBelow = spaceBelow >= bubbleHeight || spaceBelow >= spaceAbove;
  }

  const rawTop = placeBelow
    ? box.top + box.height + BUBBLE_GAP
    : box.top - bubbleHeight - BUBBLE_GAP;

  const maxTop = Math.max(VIEWPORT_MARGIN, viewportHeight - bubbleHeight - VIEWPORT_MARGIN);
  const clampedTop = clamp(rawTop, VIEWPORT_MARGIN, maxTop);

  bubblePosition.value = {
    top: clampedTop,
    left: resolvedLeft,
    width: bubbleWidth,
  };

  const overlapsTarget =
    clampedTop < box.top + box.height && clampedTop + bubbleHeight > box.top;

  if (overlapsTarget) {
    arrowSide.value = 'none';
  } else {
    arrowSide.value = placeBelow ? 'top' : 'bottom';
    arrowLeft.value = clamp(targetCenterX - resolvedLeft, 28, bubbleWidth - 28);
  }
}

function scheduleGeometryUpdate(): void {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
  }
  rafId = requestAnimationFrame(() => {
    rafId = null;
    updateGeometry();
  });
}

async function focusStepTargetAndUpdate(): Promise<void> {
  const step = currentStep.value;
  if (!isActive.value || !step) {
    spotlightRect.value = null;
    return;
  }

  const targetEl = findVisibleTarget(step.attachTo.element);
  if (targetEl) {
    const rect = targetEl.getBoundingClientRect();
    const viewportHeight = window.innerHeight || 844;
    const needsScroll =
      rect.height > 0 && (rect.top < 56 || rect.bottom > viewportHeight - 88);

    if (needsScroll && typeof targetEl.scrollIntoView === 'function') {
      targetEl.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'center',
      });
    }
  }

  await nextTick();
  updateGeometry();

  if (scrollSettleTimerId !== null) {
    clearTimeout(scrollSettleTimerId);
  }
  scrollSettleTimerId = setTimeout(() => {
    scrollSettleTimerId = null;
    updateGeometry();
  }, prefersReducedMotion() ? 40 : 280);
}

function finish(): void {
  isActive.value = false;
  activeSteps.value = [];
  currentStepIndex.value = 0;
  spotlightRect.value = null;
}

function completeTour(): void {
  void markStepSeen(props.stepKey);
  finish();
}

function dismiss(): void {
  finish();
}

function nextStep(): void {
  if (!isActive.value) return;
  if (isLastStep.value) {
    completeTour();
    return;
  }
  currentStepIndex.value += 1;
}

function previousStep(): void {
  if (!isActive.value || currentStepIndex.value <= 0) return;
  currentStepIndex.value -= 1;
}

async function startIfNotSeen(): Promise<void> {
  if (!props.enabled || !props.steps.length || isActive.value) return;
  if (await isStepSeen(props.stepKey)) return;

  await nextTick();
  const availableSteps = props.steps.filter(
    (step) => findVisibleTarget(step.attachTo.element) !== null,
  );
  if (availableSteps.length === 0) return;

  activeSteps.value = availableSteps;
  currentStepIndex.value = 0;
  isActive.value = true;
}

function handleKeydown(event: KeyboardEvent): void {
  if (!isActive.value) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    completeTour();
  } else if (event.key === 'ArrowRight') {
    event.preventDefault();
    nextStep();
  } else if (event.key === 'ArrowLeft' && !isFirstStep.value) {
    event.preventDefault();
    previousStep();
  }
}

useBackButton(100, (processNextHandler) => {
  if (isActive.value) {
    completeTour();
    return;
  }
  processNextHandler();
});

watch(
  () => [isActive.value, currentStepIndex.value] as const,
  async ([active]) => {
    if (!active) {
      spotlightRect.value = null;
      return;
    }
    await focusStepTargetAndUpdate();
  },
);

onMounted(() => {
  window.addEventListener('resize', scheduleGeometryUpdate, { passive: true });
  window.addEventListener('scroll', scheduleGeometryUpdate, { passive: true, capture: true });
  window.addEventListener('keydown', handleKeydown);
});

onDeactivated(dismiss);

onBeforeUnmount(() => {
  dismiss();
  window.removeEventListener('resize', scheduleGeometryUpdate);
  window.removeEventListener('scroll', scheduleGeometryUpdate, true);
  window.removeEventListener('keydown', handleKeydown);

  if (rafId !== null) {
    cancelAnimationFrame(rafId);
  }
  if (scrollSettleTimerId !== null) {
    clearTimeout(scrollSettleTimerId);
  }
});

defineExpose({
  startIfNotSeen,
  finish,
  dismiss,
});
</script>

<style scoped>
.hb-tutorial {
  position: fixed;
  inset: 0;
  z-index: 20000;
  pointer-events: auto;
}

.hb-tutorial__scrim {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}

.hb-tutorial__scrim-fill {
  fill: rgba(9, 9, 10, 0.68);
}

.hb-tutorial__spotlight-ring {
  position: fixed;
  pointer-events: none;
  border: 2px solid var(--color-primary);
  box-shadow: 0 0 0 4px rgba(163, 230, 53, 0.24);
  transition:
    top var(--hb-duration-base) var(--hb-easing-standard),
    left var(--hb-duration-base) var(--hb-easing-standard),
    width var(--hb-duration-base) var(--hb-easing-standard),
    height var(--hb-duration-base) var(--hb-easing-standard),
    border-radius var(--hb-duration-base) var(--hb-easing-standard);
}

.hb-tutorial__bubble {
  position: fixed;
  background: var(--color-background-secondary);
  color: var(--color-text-primary);
  margin: 0;
  padding: var(--hb-space-4) var(--hb-space-5);
  border-radius: var(--radius-xl);
  border: 1px solid var(--color-border-default);
  box-shadow: var(--hb-shadow-floating);
  overflow: visible;
  display: flex;
  flex-direction: column;
  gap: var(--hb-space-3);
  transition:
    top var(--hb-duration-base) var(--hb-easing-standard),
    left var(--hb-duration-base) var(--hb-easing-standard);
}

.hb-tutorial__arrow {
  position: absolute;
  width: 14px;
  height: 14px;
  background-color: var(--color-background-secondary);
  transform: translateX(-50%) rotate(45deg);
  pointer-events: none;
}

.hb-tutorial__arrow--top {
  top: -8px;
  border-top: 1px solid var(--color-border-default);
  border-left: 1px solid var(--color-border-default);
}

.hb-tutorial__arrow--bottom {
  bottom: -8px;
  border-right: 1px solid var(--color-border-default);
  border-bottom: 1px solid var(--color-border-default);
}

.hb-tutorial__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--hb-space-2);
  min-height: 32px;
}

.hb-tutorial__counter {
  color: var(--color-text-secondary);
}

.hb-tutorial__skip {
  border: none;
  background: transparent;
  color: var(--color-text-secondary);
  font-size: 0.875rem;
  font-weight: 600;
  padding: 6px 8px;
  min-height: 36px;
  cursor: pointer;
  border-radius: var(--radius-md);
}

.hb-tutorial__body {
  display: flex;
  flex-direction: column;
  gap: var(--hb-space-1);
}

.hb-tutorial__title {
  margin: 0;
  font-size: 1.0625rem;
  font-weight: 700;
  color: var(--color-text-primary);
}

.hb-tutorial__description {
  margin: 0;
  font-size: 0.9375rem;
  line-height: 1.45;
  color: var(--color-text-secondary);
}

.hb-tutorial__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--hb-space-3);
  padding-top: var(--hb-space-1);
}

.hb-tutorial__dots {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.hb-tutorial__dot {
  width: 6px;
  height: 6px;
  border-radius: var(--radius-full);
  background-color: var(--color-border-strong);
  transition:
    width var(--hb-duration-fast) var(--hb-easing-standard),
    background-color var(--hb-duration-fast) var(--hb-easing-standard);
}

.hb-tutorial__dot--active {
  width: 16px;
  border-radius: var(--hb-radius-pill);
  background-color: var(--color-primary);
}

.hb-tutorial__actions {
  display: inline-flex;
  align-items: center;
  gap: var(--hb-space-2);
}

.hb-tutorial__btn {
  border: none;
  border-radius: var(--radius-md);
  font-size: 0.875rem;
  font-weight: 700;
  padding: 8px 14px;
  min-height: 36px;
  cursor: pointer;
}

.hb-tutorial__btn--primary {
  background: var(--color-primary);
  color: var(--color-neutral-900);
}

.hb-tutorial__btn--secondary {
  background: transparent;
  color: var(--color-text-secondary);
}

@media (prefers-reduced-motion: reduce) {
  .hb-tutorial__spotlight-ring,
  .hb-tutorial__bubble,
  .hb-tutorial__dot {
    transition: none;
  }
}
</style>
