<template>
  <aside :class="['app-sidebar', collapsed ? 'sidebar-collapsed' : 'sidebar-expanded']">
    <div class="sidebar-top d-flex align-items-center justify-content-between">
      <div v-if="!collapsed" class="sidebar-brand">SIR Platform</div>

      <button class="btn btn-sm btn-outline-light sidebar-toggle" @click="$emit('toggle')">
        <span v-if="collapsed">☰</span>
        <span v-else>✕</span>
      </button>
    </div>

    <nav class="nav flex-column sidebar-nav">
      <button
        class="nav-link-custom"
        :class="{ active: activeKey === 'dashboard' }"
        type="button"
        @click="go('/dashboard')"
      >
        <span class="nav-icon">📊</span>
        <span v-if="!collapsed">Dashboard</span>
      </button>

      <button
        class="nav-link-custom"
        :class="{ active: activeKey === 'new-sir' }"
        type="button"
        @click="go('/sir/new')"
      >
        <span class="nav-icon">➕</span>
        <span v-if="!collapsed">New SIR</span>
      </button>

      <button class="nav-link-custom" type="button">
        <span class="nav-icon">👤</span>
        <span v-if="!collapsed">Users</span>
      </button>

      <button class="nav-link-custom" type="button">
        <span class="nav-icon">⚙️</span>
        <span v-if="!collapsed">Settings</span>
      </button>
    </nav>

    <div v-if="!collapsed" class="sidebar-footer-note mt-auto">Secure access portal</div>
  </aside>
</template>

<script setup lang="ts">
import { useRouter } from "vue-router";

defineProps<{
  collapsed: boolean;
  activeKey: string;
}>();

defineEmits<{
  (e: "toggle"): void;
}>();

const router = useRouter();

function go(path: string) {
  router.push(path);
}
</script>

<style scoped>
.app-sidebar {
  background: linear-gradient(180deg, #1f73f1 0%, #185dca 100%);
  color: #fff;
  transition: width 0.25s ease;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.sidebar-expanded {
  width: 232px;
}

.sidebar-collapsed {
  width: 84px;
}

.sidebar-top {
  padding: 1rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.16);
}

.sidebar-brand {
  font-weight: 700;
  font-size: 1.8rem;
}

.sidebar-toggle {
  border-color: rgba(255, 255, 255, 0.45);
  color: #fff;
}

.sidebar-toggle:hover {
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
}

.sidebar-nav {
  padding: 1rem 0.5rem;
  gap: 0.35rem;
}

.nav-link-custom {
  border: 0;
  background: transparent;
  color: rgba(255, 255, 255, 0.9);
  text-align: left;
  padding: 0.95rem 0.9rem;
  border-radius: 14px;
  display: flex;
  align-items: center;
  gap: 0.8rem;
  width: 100%;
  font-size: 1rem;
}

.nav-link-custom:hover {
  background: rgba(255, 255, 255, 0.1);
}

.nav-link-custom.active {
  background: rgba(255, 255, 255, 0.18);
  font-weight: 700;
}

.nav-icon {
  width: 18px;
  display: inline-flex;
  justify-content: center;
}

.sidebar-footer-note {
  padding: 1rem;
  font-size: 0.92rem;
  color: rgba(255, 255, 255, 0.85);
}
</style>
