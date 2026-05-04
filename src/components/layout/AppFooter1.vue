<template>
  <footer class="app-footer px-3 px-md-4 py-3 d-flex justify-content-between align-items-center">
    <div>{{ leftText }}</div>
    <div>{{ rightText }}</div>
  </footer>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    leftText?: string;
    rightText?: string;
  }>(),
  {
    leftText: "Site Investigation Report (SIR) Platform",
    rightText: "© 2024 SIR Platform, Inc. All rights reserved.",
  },
);
</script>

<style scoped>
.app-footer {
  background: linear-gradient(180deg, #1f73f1 0%, #185dca 100%);
  color: white;
  font-size: 0.85rem;
  font-weight: 500;
}
</style>
