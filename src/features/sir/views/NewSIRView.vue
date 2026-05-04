<template>
  <AppShell
    active-key="new-sir"
    title="SIR generation form"
    eyebrow="Screen 4 of 8"
    footer-right="7 / 10"
  >
    <template #header-actions>
      <button class="btn btn-success fw-semibold" :disabled="loading" @click="submitForm">
        {{ loading ? "Generating..." : "Generate SIR →" }}
      </button>
    </template>

    <div class="card app-card mb-4">
      <div
        class="card-body d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3"
      >
        <h2 class="section-title mb-0">New site investigation report</h2>
        <div class="text-muted small">
          Complete the required fields, then generate the report summary.
        </div>
      </div>
    </div>

    <div class="row g-4">
      <div class="col-12 col-xl-8">
        <div class="card app-card mb-4">
          <div class="card-header section-header">
            <div class="step-badge">1</div>
            <span>Parcel information</span>
          </div>

          <div class="card-body">
            <div class="mb-3">
              <label class="form-label">Project name</label>
              <input
                v-model="form.projectName"
                type="text"
                class="form-control"
                placeholder="New QSR Development"
              />
            </div>

            <div class="mb-3">
              <label class="form-label">Site address *</label>
              <input
                v-model="form.siteAddress"
                type="text"
                class="form-control"
                placeholder="3478 Miller Bridge Road, Connelly Springs, NC 28666"
              />
            </div>

            <div class="row g-3">
              <div class="col-12 col-md-6">
                <label class="form-label">Parcel ID</label>
                <input
                  v-model="form.parcelId"
                  type="text"
                  class="form-control"
                  placeholder="2762754448"
                />
              </div>

              <div class="col-12 col-md-6">
                <label class="form-label">State *</label>
                <input v-model="form.stateCode" type="text" class="form-control" placeholder="NC" />
              </div>
            </div>

            <div class="row g-3 mt-1">
              <div class="col-12 col-md-6">
                <label class="form-label">City</label>
                <input
                  v-model="form.city"
                  type="text"
                  class="form-control"
                  placeholder="Connelly Springs"
                />
              </div>

              <div class="col-12 col-md-6">
                <label class="form-label">County *</label>
                <input
                  v-model="form.county"
                  type="text"
                  class="form-control"
                  placeholder="Burke County"
                />
              </div>
            </div>

            <div class="mt-3">
              <label class="form-label">Zip code</label>
              <input v-model="form.zipCode" type="text" class="form-control" placeholder="28666" />
            </div>
          </div>
        </div>

        <div class="card app-card">
          <div class="card-header section-header">
            <div class="step-badge">2</div>
            <span>Proposed development</span>
          </div>

          <div class="card-body">
            <div class="mb-3">
              <label class="form-label">Proposed use *</label>
              <input
                v-model="form.proposedUse"
                type="text"
                class="form-control"
                placeholder="Quick-service restaurant with drive-through"
              />
            </div>

            <div class="row g-3">
              <div class="col-12 col-md-6">
                <label class="form-label">Building size</label>
                <input
                  v-model="form.buildingSize"
                  type="text"
                  class="form-control"
                  placeholder="~2,800 SF"
                />
              </div>

              <div class="col-12 col-md-6">
                <label class="form-label">Construction type</label>
                <input
                  v-model="form.constructionType"
                  type="text"
                  class="form-control"
                  placeholder="New construction"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="col-12 col-xl-4">
        <div class="card app-card mb-4">
          <div class="card-header fw-semibold">OpenAI model</div>
          <div class="card-body">
            <div
              v-for="option in agentOptions"
              :key="option.value"
              class="agent-option"
              :class="{ selected: form.agentType === option.value }"
              @click="form.agentType = option.value"
            >
              <div class="d-flex align-items-start justify-content-between gap-3">
                <div>
                  <div class="fw-semibold">{{ option.label }}</div>
                  <div class="text-muted small">{{ option.description }}</div>
                </div>
                <input
                  class="form-check-input mt-1"
                  type="radio"
                  :value="option.value"
                  v-model="form.agentType"
                  @click.stop
                />
              </div>
            </div>
          </div>
        </div>

        <div class="card app-card mb-4">
          <div class="card-header fw-semibold">What gets researched</div>
          <div class="card-body">
            <div v-for="item in researchItems" :key="item.key" class="form-check mb-2">
              <input
                :id="item.key"
                v-model="form.researchSelections"
                class="form-check-input"
                type="checkbox"
                :value="item.label"
              />
              <label class="form-check-label" :for="item.key">
                {{ item.label }}
              </label>
            </div>
          </div>
        </div>

        <div v-if="errorMessage" class="alert alert-danger mb-0">
          {{ errorMessage }}
        </div>
      </div>
    </div>
  </AppShell>
</template>

<script setup lang="ts">
import { reactive, ref } from "vue";
import { useRouter } from "vue-router";
import AppShell from "@/components/layout/AppShell.vue";
import { generateSir } from "@/api/openaiService";

const router = useRouter();
const loading = ref(false);
const errorMessage = ref("");

const form = reactive({
  projectName: "",
  siteAddress: "",
  parcelId: "",
  city: "",
  county: "",
  stateCode: "",
  zipCode: "",
  proposedUse: "",
  buildingSize: "",
  constructionType: "",
  agentType: "OpenAI GPT-4o Mini",
  researchSelections: [
    "Zoning & setbacks",
    "Parking requirements",
    "Landscaping & buffers",
    "Utility providers",
    "Permit requirements",
    "Stormwater / erosion",
  ] as string[],
});

const agentOptions = [
  {
    value: "OpenAI GPT-4o Mini",
    label: "AI-Powered Agent",
    description: "Powered by OpenAI GPT-4o Mini.",
  },
  {
    value: "Claude",
    label: "Claude",
    description: "Powered by Anthropic Claude.",
  },
  {
    value: "Gemini Pro",
    label: "Gemini Pro",
    description: "Powered by Google Gemini Pro.",
  },
];

const researchItems = [
  { key: "zoning", label: "Zoning & setbacks" },
  { key: "parking", label: "Parking requirements" },
  { key: "landscaping", label: "Landscaping & buffers" },
  { key: "utility", label: "Utility providers" },
  { key: "permit", label: "Permit requirements" },
  { key: "stormwater", label: "Stormwater / erosion" },
];

function validateForm() {
  errorMessage.value = "";

  if (!form.siteAddress.trim()) {
    errorMessage.value = "Site address is required.";
    return false;
  }

  if (!form.county.trim()) {
    errorMessage.value = "County is required.";
    return false;
  }

  if (!form.stateCode.trim()) {
    errorMessage.value = "State is required.";
    return false;
  }

  if (!form.proposedUse.trim()) {
    errorMessage.value = "Proposed use is required.";
    return false;
  }

  return true;
}

function buildRequestPacket() {
  return {
    projectName: form.projectName?.trim() || "New SIR Report",
    siteAddress: form.siteAddress.trim(),
    parcelId: form.parcelId.trim(),
    city: form.city.trim(),
    county: form.county.trim(),
    stateCode: form.stateCode.trim(),
    zipCode: form.zipCode.trim(),
    proposedUse: form.proposedUse.trim(),
    buildingSize: form.buildingSize.trim(),
    constructionType: form.constructionType.trim(),
    jsonData: JSON.stringify({
      selectedModel: form.agentType,
      researchSelections: form.researchSelections,
    }),
  };
}

async function submitForm() {
  errorMessage.value = "";

  if (!validateForm()) return;

  loading.value = true;

  try {
    const payload = buildRequestPacket();
    const response = await generateSir(payload);
    const responseData = response?.data ?? response;

    let reportObject = responseData?.report;

    if (!reportObject && responseData?.answer) {
      reportObject = JSON.parse(responseData.answer);
    }

    if (!reportObject) {
      throw new Error("The generated report was empty.");
    }

    router.push({
      name: "sir-report",
      state: {
        report: reportObject,
        summarySource: {
          projectName: payload.projectName,
          siteAddress: payload.siteAddress,
          proposedUse: payload.proposedUse,
        },
      },
    });
  } catch (error: any) {
    console.error("Generate SIR error:", error);

    if (error?.response?.data?.errorMessage) {
      errorMessage.value = error.response.data.errorMessage;
    } else if (error?.message) {
      errorMessage.value = error.message;
    } else {
      errorMessage.value = "Failed to generate the Site Investigation Report.";
    }
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.app-card {
  border: 0;
  border-radius: 18px;
  box-shadow:
    0 1px 2px rgba(16, 24, 40, 0.06),
    0 2px 8px rgba(16, 24, 40, 0.05);
}

.app-card .card-header {
  background: #fff;
  border-bottom: 1px solid #edf0f3;
  border-top-left-radius: 18px;
  border-top-right-radius: 18px;
  padding: 1rem 1.25rem;
}

.section-title {
  font-size: 1.9rem;
  font-weight: 700;
}

.section-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  font-weight: 700;
}

.step-badge {
  width: 32px;
  height: 32px;
  border-radius: 999px;
  background: #1f73f1;
  color: #fff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.95rem;
  font-weight: 700;
}

.form-label {
  font-weight: 600;
  color: #425166;
}

.form-control {
  min-height: 46px;
  border-radius: 10px;
}

.form-control:focus,
.form-check-input:focus {
  box-shadow: 0 0 0 0.2rem rgba(31, 115, 241, 0.15);
  border-color: #1f73f1;
}

.form-check-input:checked {
  background-color: #1f73f1;
  border-color: #1f73f1;
}

.agent-option {
  border: 1px solid #e8edf3;
  border-radius: 12px;
  padding: 0.9rem;
  margin-bottom: 0.75rem;
  cursor: pointer;
  transition: 0.2s ease;
}

.agent-option:hover {
  background: #f8fbff;
}

.agent-option.selected {
  border-color: #1f73f1;
  background: #f4f8ff;
}

@media (max-width: 991.98px) {
  .section-title {
    font-size: 1.5rem;
  }
}
</style>
