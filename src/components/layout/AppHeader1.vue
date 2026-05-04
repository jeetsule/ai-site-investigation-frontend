<template>
  <header class="app-header px-3 px-md-4 py-3 d-flex align-items-center justify-content-between">
    <div>
      <div v-if="eyebrow" class="small text-uppercase app-header-kicker">
        {{ eyebrow }}
      </div>
      <h1 class="app-header-title mb-0">{{ title }}</h1>
      <div v-if="subtitle" class="app-header-subtitle mt-1">
        {{ subtitle }}
      </div>
    </div>

    <div class="d-flex align-items-center gap-2 flex-wrap">
      <slot name="actions" />
    </div>
  </header>
</template>

<script setup lang="ts">
defineProps<{
  title: string;
  eyebrow?: string;
  subtitle?: string;
}>();
</script>

<style scoped>
.app-header {
  background: white;
  border-bottom: 1px solid #e9ecef;
}

.app-header-kicker {
  color: #6c757d;
  letter-spacing: 0.08em;
  font-weight: 600;
}

.app-header-title {
  font-size: 2rem;
  font-weight: 700;
  color: #212529;
}

.app-header-subtitle {
  color: #5f6e82;
  font-size: 1rem;
}

@media (max-width: 991.98px) {
  .app-header-title {
    font-size: 1.5rem;
  }
}
</style>
