// Build-time app info, set per environment.
//   VITE_APP_VERSION  set by tools/deploy.ps1 from -Tag (e.g. v1.0.0.1), else the commit; "dev" locally
//   VITE_ENV_LABEL    badge in the header: "UAT Site" (.env.testing), "Local" (.env.development); none in production
export const appVersion: string = import.meta.env.VITE_APP_VERSION || "dev";
export const envLabel: string = import.meta.env.VITE_ENV_LABEL || "";
