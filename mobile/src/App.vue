<script setup lang="ts">
import { onErrorCaptured, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { IonApp, IonButton, IonRouterOutlet } from '@ionic/vue';
import { Capacitor } from '@capacitor/core';
import { ScreenOrientation } from '@capacitor/screen-orientation';
import { useNetwork } from '@/composables/useNetwork';
import { useOfflineSync } from '@/composables/useOfflineSync';
import { useStatusBar } from '@/composables/useStatusBar';
import { useNotifications } from '@/composables/useNotifications';
import { useDeepLinks } from '@/composables/useDeepLinks';
import { useAuthStore } from '@/stores/authStore';
import { useThemeStore } from '@/stores/themeStore';
import { useHabitStore } from '@/stores/habitsStore';
import { notificationService } from '@/services/notificationService';
import { recordNonFatalError } from '@/services/errorReportingService';

const router = useRouter();
const { isConnected } = useNetwork();
useOfflineSync();
const { setStatusBar, Style } = useStatusBar();
const { checkPermission, listenNotificationActionPerformed } = useNotifications();
useDeepLinks();

const authStore = useAuthStore();
const themeStore = useThemeStore();
const habitStore = useHabitStore();
const hasFatalRenderError = ref(false);

onErrorCaptured((err, _instance, info) => {
  void recordNonFatalError(`vue:boundary:${info || 'render'}`, err);
  hasFatalRenderError.value = true;
  return false;
});

const reloadApp = () => {
  hasFatalRenderError.value = false;
  window.location.reload();
};

const applyTheme = (isDark: boolean) => {
  document.body.classList.toggle('dark', isDark);
  setStatusBar(isDark ? Style.Dark : Style.Light);
};

watch(() => themeStore.isDarkMode, (isDark) => {
  applyTheme(isDark);
});

onMounted(async () => {
  if (themeStore.isInitialLoad) {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    themeStore.setDarkMode(prefersDark);
  } else {
    applyTheme(themeStore.isDarkMode);
  }

  if (Capacitor.isNativePlatform()) {
    await ScreenOrientation.lock({ orientation: 'portrait' });

    void listenNotificationActionPerformed((habitId) => {
      if (authStore.isAuthenticated) {
        if (habitId) {
          router.push(`/tabs/home?action=today&habitId=${habitId}`);
        } else {
          router.push('/tabs/home?action=today');
        }
      }
    });

    const granted = await checkPermission();
    if (granted && authStore.isAuthenticated) {
      try {
        const habits = await habitStore.fetchAllHabits();
        await notificationService.rescheduleAllNotifications(habits);
      } catch (error) {
        console.error('Error rescheduling notifications:', error);
      }
    }
  }
});
</script>

<template>
  <ion-app>
    <div v-if="!isConnected" class="offline-banner">
      Você está offline{{ habitStore.pendingSyncCount > 0 ? ` • ${habitStore.pendingSyncCount} pendente(s)` : '' }}
    </div>
    <div v-else-if="habitStore.isSyncing" class="syncing-banner">
      Sincronizando hábitos...
    </div>
    <div
      v-if="hasFatalRenderError"
      class="error-fallback"
      role="alert"
    >
      <h1 class="error-fallback__title">
        Algo deu errado
      </h1>
      <p class="error-fallback__description">
        Ocorreu um erro inesperado ao exibir esta tela. Seus hábitos continuam salvos com segurança.
      </p>
      <ion-button color="primary" @click="reloadApp">
        Recarregar aplicativo
      </ion-button>
    </div>
    <ion-router-outlet v-else />
  </ion-app>
</template>

<style scoped>
.offline-banner {
  background: var(--color-danger);
  color: white;
  text-align: center;
  padding: calc(var(--safe-area-inset-top, env(safe-area-inset-top, 0px)) + 6px) 12px 6px;
  font-size: 0.85rem;
  font-weight: 600;
  z-index: 9999;
}

.syncing-banner {
  background: var(--color-secondary);
  color: white;
  text-align: center;
  padding: calc(var(--safe-area-inset-top, env(safe-area-inset-top, 0px)) + 6px) 12px 6px;
  font-size: 0.85rem;
  font-weight: 600;
  z-index: 9999;
  animation: pulse-sync 1.5s ease-in-out infinite;
}

@keyframes pulse-sync {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.75;
  }
}

.error-fallback {
  min-height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 24px;
  text-align: center;
  background: var(--color-background-primary);
  color: var(--color-text-primary);
}

.error-fallback__title {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 700;
}

.error-fallback__description {
  margin: 0 0 8px;
  max-width: 320px;
  font-size: 0.95rem;
  color: var(--color-text-secondary);
}
</style>
