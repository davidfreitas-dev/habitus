<template>
  <ion-button
    v-if="variant === 'icon'"
    router-link="/habit"
    aria-label="Novo hábito"
    class="habit-new-button--icon"
  >
    <ion-icon slot="icon-only" :icon="add" />
  </ion-button>

  <ion-button
    v-else
    router-link="/habit"
    class="habit-new-button--default"
  >
    <ion-icon :icon="add" />
    <span>Novo</span>
  </ion-button>
</template>

<script setup lang="ts">
import { IonButton, IonIcon } from '@ionic/vue';
import { add } from 'ionicons/icons';

withDefaults(
  defineProps<{
    variant?: 'default' | 'icon';
  }>(),
  {
    variant: 'default',
  }
);
</script>

<style scoped>
.habit-new-button--default {
  height: 3rem;
  text-transform: unset;

  --background: transparent;
  --background-hover: transparent;
  --background-activated: transparent;
  --background-focused: transparent;
  --border-radius: var(--border-radius-default);
  --border-color: var(--color-primary-accent);
  --border-style: solid;
  --border-width: 1px;
  --box-shadow: none;
}

.habit-new-button--default ion-icon {
  color: var(--color-primary-accent);
  font-size: 20px;
}

.habit-new-button--default span {
  color: var(--color-text-primary);
  margin-left: 0.75rem;
  font-weight: 600;
  font-size: 1rem;
}

.habit-new-button--icon {
  width: 2rem;
  height: 2rem;
  min-width: 2rem;
  min-height: 2rem;
  margin: 0;
  flex-shrink: 0;

  --background: transparent;
  --background-hover: transparent;
  --background-activated: transparent;
  --background-focused: transparent;
  --padding-top: 0;
  --padding-bottom: 0;
  --padding-start: 0;
  --padding-end: 0;
  --border-radius: var(--radius-md);
  --border-color: var(--color-primary-accent);
  --border-style: solid;
  --border-width: 1px;
  --box-shadow: none;
}

.habit-new-button--icon ion-icon {
  color: var(--color-primary-accent);
  font-size: 1.125rem;
}
</style>
