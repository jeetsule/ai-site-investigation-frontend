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

        <span v-if="envLabel" class="env-badge">{{ envLabel }}</span>

        <div class="dropdown user-menu">
          <button
            class="btn user-menu-toggle"
            type="button"
            data-bs-toggle="dropdown"
            aria-expanded="false"
            aria-label="User menu"
          >
            <svg
              class="user-icon"
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M20 21a8 8 0 0 0-16 0" />
              <circle cx="12" cy="8" r="4" />
            </svg>
          </button>
          <ul class="dropdown-menu dropdown-menu-end">
            <li><span class="dropdown-item disabled">Profile</span></li>
            <li><hr class="dropdown-divider" /></li>
            <li>
              <button class="dropdown-item" type="button" @click="logout">Logout</button>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { useRouter } from "vue-router";
import { envLabel } from "@/appInfo";

defineProps<{
  title: string;
  eyebrow?: string;
  subtitle?: string;
}>();

const router = useRouter();

function logout() {
  localStorage.removeItem("userId");
  localStorage.removeItem("userEmail");
  localStorage.removeItem("name");
  localStorage.removeItem("currentReportId"); // don't resume this user's report for the next one
  router.push("/login");
}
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

.env-badge {
  display: inline-flex;
  align-items: center;
  padding: 0.45rem 0.95rem;
  border-radius: 999px;
  background: #ffc107;
  border: 1px solid #e0a800;
  color: #3d2c00;
  font-size: 0.85rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  box-shadow: 0 4px 12px rgba(255, 193, 7, 0.35);
}

.user-menu-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border-radius: 50%;
  border: 1px solid rgba(17, 46, 76, 0.14);
  background: rgba(17, 46, 76, 0.04);
}

.user-menu-toggle:hover,
.user-menu-toggle:focus {
  background: rgba(17, 46, 76, 0.08);
}

.user-menu-toggle::after {
  display: none;
}

.user-icon {
  color: #132b45;
}

.user-menu .dropdown-menu {
  min-width: 160px;
  border-radius: 0.85rem;
  box-shadow: 0 12px 32px rgba(15, 30, 50, 0.12);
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
