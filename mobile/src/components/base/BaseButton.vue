<script setup lang="ts">
import { IonButton, IonSpinner } from '@ionic/vue';

type ButtonColor = 'default' | 'primary' | 'danger' | 'outline' | 'light';
type ButtonSize = 'default' | 'auto' | 'small';
type ButtonType = 'button' | 'submit' | 'reset';

withDefaults(
  defineProps<{
    isDisabled?: boolean;
    isLoading?: boolean;
    color?: ButtonColor;
    size?: ButtonSize;
    type?: ButtonType;
  }>(),
  {
    isDisabled: false,
    isLoading: false,
    color: 'default',
    size: 'default',
    type: 'button',
  }
);
</script>

<template>
  <ion-button
    mode="md"
    :type="type"
    :class="[color, size, { 'is-loading': isLoading }]"
    :disabled="isLoading || isDisabled"
    :aria-busy="isLoading ? 'true' : undefined"
  >
    <span :class="['hb-btn__content', { 'hb-btn__content--hidden': isLoading }]">
      <slot />
    </span>
    <ion-spinner
      v-if="isLoading"
      class="hb-btn__spinner"
      name="dots"
      aria-hidden="true"
    />
  </ion-button>
</template>

<style scoped>
ion-button {
  position: relative;
  width: 100%;
  min-height: var(--hb-touch-min);
  height: 3.5rem;
  font-size: 1rem;
  font-weight: 700;
  text-transform: unset;
  letter-spacing: 0.0225rem;
  overflow: visible;

  --padding-start: 1.5rem;
  --padding-end: 1.5rem;

  --color: var(--color-background-primary);
  --background: var(--color-text-primary);
  --background-hover: var(--color-text-primary);
  --background-activated: var(--color-text-primary);
  --background-focused: var(--color-text-primary);
  --border-radius: var(--border-radius-default);
}

.hb-btn__content {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--hb-space-2);
}

.hb-btn__content--hidden {
  visibility: hidden;
}

.hb-btn__spinner {
  position: absolute;
  inset: 0;
  margin: auto;
}

/* Padrão */
ion-button.default {
  width: 100%;
  height: 3.5rem;
}

/* Mesma altura, largura automática */
ion-button.auto {
  width: auto;
  min-width: fit-content;
  height: 3.5rem;
}

/* Botão compacto com área de toque acessível de 48px */
ion-button.small {
  width: auto;
  min-width: fit-content;
  min-height: 2.5rem;
  height: 2.5rem;

  font-size: 0.875rem;

  --padding-start: 1rem;
  --padding-end: 1rem;
}

ion-button.small::after {
  content: '';
  position: absolute;
  inset: -4px 0;
  min-height: var(--hb-touch-min);
}

ion-button.primary {
  --color: var(--color-neutral-900);
  --background: var(--color-primary);
  --background-hover: var(--color-primary-hover);
  --background-activated: var(--color-primary-focus);
  --background-focused: var(--color-primary-focus);
  --border-radius: var(--border-radius-default);
}

ion-button.danger {
  --color: #fff;
  --background: var(--color-danger);
  --background-hover: var(--color-danger-hover);
  --background-activated: var(--color-danger-focus);
  --background-focused: var(--color-danger-focus);
  --border-radius: var(--border-radius-default);
}

ion-button.outline {
  --color: var(--color-text-primary);
  --background: transparent;
  --background-hover: transparent;
  --background-activated: transparent;
  --background-focused: transparent;
  --border-radius: var(--border-radius-default);
  --border-color: var(--color-primary-accent);
  --border-style: solid;
  --border-width: 1px;
}
</style>
