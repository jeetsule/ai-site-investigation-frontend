<template>
  <div class="login-page">
    <div class="container-fluid px-0">
      <div class="row g-0 min-vh-100">
        <!-- Brand / Visual Side -->
        <div class="col-lg-7 d-none d-lg-flex brand-panel">
          <div class="brand-overlay"></div>
          <div class="brand-grid"></div>

          <div class="brand-content">
            <div class="brand-top">
              <div class="brand-badge">GMC</div>
              <p class="brand-subtitle mb-0">Goodwyn Mills Cawood</p>
            </div>

            <div class="brand-copy">
              <span class="eyebrow">Building Communities</span>
              <h1 class="brand-title">
                Thoughtful design.
                <br />
                Connected teams.
                <br />
                Secure access.
              </h1>
              <p class="brand-text">
                Sign in to access your workspace, dashboards, and project tools in a secure
                environment designed for teams that build lasting impact.
              </p>
            </div>

            <div class="brand-footer">
              <div class="feature-pill">Architecture</div>
              <div class="feature-pill">Engineering</div>
              <div class="feature-pill">Planning</div>
              <div class="feature-pill">Design</div>
            </div>
          </div>
        </div>

        <!-- Form Side -->
        <div class="col-lg-5 col-12 form-panel">
          <div class="form-shell">
            <div class="login-card">
              <div class="mobile-brand d-lg-none mb-4">
                <div class="brand-badge">GMC</div>
                <div>
                  <h1 class="mobile-brand-title mb-1">Goodwyn Mills Cawood</h1>
                  <p class="mobile-brand-text mb-0">Secure sign in</p>
                </div>
              </div>

              <div class="mb-4">
                <h2 class="form-title">Welcome back</h2>
                <p class="form-subtitle mb-0">
                  Enter your credentials to continue to your dashboard.
                </p>
              </div>

              <form @submit.prevent="handleLogin">
                <div class="mb-3">
                  <label for="email" class="form-label custom-label">Email address</label>
                  <div class="input-wrap">
                    <span class="input-icon">
                      <i class="bi bi-envelope"></i>
                    </span>
                    <input
                      id="email"
                      v-model="form.email"
                      type="email"
                      class="form-control custom-input"
                      placeholder="name@example.com"
                      required
                    />
                  </div>
                </div>

                <div class="mb-3">
                  <label for="password" class="form-label custom-label">Password</label>
                  <div class="input-wrap">
                    <span class="input-icon">
                      <i class="bi bi-lock"></i>
                    </span>
                    <input
                      id="password"
                      v-model="form.password"
                      type="password"
                      class="form-control custom-input"
                      placeholder="Enter your password"
                      required
                    />
                  </div>
                </div>

                <div class="d-flex justify-content-between align-items-center mb-4 form-meta">
                  <div class="form-check">
                    <input
                      id="rememberMe"
                      v-model="form.rememberMe"
                      class="form-check-input"
                      type="checkbox"
                    />
                    <label class="form-check-label" for="rememberMe"> Remember me </label>
                  </div>

                  <a href="#" class="link-action">Forgot password?</a>
                </div>

                <div v-if="errorMessage" class="alert custom-alert py-2 px-3 mb-3" role="alert">
                  {{ errorMessage }}
                </div>

                <button
                  type="submit"
                  class="btn btn-primary custom-submit w-100"
                  :disabled="loading"
                >
                  <span
                    v-if="loading"
                    class="spinner-border spinner-border-sm me-2"
                    aria-hidden="true"
                  ></span>
                  {{ loading ? "Signing in..." : "Sign In" }}
                </button>
              </form>

              <div class="divider my-4">
                <span>Secure access portal</span>
              </div>

              <div class="text-center">
                <small class="footer-text">
                  Need access?
                  <a href="#" class="link-action">Contact your administrator</a>
                </small>
                <div class="footer-text mt-2" style="font-size: 12px; opacity: 0.75">Version {{ appVersion }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from "vue";
import { useRouter } from "vue-router";
import { authenticateUser } from "@/api/authService";
import { appVersion } from "@/appInfo";

const router = useRouter();
const loading = ref(false);
const errorMessage = ref("");

const form = reactive({
  email: "",
  password: "",
  rememberMe: false,
});

async function handleLogin() {
  errorMessage.value = "";
  loading.value = true;

  try {
    await authenticateUser(form.email, form.password);
    await router.push("/dashboard");
  } catch (error) {
    if (error instanceof Error) {
      errorMessage.value = `Invalid email or password. ${error.message}`;
    } else {
      errorMessage.value = "Invalid email or password.";
    }
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  background:
    radial-gradient(circle at top left, rgba(12, 34, 64, 0.08), transparent 30%),
    linear-gradient(135deg, #f5f7fa 0%, #eef2f5 100%);
  overflow-x: hidden;
}

/* LEFT PANEL */
.brand-panel {
  position: relative;
  min-height: 100vh;
  padding: 3rem;
  background:
    linear-gradient(135deg, rgba(10, 32, 61, 0.96), rgba(18, 54, 93, 0.92)),
    url("https://images.unsplash.com/photo-1511818966892-d7d671e672a2?auto=format&fit=crop&w=1400&q=80")
      center/cover no-repeat;
  color: #ffffff;
  overflow: hidden;
}

.brand-overlay {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(180deg, rgba(7, 20, 39, 0.2), rgba(7, 20, 39, 0.55)),
    radial-gradient(circle at 20% 20%, rgba(255, 255, 255, 0.08), transparent 25%);
  z-index: 1;
}

.brand-grid {
  position: absolute;
  inset: 0;
  z-index: 2;
  opacity: 0.14;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.2) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.2) 1px, transparent 1px);
  background-size: 48px 48px;
  mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.95), rgba(0, 0, 0, 0.3));
}

.brand-content {
  position: relative;
  z-index: 3;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
  max-width: 560px;
}

.brand-top {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.brand-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: fit-content;
  min-width: 82px;
  height: 42px;
  padding: 0 1rem;
  border: 1px solid rgba(255, 255, 255, 0.22);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(8px);
  font-weight: 700;
  letter-spacing: 0.14em;
}

.brand-subtitle {
  color: rgba(255, 255, 255, 0.82);
  font-size: 0.98rem;
  letter-spacing: 0.03em;
}

.brand-copy {
  margin-top: auto;
  margin-bottom: auto;
}

.eyebrow {
  display: inline-block;
  margin-bottom: 1rem;
  color: #d9e7f7;
  font-size: 0.82rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.brand-title {
  font-size: clamp(2.4rem, 3.4vw, 4.25rem);
  line-height: 1.06;
  font-weight: 700;
  letter-spacing: -0.03em;
  margin-bottom: 1.5rem;
}

.brand-text {
  max-width: 500px;
  font-size: 1.05rem;
  line-height: 1.8;
  color: rgba(255, 255, 255, 0.82);
}

.brand-footer {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.feature-pill {
  padding: 0.7rem 1rem;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.18);
  color: #ffffff;
  font-size: 0.92rem;
  font-weight: 500;
  backdrop-filter: blur(8px);
}

/* RIGHT PANEL */
.form-panel {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: 2rem;
}

.form-shell {
  width: 100%;
  max-width: 520px;
}

.login-card {
  background: rgba(255, 255, 255, 0.82);
  backdrop-filter: blur(18px);
  border: 1px solid rgba(11, 42, 74, 0.08);
  border-radius: 1.5rem;
  box-shadow:
    0 20px 60px rgba(15, 30, 50, 0.12),
    0 8px 24px rgba(15, 30, 50, 0.05);
  padding: 2.25rem;
}

.mobile-brand {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.mobile-brand-title {
  font-size: 1.05rem;
  font-weight: 700;
  color: #16314f;
}

.mobile-brand-text {
  font-size: 0.92rem;
  color: #66758a;
}

.form-title {
  color: #132b45;
  font-size: 2rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  margin-bottom: 0.5rem;
}

.form-subtitle {
  color: #6c7a89;
  font-size: 0.98rem;
  line-height: 1.7;
}

.custom-label {
  font-size: 0.92rem;
  font-weight: 600;
  color: #31465f;
  margin-bottom: 0.55rem;
}

.input-wrap {
  position: relative;
}

.input-icon {
  position: absolute;
  top: 50%;
  left: 1rem;
  transform: translateY(-50%);
  color: #7b8a9c;
  font-size: 1rem;
  z-index: 2;
}

.custom-input {
  height: 58px;
  padding-left: 2.9rem;
  border-radius: 0.95rem;
  border: 1px solid #d8e0e8;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: none;
  transition: all 0.2s ease;
}

.custom-input:focus {
  border-color: #1d4f82;
  box-shadow: 0 0 0 0.22rem rgba(29, 79, 130, 0.12);
  background: #ffffff;
}

.form-meta {
  font-size: 0.92rem;
}

.form-check-input:checked {
  background-color: #1d4f82;
  border-color: #1d4f82;
}

.link-action {
  color: #1d4f82;
  text-decoration: none;
  font-weight: 600;
}

.link-action:hover {
  color: #143a61;
  text-decoration: underline;
}

.custom-alert {
  border-radius: 0.9rem;
  border: 1px solid rgba(181, 58, 58, 0.15);
  background: #fff3f3;
  color: #8f2e2e;
  font-size: 0.92rem;
}

.custom-submit {
  height: 58px;
  border: none;
  border-radius: 0.95rem;
  background: linear-gradient(135deg, #123a63 0%, #1d4f82 100%);
  box-shadow: 0 10px 24px rgba(18, 58, 99, 0.24);
  font-size: 1rem;
  font-weight: 600;
  letter-spacing: 0.01em;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease;
}

.custom-submit:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 14px 28px rgba(18, 58, 99, 0.28);
}

.custom-submit:disabled {
  opacity: 0.88;
}

.divider {
  position: relative;
  text-align: center;
}

.divider::before {
  content: "";
  position: absolute;
  inset: 50% 0 auto 0;
  border-top: 1px solid #e1e7ee;
  z-index: 0;
}

.divider span {
  position: relative;
  z-index: 1;
  display: inline-block;
  padding: 0 0.9rem;
  background: rgba(255, 255, 255, 0.82);
  color: #7a8795;
  font-size: 0.82rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.footer-text {
  color: #708091;
  font-size: 0.92rem;
}

/* RESPONSIVE */
@media (max-width: 991.98px) {
  .form-panel {
    padding: 1rem;
    min-height: 100vh;
  }

  .login-card {
    padding: 1.5rem;
    border-radius: 1.25rem;
  }

  .form-title {
    font-size: 1.7rem;
  }
}

@media (max-width: 575.98px) {
  .login-card {
    padding: 1.25rem;
  }

  .custom-input,
  .custom-submit {
    height: 54px;
  }
}
</style>
