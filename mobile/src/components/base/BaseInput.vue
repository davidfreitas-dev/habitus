<script setup lang="ts">
import { ref, computed, useId } from 'vue';
import { IonInput, IonLabel, IonIcon, type InputCustomEvent } from '@ionic/vue';
import type { TextFieldTypes } from '@ionic/core';
import { eyeOutline, eyeOffOutline } from 'ionicons/icons';

const props = withDefaults(
  defineProps<{
    type?: TextFieldTypes;
    label?: string;
    placeholder?: string;
    modelValue?: string | number | null;
    errorText?: string;
  }>(),
  {
    type: 'text',
    label: '',
    placeholder: '',
    modelValue: '',
    errorText: '',
  }
);

const emit = defineEmits<{
  (e: 'update:modelValue', value: string | number | null | undefined): void;
  (e: 'blur', event: CustomEvent<FocusEvent>): void;
  (e: 'keyup', event: KeyboardEvent): void;
}>();

const errorId = useId();

const updateValue = (event: InputCustomEvent) => {
  emit('update:modelValue', event.detail.value);
};

const handleBlur = (event: CustomEvent<FocusEvent>) => {
  emit('blur', event);
};

const isPasswordVisible = ref(false);

const togglePasswordVisibility = () => {
  isPasswordVisible.value = !isPasswordVisible.value;
};

const inputType = computed<TextFieldTypes>(() => {
  if (props.type === 'password') {
    return isPasswordVisible.value ? 'text' : 'password';
  }
  return props.type;
});

const isInvalid = computed(() => !!props.errorText);
</script>

<template>
  <ion-label v-if="label">
    {{ label }}
  </ion-label>

  <div class="input-container">
    <ion-input
      v-bind="$attrs"
      mode="ios"
      :type="inputType"
      :value="modelValue"
      :placeholder="placeholder"
      :class="{ 'has-error': isInvalid }"
      :aria-invalid="isInvalid ? 'true' : undefined"
      :aria-describedby="isInvalid ? errorId : undefined"
      @ion-input="updateValue"
      @ion-blur="handleBlur"
      @keyup="$emit('keyup', $event)"
    />

    <button
      v-if="type === 'password'"
      type="button"
      class="password-toggle"
      :aria-label="isPasswordVisible ? 'Ocultar senha' : 'Mostrar senha'"
      :aria-pressed="isPasswordVisible"
      @click="togglePasswordVisibility"
    >
      <ion-icon
        :key="isPasswordVisible ? 'eye-off' : 'eye'"
        :icon="isPasswordVisible ? eyeOffOutline : eyeOutline"
        aria-hidden="true"
      />
    </button>
  </div>

  <p
    v-if="isInvalid"
    :id="errorId"
    class="error-text"
    role="alert"
  >
    {{ errorText }}
  </p>
</template>

<style scoped>
ion-label {
  color: var(--color-text-primary);
  font-weight: 700;
  margin-top: 1.25rem;
  margin-bottom: 0.85rem;
}

ion-input {
  width: 100%;
  border: 1px solid var(--color-border-default);
  border-radius: var(--border-radius-default);
  background: var(--color-background-secondary);

  --color: var(--color-text-primary);
  --placeholder-color: var(--placeholder);
  --placeholder-opacity: 0.8;
  --padding-top: 1.125rem;
  --padding-bottom: 1.125rem;
  --padding-start: 1rem;
  --padding-end: 3rem;

  --border-width: 0 !important;
  --border-color: transparent !important;
  --border-style: none !important;
  --highlight-height: 0;
  --highlight-color-focused: transparent;
  --highlight-color-valid: transparent;
  --highlight-color-invalid: transparent;
}

ion-input.has-focus,
ion-input:focus-within {
  border-color: var(--color-primary);
  box-shadow: none !important;
}

ion-input.has-error {
  border-color: var(--color-danger);
  box-shadow: none !important;
}

.input-container {
  position: relative;
}

.password-toggle {
  position: absolute;
  top: 50%;
  right: 0.25rem;
  transform: translateY(-50%);
  width: var(--hb-touch-min);
  height: var(--hb-touch-min);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: transparent;
  color: var(--placeholder);
  cursor: pointer;
  z-index: 10;
  border-radius: var(--radius-md);
}

.password-toggle ion-icon {
  font-size: 1.5rem;
}

.error-text {
  margin: 0.5rem 0 0;
  color: var(--color-danger);
  font-size: 0.8125rem;
}
</style>
