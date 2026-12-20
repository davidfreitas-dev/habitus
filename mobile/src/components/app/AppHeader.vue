<script setup lang="ts">
import { IonHeader, IonToolbar } from '@ionic/vue';
import AppBackButton from '@/components/app/AppBackButton.vue';
import AppHeading from '@/components/app/AppHeading.vue';

withDefaults(
  defineProps<{
    title?: string;
    showBack?: boolean;
    backRoute?: string;
  }>(),
  {
    title: '',
    showBack: false,
    backRoute: '',
  }
);
</script>

<template>
  <ion-header class="ion-no-border ion-safe-area-top">
    <ion-toolbar class="app-toolbar">
      <div v-if="title || showBack || $slots.end" class="app-header-inner">
        <div class="app-header-leading">
          <AppBackButton v-if="showBack" :route="backRoute" />
          <AppHeading v-if="title" :title="title" />
        </div>
        <div v-if="$slots.end" class="app-header-actions">
          <slot name="end" />
        </div>
      </div>
      <slot />
    </ion-toolbar>
  </ion-header>
</template>

<style scoped>
.app-toolbar {
  --min-height: 0;
  --padding-top: 0;
  --padding-bottom: 0;
  --padding-start: 0;
  --padding-end: 0;
}

.app-header-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--hb-space-2);
  width: 100%;
  max-width: 600px;
  min-height: 64px;
  margin: 0 auto;
  padding: var(--hb-space-2) var(--hb-space-4);
}

@media (min-width: 768px) {
  .app-header-inner {
    max-width: 900px;
  }
}

.app-header-leading {
  display: flex;
  align-items: center;
  gap: var(--hb-space-1);
  min-width: 0;
  flex: 1;
}

.app-header-actions {
  display: flex;
  align-items: center;
  flex-shrink: 0;
}
</style>
