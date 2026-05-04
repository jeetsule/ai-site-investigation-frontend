<template>
  <header class="app-header px-3 px-md-4 py-4">
    <div class="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-3">
      <div>
        <div v-if="eyebrow" class="app-header-kicker">
          {{ eyebrow }}
        </div>
        <h1 class="app-header-title mb-0">{{ title }}</h1>
        <div v-if="subtitle" class="app-header-subtitle mt-2">
          {{ subtitle }}
        </div>
      </div>

      <div class="d-flex align-items-center gap-2 flex-wrap app-header-actions">
        <slot name="actions" />
      </div>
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
  position: sticky;
  top: 0;
  z-index: 20;
  background: rgba(255, 255, 255, 0.88);
  backdrop-filter: blur(14px);
  border-bottom: 1px solid rgba(17, 46, 76, 0.08);
  box-shadow: 0 8px 24px rgba(15, 30, 50, 0.04);
}

.app-header-kicker {
  display: inline-block;
  margin-bottom: 0.45rem;
  color: #5f7390;
  font-size: 0.74rem;
  letter-spacing: 0.16em;
  font-weight: 700;
  text-transform: uppercase;
}

.app-header-title {
  font-size: 2rem;
  line-height: 1.1;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: #132b45;
}

.app-header-subtitle {
  max-width: 840px;
  color: #6b7b8d;
  font-size: 1rem;
  line-height: 1.7;
}

.app-header-actions :deep(.btn) {
  border-radius: 0.85rem;
}

@media (max-width: 991.98px) {
  .app-header {
    padding-top: 1rem !important;
    padding-bottom: 1rem !important;
  }

  .app-header-title {
    font-size: 1.55rem;
  }

  .app-header-subtitle {
    font-size: 0.95rem;
  }
}
</style>
