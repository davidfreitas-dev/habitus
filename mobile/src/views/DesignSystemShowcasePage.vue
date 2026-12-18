<template>
  <ion-page>
    <AppHeader>
      <div class="showcase-header ion-padding-horizontal ion-padding-top">
        <AppBackButton />
        <AppHeading title="Design System" />
      </div>
    </AppHeader>

    <ion-content>
      <AppContainer>
        <section class="showcase-section">
          <h2 class="hb-text-title">
            Cores &amp; Tema
          </h2>
          <div class="theme-toggle-row">
            <span class="hb-text-body">Modo escuro</span>
            <BaseToggle v-model:checked="isDarkMode" />
          </div>
          <div class="swatch-grid">
            <div class="swatch swatch--primary">
              Primary
            </div>
            <div class="swatch swatch--secondary">
              Secondary
            </div>
            <div class="swatch swatch--success">
              Success
            </div>
            <div class="swatch swatch--danger">
              Danger
            </div>
          </div>
        </section>

        <section class="showcase-section">
          <h2 class="hb-text-title">
            Botões (Hit-area 48px + Spinner)
          </h2>
          <div class="stack">
            <BaseButton color="primary">
              Botão Primário
            </BaseButton>
            <BaseButton color="default">
              Botão Padrão
            </BaseButton>
            <BaseButton color="outline">
              Botão Outline
            </BaseButton>
            <BaseButton color="danger">
              Botão Destrutivo
            </BaseButton>
            <BaseButton
              color="primary"
              size="small"
            >
              Compacto (48px hit)
            </BaseButton>
            <BaseButton
              color="primary"
              :is-loading="true"
            >
              Carregando
            </BaseButton>
          </div>
        </section>

        <section class="showcase-section">
          <h2 class="hb-text-title">
            Inputs &amp; Acessibilidade
          </h2>
          <BaseInput
            v-model="sampleText"
            label="Nome do hábito"
            placeholder="Ex.: Meditar 10 minutos"
          />
          <BaseInput
            v-model="samplePassword"
            type="password"
            label="Senha"
            placeholder="Digite sua senha"
            error-text="A senha deve ter ao menos 6 caracteres"
          />
        </section>

        <section class="showcase-section">
          <h2 class="hb-text-title">
            Progresso
          </h2>
          <BaseProgressBar :progress="68" />
        </section>
      </AppContainer>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { IonContent, IonPage } from '@ionic/vue';
import { useThemeStore } from '@/stores/themeStore';
import AppBackButton from '@/components/app/AppBackButton.vue';
import AppContainer from '@/components/app/AppContainer.vue';
import AppHeader from '@/components/app/AppHeader.vue';
import AppHeading from '@/components/app/AppHeading.vue';
import BaseButton from '@/components/base/BaseButton.vue';
import BaseInput from '@/components/base/BaseInput.vue';
import BaseProgressBar from '@/components/base/BaseProgressBar.vue';
import BaseToggle from '@/components/base/BaseToggle.vue';

const themeStore = useThemeStore();
const sampleText = ref('');
const samplePassword = ref('123');

const isDarkMode = computed({
  get: () => themeStore.isDarkMode,
  set: (value: boolean) => themeStore.setDarkMode(value),
});
</script>

<style scoped>
.showcase-header {
  display: flex;
  align-items: center;
  gap: var(--hb-space-3);
}

.showcase-section {
  margin-bottom: var(--hb-space-8);
}

.showcase-section h2 {
  margin: 0 0 var(--hb-space-4);
}

.theme-toggle-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--hb-space-4);
}

.swatch-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--hb-space-3);
}

.swatch {
  padding: var(--hb-space-4);
  border-radius: var(--radius-lg);
  font-weight: 700;
  text-align: center;
}

.swatch--primary {
  background: var(--color-primary);
  color: var(--color-neutral-900);
}

.swatch--secondary {
  background: var(--color-secondary);
  color: #ffffff;
}

.swatch--success {
  background: var(--color-success);
  color: #ffffff;
}

.swatch--danger {
  background: var(--color-danger);
  color: #ffffff;
}

.stack {
  display: flex;
  flex-direction: column;
  gap: var(--hb-space-3);
}
</style>
