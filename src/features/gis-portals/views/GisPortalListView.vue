<template>
  <AppShell active-key="gis-portals" title="GIS Portals" eyebrow="Admin" subtitle="Manage GIS portal records for municipalities and counties">
    <template #header-actions>
      <button class="btn btn-success fw-semibold" @click="goAdd">+ Add Portal</button>
    </template>

    <!-- Search / filter bar -->
    <div class="card border-0 shadow-sm mb-4 gis-card">
      <div class="card-body">
        <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
          <h2 class="section-title mb-0">Portal records</h2>
          <div class="d-flex gap-2 flex-wrap">
            <input
              v-model="search"
              type="text"
              class="form-control"
              placeholder="Search by municipality, state, URL..."
              style="min-width: 280px"
            />
            <select v-model="stateFilter" class="form-select" style="min-width: 140px">
              <option value="">All states</option>
              <option v-for="s in uniqueStates" :key="s" :value="s">{{ s }}</option>
            </select>
            <select v-model="activeFilter" class="form-select" style="min-width: 130px">
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>
      </div>
    </div>

    <!-- Stat cards -->
    <div class="row g-3 mb-4">
      <div class="col-12 col-sm-6 col-xl-3">
        <div class="card stat-card h-100 border-0 shadow-sm">
          <div class="card-body">
            <div class="stat-value">{{ portals.length }}</div>
            <div class="stat-label">Total portals</div>
            <div class="stat-sub">All jurisdictions</div>
          </div>
        </div>
      </div>
      <div class="col-12 col-sm-6 col-xl-3">
        <div class="card stat-card h-100 border-0 shadow-sm">
          <div class="card-body">
            <div class="stat-value">{{ verifiedCount }}</div>
            <div class="stat-label">Verified</div>
            <div class="stat-sub">Manually confirmed</div>
          </div>
        </div>
      </div>
      <div class="col-12 col-sm-6 col-xl-3">
        <div class="card stat-card h-100 border-0 shadow-sm">
          <div class="card-body">
            <div class="stat-value">{{ activeCount }}</div>
            <div class="stat-label">Active</div>
            <div class="stat-sub">In use by reports</div>
          </div>
        </div>
      </div>
      <div class="col-12 col-sm-6 col-xl-3">
        <div class="card stat-card h-100 border-0 shadow-sm">
          <div class="card-body">
            <div class="stat-value">{{ uniqueStates.length }}</div>
            <div class="stat-label">States covered</div>
            <div class="stat-sub">Unique jurisdictions</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Error -->
    <div v-if="loadError" class="alert alert-danger mb-4">{{ loadError }}</div>

    <!-- Table -->
    <div class="card border-0 shadow-sm gis-card">
      <div class="card-body p-0">
        <div class="table-responsive">
          <table class="table align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th class="ps-4">Municipality</th>
                <th>State</th>
                <th>Type</th>
                <th>Portal name</th>
                <th>Base URL</th>
                <th>Pattern</th>
                <th>Confidence</th>
                <th>Verified</th>
                <th>Active</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading">
                <td colspan="10" class="text-center py-4 text-muted">Loading portals...</td>
              </tr>
              <tr v-else-if="!loading && filteredPortals.length === 0">
                <td colspan="10" class="text-center py-4 text-muted">No matching portals found.</td>
              </tr>
              <tr v-for="portal in filteredPortals" :key="portal.gisPortalId">
                <td class="ps-4">
                  <div class="fw-semibold">{{ portal.municipalityName || '—' }}</div>
                  <div class="text-muted small">{{ portal.municipalityType }}</div>
                </td>
                <td>
                  <span class="badge bg-secondary-subtle text-secondary-emphasis rounded-pill px-2">
                    {{ portal.stateAbbreviation || '—' }}
                  </span>
                </td>
                <td>
                  <span class="text-muted small">{{ portal.portalType }}</span>
                </td>
                <td>
                  <div class="small">{{ portal.portalName || '—' }}</div>
                </td>
                <td style="max-width: 220px">
                  <a
                    :href="portal.baseUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="url-link small text-truncate d-block"
                    :title="portal.baseUrl"
                  >{{ portal.baseUrl }}</a>
                </td>
                <td>
                  <span
                    class="badge rounded-pill px-2 small"
                    :class="portal.gisPattern === 'CountyPrimary' ? 'bg-info-subtle text-info-emphasis' : 'bg-success-subtle text-success-emphasis'"
                  >
                    {{ portal.gisPattern || '—' }}
                  </span>
                </td>
                <td>
                  <span
                    class="badge rounded-pill px-2 small"
                    :class="confidenceBadgeClass(portal.aiConfidence)"
                  >
                    {{ portal.aiConfidence || '—' }}
                  </span>
                </td>
                <td>
                  <span v-if="portal.isVerified" class="text-success fw-semibold small">✔ Yes</span>
                  <span v-else class="text-muted small">No</span>
                </td>
                <td>
                  <div class="form-check form-switch mb-0">
                    <input
                      class="form-check-input"
                      type="checkbox"
                      role="switch"
                      :checked="portal.isActive"
                      @change="toggleActive(portal)"
                    />
                  </div>
                </td>
                <td>
                  <div class="d-flex gap-1">
                    <button
                      class="btn btn-sm btn-outline-primary"
                      @click="goEdit(portal.gisPortalId)"
                    >Edit</button>
                    <button
                      class="btn btn-sm btn-outline-danger"
                      @click="confirmDelete(portal)"
                    >Delete</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Delete confirmation modal -->
    <div v-if="deleteTarget" class="modal-backdrop-custom" @click.self="deleteTarget = null">
      <div class="modal-dialog-custom card border-0 shadow-lg p-4" style="max-width: 420px; width: 100%">
        <h5 class="fw-bold mb-2">Delete portal?</h5>
        <p class="text-muted mb-4">
          This will permanently remove the GIS portal record for
          <strong>{{ deleteTarget.municipalityName }}</strong> ({{ deleteTarget.baseUrl }}).
          This cannot be undone.
        </p>
        <div class="d-flex justify-content-end gap-2">
          <button class="btn btn-secondary" @click="deleteTarget = null">Cancel</button>
          <button class="btn btn-danger fw-semibold" :disabled="deleting" @click="doDelete">
            {{ deleting ? 'Deleting...' : 'Delete' }}
          </button>
        </div>
      </div>
    </div>

  </AppShell>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import AppShell from '@/components/layout/AppShell.vue'
import { getAllGisPortals, deleteGisPortal, setGisPortalActive } from '@/api/gisPortalService'

interface GisPortal {
  gisPortalId: number
  municipalityId: number
  municipalityName: string | null
  municipalityType: string | null
  stateAbbreviation: string | null
  stateName: string | null
  portalType: string
  portalName: string | null
  baseUrl: string
  gisPattern: string | null
  aiConfidence: string | null
  isVerified: boolean
  isActive: boolean
  createdAt: string
  lastUpdatedAt: string
}

const router = useRouter()

const portals = ref<GisPortal[]>([])
const loading = ref(false)
const loadError = ref('')
const search = ref('')
const stateFilter = ref('')
const activeFilter = ref('')
const deleteTarget = ref<GisPortal | null>(null)
const deleting = ref(false)

onMounted(async () => {
  await loadPortals()
})

async function loadPortals() {
  loading.value = true
  loadError.value = ''
  try {
    const response = await getAllGisPortals()
    portals.value = response.data || []
  } catch (error: any) {
    loadError.value = error?.response?.data?.message || error?.message || 'Failed to load GIS portals.'
  } finally {
    loading.value = false
  }
}

function goAdd() {
  router.push('/gis-portals/add')
}

function goEdit(id: number) {
  router.push(`/gis-portals/edit/${id}`)
}

function confirmDelete(portal: GisPortal) {
  deleteTarget.value = portal
}

async function doDelete() {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    await deleteGisPortal(deleteTarget.value.gisPortalId)
    portals.value = portals.value.filter(p => p.gisPortalId !== deleteTarget.value!.gisPortalId)
    deleteTarget.value = null
  } catch (error: any) {
    loadError.value = error?.response?.data?.message || error?.message || 'Failed to delete portal.'
  } finally {
    deleting.value = false
  }
}

async function toggleActive(portal: GisPortal) {
  const newValue = !portal.isActive
  try {
    await setGisPortalActive(portal.gisPortalId, newValue)
    portal.isActive = newValue
  } catch (error: any) {
    loadError.value = error?.response?.data?.message || error?.message || 'Failed to update portal status.'
  }
}

const uniqueStates = computed(() => {
  const states = portals.value
    .map(p => p.stateAbbreviation)
    .filter((s): s is string => !!s)
  return [...new Set(states)].sort()
})

const filteredPortals = computed(() => {
  return portals.value.filter(p => {
    const term = search.value.trim().toLowerCase()
    const matchesSearch =
      !term ||
      (p.municipalityName || '').toLowerCase().includes(term) ||
      (p.stateName || '').toLowerCase().includes(term) ||
      (p.stateAbbreviation || '').toLowerCase().includes(term) ||
      (p.baseUrl || '').toLowerCase().includes(term) ||
      (p.portalName || '').toLowerCase().includes(term) ||
      (p.portalType || '').toLowerCase().includes(term)

    const matchesState = !stateFilter.value || p.stateAbbreviation === stateFilter.value

    const matchesActive =
      !activeFilter.value ||
      (activeFilter.value === 'active' && p.isActive) ||
      (activeFilter.value === 'inactive' && !p.isActive)

    return matchesSearch && matchesState && matchesActive
  })
})

const verifiedCount = computed(() => portals.value.filter(p => p.isVerified).length)
const activeCount = computed(() => portals.value.filter(p => p.isActive).length)

function confidenceBadgeClass(confidence: string | null) {
  switch (confidence) {
    case 'High':   return 'bg-success-subtle text-success-emphasis'
    case 'Medium': return 'bg-warning-subtle text-warning-emphasis'
    case 'Low':    return 'bg-danger-subtle text-danger-emphasis'
    default:       return 'bg-light text-muted'
  }
}
</script>

<style scoped>
.gis-card {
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

.url-link {
  color: #0d6efd;
  text-decoration: none;
  max-width: 200px;
}

.url-link:hover {
  text-decoration: underline;
}

.modal-backdrop-custom {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  z-index: 1050;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}

.modal-dialog-custom {
  border-radius: 1rem;
  background: #fff;
}
</style>
