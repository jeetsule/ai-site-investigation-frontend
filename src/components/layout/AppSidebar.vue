<template>
  <aside :class="['app-sidebar', collapsed ? 'sidebar-collapsed' : 'sidebar-expanded']">
    <div class="sidebar-overlay"></div>
    <div class="sidebar-grid"></div>

    <div class="sidebar-top">
      <div class="d-flex align-items-center justify-content-between gap-2">
        <div v-if="!collapsed" class="sidebar-brand-wrap">
          <div class="sidebar-brand-badge">GMC</div>
          <div class="sidebar-brand">SIR Platform</div>
        </div>

        <button
          class="btn btn-sm sidebar-toggle"
          @click="$emit('toggle')"
          :aria-label="collapsed ? 'Expand sidebar' : 'Collapse sidebar'"
        >
          <span v-if="collapsed">»</span>
          <span v-else>«</span>
        </button>
      </div>

      <div v-if="!collapsed" class="sidebar-brand-subtitle">
        AI Powered Site Investigation Platform
      </div>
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
        @click="go('/sir-wizard')"
      >
        <span class="nav-icon">📝</span>
        <span v-if="!collapsed">New SIR</span>
      </button>

      <!-- GIS Portals admin -->
      <button
        class="nav-link-custom"
        :class="{ active: activeKey === 'gis-portals' }"
        type="button"
        @click="go('/gis-portals')"
      >
        <span class="nav-icon">🗺️</span>
        <span v-if="!collapsed">GIS Portals</span>
      </button>

      <button class="nav-link-custom" type="button">
        <svg
          class="nav-icon"
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
        <span v-if="!collapsed">Users</span>
      </button>

      <!-- Settings with Analytics sub-menu -->
      <div class="nav-group">
        <button
          class="nav-link-custom"
          :class="{ active: activeKey === 'settings' || activeKey === 'analytics' }"
          type="button"
          @click="toggleSettings"
        >
          <span class="nav-icon">⚙️</span>
          <span v-if="!collapsed">Settings</span>
          <span v-if="!collapsed" class="nav-chevron" :class="{ rotated: settingsOpen }">›</span>
        </button>

        <!-- Sub-menu -->
        <div v-if="settingsOpen && !collapsed" class="nav-submenu">
          <button
            class="nav-link-custom nav-link-sub"
            :class="{ active: activeKey === 'analytics' }"
            type="button"
            @click="go('/analytics')"
          >
            <span class="nav-icon">🤖</span>
            <span>Analytics</span>
          </button>
        </div>
      </div>
    </nav>

    <div v-if="!collapsed" class="sidebar-footer-note mt-auto">
      <div class="sidebar-footer-kicker">Secure workspace</div>
      <div>Built for GMC Site / Civil teams</div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";

const props = defineProps<{
  collapsed: boolean;
  activeKey: string;
}>();

defineEmits<{
  (e: "toggle"): void;
}>();

const router = useRouter();
const settingsOpen = ref(
  props.activeKey === 'analytics' || props.activeKey === 'settings'
);

function go(path: string) {
  router.push(path);
}

function toggleSettings() {
  settingsOpen.value = !settingsOpen.value;
}
</script>

<style scoped>
.app-sidebar {
  position: relative;
  background: linear-gradient(180deg, rgba(10, 32, 61, 0.98), rgba(18, 54, 93, 0.96));
  color: #fff;
  transition: width 0.25s ease;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 12px 0 30px rgba(12, 24, 40, 0.16);
}

.sidebar-overlay {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at top left, rgba(255, 255, 255, 0.08), transparent 24%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.03), transparent 40%);
  pointer-events: none;
}

.sidebar-grid {
  position: absolute;
  inset: 0;
  opacity: 0.12;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.2) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.2) 1px, transparent 1px);
  background-size: 36px 36px;
  mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.85), rgba(0, 0, 0, 0.15));
  pointer-events: none;
}

.sidebar-expanded { width: 280px; }
.sidebar-collapsed { width: 88px; }

.sidebar-top,
.sidebar-nav,
.sidebar-footer-note { position: relative; z-index: 1; }

.sidebar-top {
  padding: 1.25rem 1rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12);
}

.sidebar-brand-wrap { display: flex; align-items: center; gap: 0.65rem; min-width: 0; }

.sidebar-brand-badge {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px; height: 36px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  background: rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(8px);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.06em;
}

.sidebar-brand {
  font-weight: 700;
  font-size: 1.05rem;
  line-height: 1.2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sidebar-brand-subtitle {
  margin-top: 0.6rem;
  font-size: 0.68rem;
  line-height: 1.35;
  letter-spacing: 0.01em;
  color: #ffa552;
}

.sidebar-toggle {
  min-width: 38px; min-height: 38px;
  border-radius: 0.8rem;
  border: 1px solid rgba(255, 255, 255, 0.2);
  color: #fff;
  background: rgba(255, 255, 255, 0.06);
  font-size: 1.1rem;
  font-weight: 700;
  line-height: 1;
}

.sidebar-toggle:hover { background: rgba(255, 255, 255, 0.12); color: #fff; }

.sidebar-nav { padding: 1rem 0.75rem; gap: 0.45rem; }

.nav-link-custom {
  border: 0;
  background: transparent;
  color: rgba(255, 255, 255, 0.9);
  text-align: left;
  padding: 0.95rem 1rem;
  border-radius: 16px;
  display: flex;
  align-items: center;
  gap: 0.85rem;
  width: 100%;
  font-size: 0.98rem;
  font-weight: 500;
  transition: background 0.2s ease, transform 0.2s ease;
}

.nav-link-custom:hover { background: rgba(255, 255, 255, 0.1); transform: translateX(2px); }

.nav-link-custom.active {
  background: rgba(255, 255, 255, 0.16);
  font-weight: 700;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
}

.nav-icon {
  width: 20px;
  display: inline-flex;
  justify-content: center;
  font-size: 1rem;
}

.nav-chevron {
  margin-left: auto;
  font-size: 1.1rem;
  transition: transform 0.2s ease;
  opacity: 0.7;
}

.nav-chevron.rotated { transform: rotate(90deg); }

.nav-group { display: flex; flex-direction: column; }

.nav-submenu {
  padding-left: 16px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.nav-link-sub {
  padding: 0.65rem 1rem;
  font-size: 0.9rem;
  border-radius: 12px;
}

.sidebar-footer-note {
  margin: 0.75rem;
  padding: 1rem;
  border-radius: 1rem;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: rgba(255, 255, 255, 0.86);
  font-size: 0.9rem;
  line-height: 1.5;
}

.sidebar-footer-kicker {
  font-size: 0.72rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: rgba(217, 231, 247, 0.76);
  font-weight: 700;
  margin-bottom: 0.35rem;
}
</style>
