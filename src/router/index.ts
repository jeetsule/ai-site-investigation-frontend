import { createRouter, createWebHistory } from "vue-router";

// Lazy load pages
const LoginView = () => import("@/features/auth/views/LoginView.vue");
const DashboardView = () => import("@/features/dashboard/views/DashboardView.vue");
const NewSirView = () => import("@/features/sir/views/NewSirView.vue");
const SirWizardView = () => import("@/features/sir/views/SirWizard.vue");

const routes = [
  {
    path: "/",
    redirect: "/login",
  },
  {
    path: "/login",
    name: "login",
    component: LoginView,
  },
  {
    path: "/dashboard",
    name: "dashboard",
    component: DashboardView,
  },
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
  {
    path: "/sir-wizard",
    name: "new-sir",
    component: SirWizardView,
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

export default router;
