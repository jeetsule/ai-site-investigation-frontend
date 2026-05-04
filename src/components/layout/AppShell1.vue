<template>
  <div class="app-shell">
    <div class="d-flex min-vh-100">
      <AppSidebar :collapsed="sidebarCollapsed" :active-key="activeKey" @toggle="toggleSidebar" />

      <div class="flex-grow-1 d-flex flex-column main-shell">
        <AppHeader :title="title" :eyebrow="eyebrow" :subtitle="subtitle">
          <template #actions>
            <slot name="header-actions" />
          </template>
        </AppHeader>

        <main class="flex-grow-1 px-3 px-md-4 pb-4 pt-4">
          <slot />
        </main>

        <AppFooter :left-text="footerLeft" :right-text="footerRight" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import AppSidebar from "./AppSidebar.vue";
import AppHeader from "./AppHeader.vue";
import AppFooter from "./AppFooter.vue";

withDefaults(
  defineProps<{
    activeKey: string;
    title: string;
    eyebrow?: string;
    subtitle?: string;
    footerLeft?: string;
    footerRight?: string;
  }>(),
  {
    footerLeft: "SIR PLATFORM · CONFIDENTIAL",
    footerRight: "6 / 10",
  },
);

const sidebarCollapsed = ref(false);

function toggleSidebar() {
  sidebarCollapsed.value = !sidebarCollapsed.value;
}
</script>

<style scoped>
.app-shell {
  min-height: 100vh;
  background: #f8f9fa;
}

.main-shell {
  min-width: 0;
}
</style>
