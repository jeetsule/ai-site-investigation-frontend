<template>
  <div class="app-shell">
    <div class="shell-gradient"></div>
    <div class="shell-grid d-none d-xl-block"></div>

    <div class="d-flex min-vh-100 shell-layout">
      <AppSidebar :collapsed="sidebarCollapsed" :active-key="activeKey" @toggle="toggleSidebar" />

      <div class="flex-grow-1 d-flex flex-column main-shell">
        <AppHeader :title="title" :eyebrow="eyebrow" :subtitle="subtitle">
          <template #actions>
            <slot name="header-actions" />
          </template>
        </AppHeader>

        <main class="flex-grow-1 shell-main px-3 px-md-4 pb-4 pt-4">
          <div class="content-frame">
            <slot />
          </div>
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
    footerLeft: "AI Site Investigation Report · Confidential Workspace",
    footerRight: "GMC Site / Civil Department",
  },
);

const sidebarCollapsed = ref(false);

function toggleSidebar() {
  sidebarCollapsed.value = !sidebarCollapsed.value;
}
</script>

<style scoped>
.app-shell {
  position: relative;
  min-height: 100vh;
  background:
    radial-gradient(circle at top left, rgba(12, 34, 64, 0.08), transparent 28%),
    linear-gradient(135deg, #f5f7fa 0%, #eef2f5 100%);
  overflow: hidden;
}

.shell-gradient {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(circle at 85% 15%, rgba(29, 79, 130, 0.08), transparent 22%);
}

.shell-grid {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0.15;
  background-image:
    linear-gradient(rgba(19, 43, 69, 0.08) 1px, transparent 1px),
    linear-gradient(90deg, rgba(19, 43, 69, 0.08) 1px, transparent 1px);
  background-size: 44px 44px;
  mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.5), transparent 72%);
}

.shell-layout {
  position: relative;
  z-index: 1;
}

.main-shell {
  min-width: 0;
}

.shell-main {
  position: relative;
}

.content-frame {
  min-height: 100%;
}
</style>
