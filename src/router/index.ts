import { createRouter, createWebHistory } from "vue-router";

// Lazy load pages
const LoginView      = () => import("@/features/auth/views/LoginView.vue");
const DashboardView  = () => import("@/features/dashboard/views/DashboardView.vue");
const NewSirView     = () => import("@/features/sir/views/NewSIRView.vue");
const SirWizardView  = () => import("@/features/sir/views/SirWizard.vue");

// GIS Portals admin
const GisPortalListView = () => import("@/features/gis-portals/views/GisPortalListView.vue");
const GisPortalFormView = () => import("@/features/gis-portals/views/GisPortalFormView.vue");

// Analytics
const AiPerformanceDashboard = () => import("@/features/analytics/views/AiPerformanceDashboard.vue");

const routes = [
  { path: "/", redirect: "/login" },
  { path: "/login",     name: "login",     component: LoginView },
  { path: "/dashboard", name: "dashboard", component: DashboardView },
  /*
  {
    path: "/sir/new",
    name: "new-sir",
    component: NewSirView,
  },*/
  {
    path: "/sir-report",
    name: "sir-report",
    component: () => import("../features/sir/views/SirReportView.vue"),
  },
  { path: "/sir-wizard", name: "new-sir", component: SirWizardView },

  // ── GIS Portals ──────────────────────────────────────────────────────────
  { path: "/gis-portals",          name: "gis-portals",      component: GisPortalListView },
  { path: "/gis-portals/add",      name: "gis-portals-add",  component: GisPortalFormView },
  { path: "/gis-portals/edit/:id", name: "gis-portals-edit", component: GisPortalFormView },

  // ── Analytics ─────────────────────────────────────────────────────────────
  { path: "/analytics", name: "analytics", component: AiPerformanceDashboard },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

export default router;
