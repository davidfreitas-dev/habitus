<script setup lang="ts">
import { useRouter } from 'vue-router';
import { IonButton, IonIcon } from '@ionic/vue';
import { arrowBack } from 'ionicons/icons';

const props = withDefaults(
  defineProps<{
    route?: string;
  }>(),
  {
    route: '',
  }
);

const router = useRouter();

const handleBack = () => {
  if (!props.route) {
    router.go(-1);
    return;
  }

  router.push(props.route);
};
</script>

<template>
  <ion-button
    fill="clear"
    shape="round"
    aria-label="Voltar"
    class="back-button"
    @click="handleBack"
  >
    <ion-icon slot="icon-only" :icon="arrowBack" />
  </ion-button>
</template>

<style scoped>
.back-button {
  --color: var(--color-text-primary);
  --padding-start: 0;
  --padding-end: 0;
  --border-radius: var(--radius-full);
  width: var(--hb-touch-min);
  height: var(--hb-touch-min);
  min-width: var(--hb-touch-min);
  min-height: var(--hb-touch-min);
  margin: 0;
  margin-inline-start: -12px;
  flex-shrink: 0;
}

.back-button ion-icon {
  font-size: 1.5rem;
}
</style>
