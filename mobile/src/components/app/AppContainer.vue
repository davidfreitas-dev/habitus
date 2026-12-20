<template>
  <div id="container" class="ion-padding-horizontal ion-padding-bottom">
    <slot />
  </div>
</template>

<script setup lang="ts">
</script>

<style scoped>
#container {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 600px;
  margin: 0 auto;
}

@media (min-width: 768px) {
  #container {
    max-width: 900px;
  }
}
</style>
