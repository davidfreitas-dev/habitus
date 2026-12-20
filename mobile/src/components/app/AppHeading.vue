<template>
  <h1>{{ title }}</h1>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    title?: string;
  }>(),
  {
    title: 'Heading',
  }
);
</script>

<style scoped>
h1 {
  color: var(--color-text-primary);
  font-weight: 800;
  font-size: 1.375rem;
  line-height: 1.25;
  letter-spacing: -0.02em;
  margin: 0;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
