<template>
  <footer class="app-footer px-3 px-md-4 py-3">
    <div class="footer-inner d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2">
      <div class="footer-left-wrap">
        <div class="footer-kicker">GMC · Site / Civil</div>
        <div class="footer-left">{{ leftText }}</div>
      </div>

      <div class="footer-right-wrap text-md-end">
        <div class="footer-right">{{ rightText }}</div>
        <div class="footer-credit">Created by Rhea Solutions · Version {{ appVersion }}</div>
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
import { appVersion } from "@/appInfo";

withDefaults(
  defineProps<{
    leftText?: string;
    rightText?: string;
  }>(),
  {
    leftText: "AI Site Investigation Report Platform",
    rightText: "© 2026 Goodwyn Mills Cawood. All rights reserved.",
  },
);
</script>

<style scoped>
.app-footer {
  position: relative;
  background: linear-gradient(135deg, #102e4d 0%, #173f69 100%);
  color: rgba(255, 255, 255, 0.92);
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.app-footer::before {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, rgba(255, 255, 255, 0.06), transparent 30%, transparent 70%, rgba(255, 255, 255, 0.04));
  pointer-events: none;
}

.footer-inner {
  position: relative;
  z-index: 1;
}

.footer-kicker {
  font-size: 0.72rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: rgba(217, 231, 247, 0.78);
  margin-bottom: 0.2rem;
  font-weight: 700;
}

.footer-left,
.footer-right {
  font-size: 0.9rem;
  font-weight: 500;
}

.footer-right {
  color: rgba(255, 255, 255, 0.8);
}

.footer-credit {
  font-size: 0.78rem;
  font-style: italic;
  color: rgba(255, 255, 255, 0.6);
  margin-top: 0.15rem;
}
</style>
