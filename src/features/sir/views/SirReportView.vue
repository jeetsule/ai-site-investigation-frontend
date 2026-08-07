<template>
  <AppShell
    active-key="report-summary"
    title="Site Investigation Report"
    :subtitle="summary.address"
    footer-right="8 / 10"
  >
    <template #header-actions>
      <button class="btn btn-primary" :disabled="isBusy" @click="saveReport">
        {{ saving ? "Saving..." : "Save Report" }}
      </button>

      <button class="btn btn-primary" :disabled="isBusy" @click="downloadPdf">
        {{ downloading ? "Preparing..." : "Download PDF" }}
      </button>
      <div class="small text-muted">
        saving: {{ saving }} | downloading: {{ downloading }} | isBusy: {{ isBusy }}
      </div>
    </template>

    <div v-if="!report" class="card app-card">
      <div class="card-body text-center py-5">
        <h2 class="mb-3">No report available</h2>
        <p class="text-muted mb-4">Generate a Site Investigation Report first.</p>
        <button class="btn btn-primary" @click="goNewSir">Go to New SIR</button>
      </div>
    </div>

    <template v-else>
      <div v-if="saveSuccess" class="alert alert-success mb-4">Report saved successfully!</div>

      <div v-if="errorMessage" class="alert alert-danger mb-4">
        {{ errorMessage }}
      </div>

      <div class="row g-3 mb-4">
        <div class="col-12 col-md-6 col-xl-3">
          <div class="summary-card summary-risk">
            <div class="summary-label">Overall Risk</div>
            <div class="summary-value">{{ summary.risk }}</div>
          </div>
        </div>

        <div class="col-12 col-md-6 col-xl-3">
          <div class="summary-card">
            <div class="summary-label">Key Approvals</div>
            <div class="summary-value small-value">
              {{ summary.approvals }}
            </div>
          </div>
        </div>

        <div class="col-12 col-md-6 col-xl-3">
          <div class="summary-card summary-warning">
            <div class="summary-label">Needs Verification</div>
            <div class="summary-value">{{ summary.needsVerificationCount }}</div>
          </div>
        </div>

        <div class="col-12 col-md-6 col-xl-3">
          <div class="summary-card">
            <div class="summary-label">Action Needed</div>
            <div class="summary-value small-value">
              {{ summary.actionNeeded }}
            </div>
          </div>
        </div>
      </div>

      <div class="card app-card mb-4">
        <div class="card-header fw-bold">Executive Summary</div>
        <div class="card-body">
          <ul class="summary-list mb-0">
            <li v-for="(item, index) in summary.keyFindings" :key="index">
              {{ item }}
            </li>
          </ul>
        </div>
      </div>

      <div class="accordion" id="sirReportAccordion">
        <div
          v-for="(section, index) in displaySections"
          :key="section.key"
          class="accordion-item report-accordion-item mb-3"
        >
          <h2 class="accordion-header" :id="`heading-${section.key}`">
            <button
              class="accordion-button"
              :class="{ collapsed: index !== 0 }"
              type="button"
              data-bs-toggle="collapse"
              :data-bs-target="`#collapse-${section.key}`"
              :aria-expanded="index === 0 ? 'true' : 'false'"
              :aria-controls="`collapse-${section.key}`"
            >
              {{ section.title }}
            </button>
          </h2>

          <div
            :id="`collapse-${section.key}`"
            class="accordion-collapse collapse"
            :class="{ show: index === 0 }"
            :aria-labelledby="`heading-${section.key}`"
            data-bs-parent="#sirReportAccordion"
          >
            <div class="accordion-body">
              <div class="table-responsive">
                <table class="table section-table mb-0">
                  <tbody>
                    <template v-for="row in section.rows" :key="row.label">
                      <tr>
                        <th class="field-label">{{ row.label }}</th>
                        <td>
                          <template v-if="Array.isArray(row.value)">
                            <ul class="mb-0 ps-3">
                              <li v-for="(item, idx) in row.value" :key="idx">
                                {{ item }}
                              </li>
                            </ul>
                          </template>

                          <template v-else-if="typeof row.value === 'object' && row.value !== null">
                            <div class="nested-grid">
                              <div
                                v-for="(nestedValue, nestedKey) in row.value"
                                :key="nestedKey"
                                class="nested-item"
                              >
                                <div class="nested-label">{{ formatLabel(String(nestedKey)) }}</div>
                                <div
                                  class="nested-value"
                                  :class="{ 'warning-text': isNeedsVerification(nestedValue) }"
                                >
                                  {{ renderValue(nestedValue) }}
                                </div>
                              </div>
                            </div>
                          </template>

                          <template v-else>
                            <span :class="{ 'warning-text': isNeedsVerification(row.value) }">
                              {{ renderValue(row.value) }}
                            </span>
                          </template>
                        </td>
                      </tr>
                    </template>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </AppShell>
</template>

<script setup lang="ts">
import { computed, ref, nextTick } from "vue";
import { useRouter } from "vue-router";
import AppShell from "@/components/layout/AppShell.vue";
import { saveGeneratedSir, generatePdf, downloadPdf as downloadPdfApi } from "@/api/openaiService";

const router = useRouter();
const saving = ref(false);
const downloading = ref(false);
const saveSuccess = ref(false);
const errorMessage = ref("");
const isBusy = computed(() => saving.value || downloading.value);

const state = window.history.state || {};
const report = state?.report || null;
const summarySource = state?.summarySource || {};

function goNewSir() {
  router.push({ path: "/sir/new" });
}

async function downloadPdf() {
  try {
    downloading.value = true;
    errorMessage.value = "";
    await nextTick();

    const reportId = localStorage.getItem("currentReportId");

    if (!reportId) {
      errorMessage.value = "No saved report found. Save the report first.";
      return;
    }

    // Step 1: generate PDF and save to blob
    await generatePdf(reportId);

    // Step 2: download the saved PDF through your API
    const response = await downloadPdfApi(reportId);

    const blob = new Blob([response.data], { type: "application/pdf" });
    const url = window.URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `sir-report-${reportId}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    window.URL.revokeObjectURL(url);
  } catch (error: any) {
    console.error("Download PDF error:", error);
    errorMessage.value =
      error?.response?.data?.message || error?.message || "Failed to generate or download PDF.";
  } finally {
    downloading.value = false;
  }
}

function extractCity(address?: string): string {
  if (!address) return "";
  const parts = address.split(",");
  return parts.length > 1 ? (parts[1]?.trim() ?? "") : "";
}

function extractState(address?: string): string {
  if (!address) return "";
  const parts = address.split(",");
  const stateZip = parts.length > 2 ? (parts[2]?.trim() ?? "") : "";
  return stateZip.split(" ")[0] || "";
}

function extractZip(address?: string): string {
  if (!address) return "";
  const parts = address.split(",");
  const stateZip = parts.length > 2 ? (parts[2]?.trim() ?? "") : "";
  return stateZip.split(" ")[1] || "";
}

function extractCounty(text?: string): string {
  if (!text) return "";
  const match = text.match(/\((.*?)\)/);
  return match?.[1] ?? "";
}

const reportId = ref<string | null>(null);

const saveReport = async () => {
  saving.value = true;
  errorMessage.value = "";
  saveSuccess.value = false;

  await nextTick();

  try {
    const userId = localStorage.getItem("userId");
    const sirData = report?.siteInvestigationReport || {};

    const payload = {
      userId,
      projectName: report?.projectName || "",
      siteAddress: sirData.siteAddress || "",
      parcelId: sirData.parcelId || "",
      city: extractCity(sirData.siteAddress),
      county: extractCounty(report?.cityCountyState),
      stateCode: extractState(sirData.siteAddress),
      zipCode: extractZip(sirData.siteAddress),
      proposedUse: report?.proposedUse || "",
      buildingSize: report?.buildingSize || "",
      constructionType: report?.constructionType || "",
      jsonData: report ? JSON.stringify(report) : "{}",
    };

    alert(JSON.stringify(payload));

    const response = await saveGeneratedSir(payload);

    //console.log("Saved:", response.data);

    const savedReportId = response?.data?.sirReportId;

    if (!savedReportId) {
      throw new Error("Report saved but sirReportId was not returned.");
    }

    reportId.value = savedReportId;
    localStorage.setItem("currentReportId", savedReportId);

    saveSuccess.value = true;
  } catch (error: any) {
    console.error(error);
    errorMessage.value =
      error?.response?.data?.message || error?.message || "Failed to save report.";
  } finally {
    saving.value = false;
  }
};

function isNeedsVerification(value: any) {
  return typeof value === "string" && value.toLowerCase().includes("needs verification");
}

function renderValue(value: any) {
  if (value === null || value === undefined || value === "") return "—";
  return value;
}

function formatLabel(value: string) {
  return value
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (s) => s.toUpperCase())
    .trim();
}

const sir = computed(() => report?.siteInvestigationReport ?? null);

const summary = computed(() => {
  const findings: string[] = [];

  const zoning = sir.value?.planningZoning?.presentZoningClassification;
  const dotPermit = sir.value?.publicWorksDot?.drivewayPermitRequired;
  const stormwater = sir.value?.stormwater?.noiRequired;
  const permits = sir.value?.permitSummary?.permitsRequired ?? [];

  if (zoning) {
    findings.push(
      isNeedsVerification(zoning)
        ? "Zoning classification needs verification."
        : `Current zoning classification: ${zoning}.`,
    );
  }

  if (dotPermit) {
    findings.push(`Driveway permit: ${dotPermit}.`);
  }

  if (stormwater) {
    findings.push(`Stormwater NOI requirement: ${stormwater}.`);
  }

  if (permits.length) {
    findings.push(`Likely permits required include ${permits.slice(0, 3).join(", ")}.`);
  }

  if (!findings.length) {
    findings.push("Preliminary site report generated successfully.");
  }

  return {
    address:
      sir.value?.siteAddress || summarySource.siteAddress || "Generated Site Investigation Report",
    risk: countNeedsVerification(report) > 12 ? "Medium" : "Low",
    approvals: buildApprovalsText(permits),
    needsVerificationCount: countNeedsVerification(report),
    actionNeeded: buildActionNeeded(report),
    keyFindings: findings,
  };
});

function buildApprovalsText(permits: string[]) {
  if (!permits?.length) return "Zoning, DOT, Stormwater";
  return permits.slice(0, 3).join(", ");
}

function buildActionNeeded(obj: any) {
  const checks = [];

  if (containsNeedsVerification(obj?.siteInvestigationReport?.planningZoning)) {
    checks.push("Verify zoning");
  }

  if (containsNeedsVerification(obj?.siteInvestigationReport?.utilities)) {
    checks.push("Confirm utilities");
  }

  if (containsNeedsVerification(obj?.siteInvestigationReport?.publicWorksDot)) {
    checks.push("Check DOT access");
  }

  return checks.length ? checks.slice(0, 2).join(", ") : "Proceed to review";
}

function containsNeedsVerification(obj: any): boolean {
  if (obj === null || obj === undefined) return false;

  if (typeof obj === "string") {
    return obj.toLowerCase().includes("needs verification");
  }

  if (Array.isArray(obj)) {
    return obj.some((item) => containsNeedsVerification(item));
  }

  if (typeof obj === "object") {
    return Object.values(obj).some((value) => containsNeedsVerification(value));
  }

  return false;
}

function countNeedsVerification(obj: any): number {
  if (obj === null || obj === undefined) return 0;

  if (typeof obj === "string") {
    return obj.toLowerCase().includes("needs verification") ? 1 : 0;
  }

  if (Array.isArray(obj)) {
    return obj.reduce((sum: number, item) => sum + countNeedsVerification(item), 0);
  }

  if (typeof obj === "object") {
    return Object.values(obj).reduce(
      (sum: number, value) => sum + countNeedsVerification(value),
      0,
    );
  }

  return 0;
}

const displaySections = computed(() => {
  if (!sir.value) return [];

  return [
    {
      key: "siteInfo",
      title: "Site Information",
      rows: [
        { label: "Project Name", value: report?.projectName || summarySource.projectName || "—" },
        { label: "Site Address", value: sir.value.siteAddress },
        { label: "Parcel ID", value: sir.value.parcelId },
        { label: "Report Date", value: sir.value.reportDate },
      ],
    },
    {
      key: "existingSiteCharacteristics",
      title: "Existing Site Characteristics",
      rows: objectToRows(sir.value.existingSiteCharacteristics),
    },
    {
      key: "overallDevelopment",
      title: "Overall Development",
      rows: objectToRows(sir.value.overallDevelopment),
    },
    {
      key: "planningZoning",
      title: "Planning & Zoning",
      rows: objectToRows(sir.value.planningZoning),
    },
    {
      key: "parking",
      title: "Parking",
      rows: objectToRows(sir.value.parking),
    },
    {
      key: "landscaping",
      title: "Landscaping",
      rows: objectToRows(sir.value.landscaping),
    },
    {
      key: "utilities",
      title: "Utilities",
      rows: objectToRows(sir.value.utilities),
    },
    {
      key: "firePlanReview",
      title: "Fire Plan Review",
      rows: objectToRows(sir.value.firePlanReview),
    },
    {
      key: "publicWorksDot",
      title: "Public Works / DOT",
      rows: objectToRows(sir.value.publicWorksDot),
    },
    {
      key: "stormwater",
      title: "Stormwater",
      rows: objectToRows(sir.value.stormwater),
    },
    {
      key: "erosionControl",
      title: "Erosion Control",
      rows: objectToRows(sir.value.erosionControl),
    },
    {
      key: "buildingRequirements",
      title: "Building Requirements",
      rows: objectToRows(sir.value.buildingRequirements),
    },
    {
      key: "permitSummary",
      title: "Permit Summary",
      rows: objectToRows(sir.value.permitSummary),
    },
  ];
});

function objectToRows(obj: Record<string, any> | null | undefined) {
  if (!obj) return [];
  return Object.entries(obj).map(([key, value]) => ({
    label: formatLabel(key),
    value,
  }));
}
</script>

<style scoped>
.app-card,
.report-accordion-item {
  border: 0;
  border-radius: 18px;
  box-shadow:
    0 1px 2px rgba(16, 24, 40, 0.06),
    0 2px 8px rgba(16, 24, 40, 0.05);
  overflow: hidden;
}

.summary-card {
  background: #ffffff;
  border-radius: 18px;
  padding: 1.1rem 1.2rem;
  min-height: 120px;
  box-shadow:
    0 1px 2px rgba(16, 24, 40, 0.06),
    0 2px 8px rgba(16, 24, 40, 0.05);
}

.summary-risk {
  background: linear-gradient(180deg, #30b566 0%, #28a35a 100%);
  color: #fff;
}

.summary-warning {
  background: linear-gradient(180deg, #ff6b5f 0%, #ef584a 100%);
  color: #fff;
}

.summary-label {
  font-size: 0.95rem;
  font-weight: 700;
  margin-bottom: 0.6rem;
  opacity: 0.95;
}

.summary-value {
  font-size: 1.5rem;
  font-weight: 800;
  line-height: 1.15;
}

.small-value {
  font-size: 1.05rem;
  font-weight: 700;
}

.summary-list {
  color: #2b3c54;
}

.summary-list li {
  margin-bottom: 0.6rem;
}

.accordion-button {
  font-weight: 700;
  color: #fff;
  background: linear-gradient(180deg, #4c9bef 0%, #2d7fda 100%);
}

.accordion-button:not(.collapsed) {
  background: linear-gradient(180deg, #4c9bef 0%, #2d7fda 100%);
  color: #fff;
  box-shadow: none;
}

.accordion-button:focus {
  box-shadow: none;
}

.accordion-body {
  background: #fff;
}

.section-table th,
.section-table td {
  padding: 0.95rem 0.85rem;
  vertical-align: top;
  border-color: #edf0f3;
}

.field-label {
  width: 280px;
  color: #26415f;
  font-weight: 700;
  background: #f8fbff;
}

.nested-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 0.75rem;
}

.nested-item {
  background: #f8fbff;
  border: 1px solid #e9eef5;
  border-radius: 12px;
  padding: 0.75rem;
}

.nested-label {
  font-size: 0.82rem;
  font-weight: 700;
  color: #56708f;
  margin-bottom: 0.35rem;
}

.nested-value {
  color: #203147;
}

.warning-text {
  color: #c26b00;
  font-weight: 700;
}

@media print {
  .btn {
    display: none !important;
  }

  .accordion-collapse {
    display: block !important;
  }

  .accordion-button::after {
    display: none;
  }

  .summary-card,
  .app-card,
  .report-accordion-item {
    box-shadow: none;
    border: 1px solid #d9e1ea;
  }
}

@media (max-width: 991.98px) {
  .field-label {
    width: 180px;
  }
}
</style>
