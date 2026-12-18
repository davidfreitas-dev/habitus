import { createApp } from 'vue';
import { createPinia } from 'pinia';
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate';
import { Capacitor } from '@capacitor/core';
import { IonicVue } from '@ionic/vue';
import App from './App.vue';
import router from './router';
import { initSocialLogin } from './composables/useSocialAuth';
import { analyticsService } from './services/analyticsService';
import {
  logCrashBreadcrumb,
  recordNonFatalError,
  setCrashCustomKey,
} from './services/errorReportingService';

/* Core CSS required for Ionic components to work properly */
import '@ionic/vue/css/core.css';

/* Basic CSS for apps built with Ionic */
import '@ionic/vue/css/normalize.css';
import '@ionic/vue/css/structure.css';
import '@ionic/vue/css/typography.css';

/* Optional CSS utils that can be commented out */
import '@ionic/vue/css/padding.css';
import '@ionic/vue/css/float-elements.css';
import '@ionic/vue/css/text-alignment.css';
import '@ionic/vue/css/text-transformation.css';
import '@ionic/vue/css/flex-utils.css';
import '@ionic/vue/css/display.css';

/* Offline-bundled Inter font */
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/800.css';

/* Theme variables */
import './theme/global.css';

const pinia = createPinia();
pinia.use(piniaPluginPersistedstate);

const app = createApp(App)
  .use(IonicVue)
  .use(pinia)
  .use(router);

app.config.errorHandler = (err, _instance, info) => {
  void recordNonFatalError(`vue:${info || 'runtime'}`, err);
  if (import.meta.env.DEV) {
    console.error('[Habitus Vue Error]', info, err);
  }
};

window.addEventListener('error', (event: ErrorEvent) => {
  void recordNonFatalError('window:error', event.error ?? new Error('WindowErrorEvent'));
});

window.addEventListener('unhandledrejection', (event: PromiseRejectionEvent) => {
  void recordNonFatalError('window:unhandledrejection', event.reason);
});

router.afterEach((to) => {
  const routeLabel = typeof to.name === 'string' && to.name.length > 0 ? to.name : to.path;
  void logCrashBreadcrumb(`route:${routeLabel}`);
  void setCrashCustomKey('current_route', routeLabel);
  void analyticsService.trackScreenView(routeLabel);
});

router.onError((error) => {
  void recordNonFatalError('router:navigation', error);
});

void setCrashCustomKey('platform', Capacitor.getPlatform());

initSocialLogin().catch((err) => {
  void recordNonFatalError('social:init', err);
});

router.isReady().then(() => {
  app.mount('#app');
});
