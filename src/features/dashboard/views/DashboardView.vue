<template>
  <AppShell active-key="dashboard" title="Dashboard">
    <div class="card border-0 shadow-sm mb-4 dashboard-card">
      <div class="card-body">
        <div
          class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3"
        >
          <h2 class="section-title mb-0">Report history</h2>

          <div class="d-flex gap-2 flex-wrap">
            <input
              v-model="search"
              type="text"
              class="form-control"
              placeholder="Search by project, address, parcel ID..."
              style="min-width: 300px"
            />

            <select v-model="statusFilter" class="form-select" style="min-width: 160px">
              <option>All statuses</option>
              <option>Completed</option>
              <option>Draft</option>
              <option>Processing</option>
              <option>Failed</option>
              <option>Reviewed</option>
            </select>
          </div>
        </div>
      </div>
    </div>

    <div class="row g-3 mb-4">
      <div class="col-12 col-sm-6 col-xl-3">
        <div class="card stat-card h-100 border-0 shadow-sm">
          <div class="card-body">
            <div class="stat-value">{{ reports.length }}</div>
            <div class="stat-label">Total reports</div>
            <div class="stat-sub">All time</div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div class="card stat-card h-100 border-0 shadow-sm">
          <div class="card-body">
            <div class="stat-value">{{ completedCount }}</div>
            <div class="stat-label">Completed</div>
            <div class="stat-sub">Generated reports</div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div class="card stat-card h-100 border-0 shadow-sm">
          <div class="card-body">
            <div class="stat-value">{{ reportsWithPdfCount }}</div>
            <div class="stat-label">PDF Available</div>
            <div class="stat-sub">Blob links ready</div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-xl-3">
        <div class="card stat-card h-100 border-0 shadow-sm">
          <div class="card-body">
            <div class="stat-value">{{ latestVersionMax }}</div>
            <div class="stat-label">Latest Version</div>
            <div class="stat-sub">Highest report version</div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="loadError" class="alert alert-danger mb-4">
      {{ loadError }}
    </div>

    <div class="card border-0 shadow-sm dashboard-card">
      <div class="card-body p-0">
        <div class="table-responsive">
          <table class="table align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th class="ps-4">Project / Address</th>
                <th>Parcel ID</th>
                <th>Status</th>
                <th>Version</th>
                <th>Created</th>
                <th>PDF</th>
                <th class="text-end pe-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in filteredReports" :key="item.sirReportId">
                <td class="ps-4">
                  <div class="fw-semibold">
                    {{ item.projectName || "Untitled SIR Report" }}
                  </div>
                  <div class="text-muted small">{{ item.siteAddress }}</div>
                </td>
                <td>{{ item.parcelId || "—" }}</td>
                <td>
                  <span class="badge rounded-pill px-3 py-2" :class="statusBadgeClass(item.status)">
                    {{ item.status }}
                  </span>
                </td>
                <td>{{ item.currentVersion }}</td>
                <td>{{ formatDate(item.createdAt) }}</td>
                <td>
                  <button
                    v-if="item.pdfStoragePath"
                    type="button"
                    class="btn btn-link pdf-link p-0"
                    :title="item.pdfFileName || 'View PDF'"
                    @click="viewPdf(item.sirReportId)"
                  >
                    <span class="pdf-icon">📄</span>
                    <span class="small ms-1">View PDF</span>
                  </button>
                  <span v-else class="text-muted small">
                    <span class="pdf-icon-muted">📄</span>
                    No PDF
                  </span>
                </td>
                <td class="text-end pe-4">
                  <router-link
                    :to="{ name: 'new-sir', query: { reportId: item.sirReportId } }"
                    class="btn btn-link archive-link p-0 me-3"
                    title="Open the report to review, edit and finalize the PDF"
                  >
                    <span class="small">Open</span>
                  </router-link>
                  <button
                    type="button"
                    class="btn btn-link archive-link p-0"
                    title="Archive project"
                    :disabled="archivingId === item.sirReportId"
                    @click="archiveProject(item.sirReportId)"
                  >
                    <span class="archive-icon">🗄️</span>
                    <span class="small ms-1">{{
                      archivingId === item.sirReportId ? "Archiving..." : "Archive"
                    }}</span>
                  </button>
                </td>
              </tr>

              <tr v-if="!loading && filteredReports.length === 0">
                <td colspan="7" class="text-center py-4 text-muted">No matching reports found.</td>
              </tr>

              <tr v-if="loading">
                <td colspan="7" class="text-center py-4 text-muted">Loading reports...</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </AppShell>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import AppShell from "@/components/layout/AppShell.vue";
import { getMetadata, downloadPdf, setSirActive } from "@/api/openaiService";

interface ReportMetadataItem {
  sirReportId: string;
  projectName: string | null;
  siteAddress: string;
  parcelId: string | null;
  status: string;
  currentVersion: number;
  createdAt: string;
  updatedAt: string;
  pdfFileName: string | null;
  pdfStoragePath: string | null;
}

const search = ref("");
const statusFilter = ref("All statuses");
const loading = ref(false);
const loadError = ref("");
const reports = ref<ReportMetadataItem[]>([]);
const archivingId = ref<string | null>(null);

onMounted(async () => {
  await loadMetadata();
});

async function loadMetadata() {
  loading.value = true;
  loadError.value = "";

  try {
    const userId = localStorage.getItem("userId") || null;
    const response = await getMetadata(userId);
    reports.value = response.data || [];
  } catch (error: any) {
    console.error("Error loading report metadata:", error);
    loadError.value =
      error?.response?.data?.message || error?.message || "Failed to load report metadata.";
  } finally {
    loading.value = false;
  }
}

async function viewPdf(reportId: string) {
  try {
    const response = await downloadPdf(reportId);

    const blob = new Blob([response.data], { type: "application/pdf" });
    const url = window.URL.createObjectURL(blob);

    window.open(url, "_blank");

    setTimeout(() => {
      window.URL.revokeObjectURL(url);
    }, 1000);
  } catch (error: any) {
    console.error("Error downloading PDF:", error);
    loadError.value = error?.response?.data?.message || error?.message || "Failed to open PDF.";
  }
}

async function archiveProject(reportId: string) {
  if (!window.confirm("Archive this project? It will be hidden from the dashboard.")) return;

  archivingId.value = reportId;
  try {
    await setSirActive(reportId, false);
    reports.value = reports.value.filter((item) => item.sirReportId !== reportId);
  } catch (error: any) {
    console.error("Error archiving report:", error);
    loadError.value = error?.response?.data?.message || error?.message || "Failed to archive project.";
  } finally {
    archivingId.value = null;
  }
}

const filteredReports = computed(() => {
  return reports.value.filter((item) => {
    const term = search.value.trim().toLowerCase();

    const matchesSearch =
      !term ||
      (item.projectName || "").toLowerCase().includes(term) ||
      (item.siteAddress || "").toLowerCase().includes(term) ||
      (item.parcelId || "").toLowerCase().includes(term) ||
      (item.status || "").toLowerCase().includes(term);

    const matchesStatus =
      statusFilter.value === "All statuses" || item.status === statusFilter.value;

    return matchesSearch && matchesStatus;
  });
});

const completedCount = computed(() => {
  return reports.value.filter((x) => x.status === "Completed").length;
});

const reportsWithPdfCount = computed(() => {
  return reports.value.filter((x) => !!x.pdfStoragePath).length;
});

const latestVersionMax = computed(() => {
  if (!reports.value.length) return 0;
  return Math.max(...reports.value.map((x) => x.currentVersion || 0));
});

function formatDate(value: string) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString();
}

function statusBadgeClass(status: string) {
  switch (status) {
    case "Completed":
      return "bg-success-subtle text-success-emphasis";
    case "Processing":
      return "bg-info-subtle text-info-emphasis";
    case "Draft":
      return "bg-secondary-subtle text-secondary-emphasis";
    case "Failed":
      return "bg-danger-subtle text-danger-emphasis";
    case "Reviewed":
      return "bg-warning-subtle text-warning-emphasis";
    default:
      return "bg-light text-dark";
  }
}
</script>

<style scoped>
.dashboard-card {
  border-radius: 1rem;
}

.stat-card {
  border-radius: 1rem;
}

.stat-value {
  font-size: 2.2rem;
  font-weight: 700;
  color: #212529;
}

.stat-label {
  font-weight: 600;
  margin-top: 0.35rem;
}

.stat-sub {
  font-size: 0.9rem;
  color: #6c757d;
}

.section-title {
  font-size: 1.25rem;
  font-weight: 700;
}

.pdf-link {
  display: inline-flex;
  align-items: center;
  color: #0d6efd;
  text-decoration: none;
  font-weight: 600;
}

.pdf-link:hover {
  text-decoration: underline;
}

.pdf-icon,
.pdf-icon-muted {
  font-size: 1.1rem;
}

.pdf-icon-muted {
  opacity: 0.5;
}

.archive-link {
  display: inline-flex;
  align-items: center;
  color: #6c757d;
  text-decoration: none;
  font-weight: 600;
}

.archive-link:hover:not(:disabled) {
  color: #dc3545;
  text-decoration: underline;
}

.archive-link:disabled {
  opacity: 0.6;
  cursor: default;
}

.archive-icon {
  font-size: 1.1rem;
}
</style>
