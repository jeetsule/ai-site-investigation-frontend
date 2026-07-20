<template>
  <AppShell
    active-key="gis-portals"
    :title="isEdit ? 'Edit GIS Portal' : 'Add GIS Portal'"
    eyebrow="Admin"
    :subtitle="
      isEdit
        ? 'Update portal record for ' + (form.municipalityName || 'this municipality')
        : 'Create a new GIS portal record'
    "
  >
    <template #header-actions>
      <button class="btn btn-outline-secondary fw-semibold" @click="goBack">
        ← Back to portals
      </button>
    </template>

    <div v-if="loadError" class="alert alert-danger mb-4">{{ loadError }}</div>

    <div v-if="isEdit && loading" class="text-center py-5 text-muted">Loading portal...</div>

    <div v-else>
      <div v-if="saveError" class="alert alert-danger mb-4">{{ saveError }}</div>
      <div v-if="saveSuccess" class="alert alert-success mb-4">Portal saved successfully.</div>

      <div class="row g-4">
        <!-- ── LEFT COLUMN ─────────────────────────────────────── -->
        <div class="col-12 col-lg-8">
          <!-- Municipality -->
          <div class="card border-0 shadow-sm gis-card mb-4">
            <div class="card-body">
              <h5 class="card-section-title mb-3">Municipality</h5>
              <div class="row g-3">
                <div class="col-12 col-md-6">
                  <label class="form-label fw-semibold">
                    Municipality <span class="text-danger">*</span>
                  </label>

                  <!-- READ-ONLY in edit mode -->
                  <div v-if="isEdit" class="form-control bg-light d-flex align-items-center gap-2">
                    <span class="fw-semibold">{{ form.municipalityName || "—" }}</span>
                    <span
                      class="badge bg-secondary-subtle text-secondary-emphasis rounded-pill px-2 small"
                    >
                      {{ form.stateAbbreviation }}
                    </span>
                    <span class="text-muted small">{{ form.municipalityType }}</span>
                  </div>

                  <!-- TYPEAHEAD in create mode -->
                  <div v-else class="position-relative">
                    <input
                      v-model="municipalitySearch"
                      type="text"
                      class="form-control"
                      :class="{ 'is-invalid': errors.municipalityId }"
                      placeholder="Search county or city..."
                      autocomplete="off"
                      :disabled="municipalityLoading"
                      @focus="showDropdown = true"
                      @blur="onBlur"
                      @input="onSearchInput"
                    />
                    <span
                      v-if="municipalityLoading"
                      class="position-absolute end-0 top-50 translate-middle-y pe-3 text-muted small"
                    >
                      Loading...
                    </span>
                    <!-- Dropdown -->
                    <ul
                      v-if="showDropdown && filteredMunicipalities.length > 0"
                      class="municipality-dropdown"
                    >
                      <li
                        v-for="m in filteredMunicipalities"
                        :key="m.municipalityId"
                        class="municipality-option"
                        @mousedown.prevent="selectMunicipality(m)"
                      >
                        <span class="fw-semibold">{{ m.name }}</span>
                        <span class="text-muted ms-2 small">{{ m.municipalityType }}</span>
                        <span
                          class="badge bg-secondary-subtle text-secondary-emphasis rounded-pill ms-2 small"
                        >
                          {{ m.stateAbbreviation }}
                        </span>
                      </li>
                    </ul>
                    <ul
                      v-else-if="
                        showDropdown &&
                        municipalitySearch.length > 0 &&
                        !municipalityLoading &&
                        form.municipalityId === 0
                      "
                      class="municipality-dropdown"
                    >
                      <li class="municipality-option text-muted fst-italic">
                        No results for "{{ municipalitySearch }}"
                      </li>
                    </ul>
                    <div class="invalid-feedback">{{ errors.municipalityId }}</div>
                    <div v-if="form.municipalityId > 0" class="form-text text-success">
                      ✓ {{ form.municipalityName }} · ID {{ form.municipalityId }}
                    </div>
                  </div>
                </div>

                <div class="col-12 col-md-6">
                  <label class="form-label fw-semibold">Portal name</label>
                  <input
                    v-model="form.portalName"
                    type="text"
                    class="form-control"
                    placeholder="e.g. Catawba County GIS"
                  />
                </div>
              </div>
            </div>
          </div>

          <!-- URLs -->
          <div class="card border-0 shadow-sm gis-card mb-4">
            <div class="card-body">
              <h5 class="card-section-title mb-3">URLs</h5>
              <div class="row g-3">
                <div class="col-12">
                  <label class="form-label fw-semibold"
                    >Base URL <span class="text-danger">*</span></label
                  >
                  <input
                    v-model="form.baseUrl"
                    type="url"
                    class="form-control"
                    :class="{ 'is-invalid': errors.baseUrl }"
                    placeholder="https://gis.catawbacountync.gov"
                  />
                  <div class="invalid-feedback">{{ errors.baseUrl }}</div>
                </div>
                <div class="col-12 col-md-6">
                  <label class="form-label fw-semibold">REST endpoint URL</label>
                  <input
                    v-model="form.restEndpointUrl"
                    type="url"
                    class="form-control"
                    placeholder="https://.../arcgis/rest/services"
                  />
                </div>
                <div class="col-12 col-md-6">
                  <label class="form-label fw-semibold">Feature service URL</label>
                  <input
                    v-model="form.featureServiceUrl"
                    type="url"
                    class="form-control"
                    placeholder="https://.../FeatureServer/0"
                  />
                </div>
                <div class="col-12 col-md-6">
                  <label class="form-label fw-semibold">WMS URL</label>
                  <input
                    v-model="form.wmsUrl"
                    type="url"
                    class="form-control"
                    placeholder="https://.../wms"
                  />
                </div>
                <div class="col-12 col-md-6">
                  <label class="form-label fw-semibold">Metadata URL</label>
                  <input
                    v-model="form.metadataUrl"
                    type="url"
                    class="form-control"
                    placeholder="https://.../metadata"
                  />
                </div>
                <div class="col-12 col-md-6">
                  <label class="form-label fw-semibold">Zoning page URL</label>
                  <input
                    v-model="form.zoningPageUrl"
                    type="url"
                    class="form-control"
                    placeholder="https://.../zoning"
                  />
                </div>
                <div class="col-12 col-md-6">
                  <label class="form-label fw-semibold">Parcel search URL</label>
                  <input
                    v-model="form.parcelSearchUrl"
                    type="url"
                    class="form-control"
                    placeholder="https://.../parcel-search"
                  />
                </div>
                <div class="col-12 col-md-6">
                  <label class="form-label fw-semibold">Open data URL</label>
                  <input
                    v-model="form.openDataUrl"
                    type="url"
                    class="form-control"
                    placeholder="https://data-hub.opendata.arcgis.com/..."
                  />
                </div>
                <div class="col-12 col-md-6">
                  <label class="form-label fw-semibold">County GIS base URL</label>
                  <input
                    v-model="form.countyGisBaseUrl"
                    type="url"
                    class="form-control"
                    placeholder="https://gis.countygov.com"
                  />
                  <div class="form-text">Only needed when GIS pattern is CountyPrimary</div>
                </div>
              </div>
            </div>
          </div>

          <!-- Zoning agency contact -->
          <div class="card border-0 shadow-sm gis-card mb-4">
            <div class="card-body">
              <h5 class="card-section-title mb-3">Zoning agency contact</h5>
              <div class="row g-3">
                <div class="col-12">
                  <label class="form-label fw-semibold">Agency name</label>
                  <input
                    v-model="form.zoningAgencyName"
                    type="text"
                    class="form-control"
                    placeholder="e.g. Catawba County Planning & Development"
                  />
                </div>
                <div class="col-12 col-md-6">
                  <label class="form-label fw-semibold">Phone</label>
                  <input
                    v-model="form.zoningAgencyPhone"
                    type="tel"
                    class="form-control"
                    placeholder="(828) 555-0100"
                  />
                </div>
                <div class="col-12 col-md-6">
                  <label class="form-label fw-semibold">Email</label>
                  <input
                    v-model="form.zoningAgencyEmail"
                    type="email"
                    class="form-control"
                    placeholder="planning@countygov.com"
                  />
                </div>
                <div class="col-12">
                  <label class="form-label fw-semibold">Jurisdiction note</label>
                  <textarea
                    v-model="form.zoningJurisdictionNote"
                    class="form-control"
                    rows="3"
                    placeholder="e.g. Covers unincorporated areas of the county."
                  />
                </div>
              </div>
            </div>
          </div>

          <!-- AI notes -->
          <div class="card border-0 shadow-sm gis-card mb-4">
            <div class="card-body">
              <h5 class="card-section-title mb-3">AI discovery notes</h5>
              <div class="row g-3">
                <div class="col-12 col-md-4">
                  <label class="form-label fw-semibold">Confidence</label>
                  <select v-model="form.aiConfidence" class="form-select">
                    <option value="">— Select —</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
                <div class="col-12">
                  <label class="form-label fw-semibold">AI notes</label>
                  <textarea
                    v-model="form.aiNotes"
                    class="form-control"
                    rows="3"
                    placeholder="Notes about how this portal was discovered or any caveats..."
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- ── RIGHT COLUMN ────────────────────────────────────── -->
        <div class="col-12 col-lg-4">
          <!-- Classification -->
          <div class="card border-0 shadow-sm gis-card mb-4">
            <div class="card-body">
              <h5 class="card-section-title mb-3">Classification</h5>
              <div class="mb-3">
                <label class="form-label fw-semibold"
                  >Portal type <span class="text-danger">*</span></label
                >
                <select
                  v-model="form.portalType"
                  class="form-select"
                  :class="{ 'is-invalid': errors.portalType }"
                >
                  <option value="">— Select —</option>
                  <option>ArcGIS Online</option>
                  <option>ArcGIS Server</option>
                  <option>Esri Open Data</option>
                  <option>County GIS</option>
                  <option>State GIS</option>
                  <option>Google Maps API</option>
                  <option>Mapbox</option>
                  <option>OpenStreetMap</option>
                  <option>Other</option>
                </select>
                <div class="invalid-feedback">{{ errors.portalType }}</div>
              </div>
              <div>
                <label class="form-label fw-semibold">GIS pattern</label>
                <select v-model="form.gisPattern" class="form-select">
                  <option value="">— Select —</option>
                  <option value="CityPrimary">CityPrimary</option>
                  <option value="CountyPrimary">CountyPrimary</option>
                </select>
                <div class="form-text mt-1">
                  <strong>CityPrimary</strong> — large city owns zoning/parcel data.<br />
                  <strong>CountyPrimary</strong> — county GIS owns the data (most small
                  municipalities).
                </div>
              </div>
            </div>
          </div>

          <!-- Status -->
          <div class="card border-0 shadow-sm gis-card mb-4">
            <div class="card-body">
              <h5 class="card-section-title mb-3">Status</h5>
              <div class="form-check form-switch mb-3">
                <input
                  id="isVerified"
                  v-model="form.isVerified"
                  class="form-check-input"
                  type="checkbox"
                  role="switch"
                />
                <label class="form-check-label fw-semibold" for="isVerified">Verified</label>
                <div class="form-text">Mark when URLs have been manually confirmed.</div>
              </div>
              <div class="form-check form-switch">
                <input
                  id="isActive"
                  v-model="form.isActive"
                  class="form-check-input"
                  type="checkbox"
                  role="switch"
                />
                <label class="form-check-label fw-semibold" for="isActive">Active</label>
                <div class="form-text">Inactive portals are excluded from report lookups.</div>
              </div>
            </div>
          </div>

          <!-- Record info (edit only) -->
          <div v-if="isEdit" class="card border-0 shadow-sm gis-card mb-4">
            <div class="card-body">
              <h5 class="card-section-title mb-3">Record info</h5>
              <div class="meta-row">
                <span class="meta-label">Portal ID</span><span>{{ form.gisPortalId }}</span>
              </div>
              <div class="meta-row">
                <span class="meta-label">Municipality ID</span
                ><span>{{ form.municipalityId }}</span>
              </div>
              <div class="meta-row">
                <span class="meta-label">State</span
                ><span>{{ form.stateName }} ({{ form.stateAbbreviation }})</span>
              </div>
              <div class="meta-row">
                <span class="meta-label">Created</span><span>{{ formatDate(form.createdAt) }}</span>
              </div>
              <div class="meta-row">
                <span class="meta-label">Last updated</span
                ><span>{{ formatDate(form.lastUpdatedAt) }}</span>
              </div>
            </div>
          </div>

          <!-- Save -->
          <div class="d-grid">
            <button class="btn btn-success btn-lg fw-semibold" :disabled="saving" @click="save">
              {{ saving ? "Saving..." : isEdit ? "Save changes" : "Create portal" }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </AppShell>
</template>

<script setup lang="ts">
import { onMounted, ref, computed } from "vue";
import { useRouter, useRoute } from "vue-router";
import AppShell from "@/components/layout/AppShell.vue";
import {
  getGisPortalById,
  createGisPortal,
  updateGisPortal,
  getMunicipalities,
} from "@/api/gisPortalService";

const router = useRouter();
const route = useRoute();

const id = route.params.id as string | undefined;
const isEdit = computed(() => !!id);

// ── Form state ────────────────────────────────────────────────────────────────
const form = ref({
  gisPortalId: 0,
  municipalityId: 0,
  municipalityName: "",
  municipalityType: "",
  stateAbbreviation: "",
  stateName: "",
  portalType: "",
  portalName: "",
  baseUrl: "",
  restEndpointUrl: "",
  featureServiceUrl: "",
  wmsUrl: "",
  metadataUrl: "",
  gisPattern: "",
  countyGisBaseUrl: "",
  zoningPageUrl: "",
  parcelSearchUrl: "",
  openDataUrl: "",
  zoningAgencyName: "",
  zoningAgencyPhone: "",
  zoningAgencyEmail: "",
  zoningJurisdictionNote: "",
  isVerified: false,
  isActive: true,
  aiConfidence: "",
  aiNotes: "",
  createdAt: "",
  lastUpdatedAt: "",
});

const errors = ref<Record<string, string>>({});
const loading = ref(false);
const saving = ref(false);
const loadError = ref("");
const saveError = ref("");
const saveSuccess = ref(false);

// ── Municipality typeahead ─────────────────────────────────────────────────────
interface MunicipalityLookup {
  municipalityId: number;
  name: string;
  municipalityType: string | null;
  stateAbbreviation: string | null;
}

const municipalityList = ref<MunicipalityLookup[]>([]);
const municipalitySearch = ref("");
const showDropdown = ref(false);
const municipalityLoading = ref(false);

const filteredMunicipalities = computed(() => {
  const q = municipalitySearch.value.toLowerCase().trim();
  if (!q) return [];
  return municipalityList.value
    .filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        (m.stateAbbreviation ?? "").toLowerCase().includes(q) ||
        (m.municipalityType ?? "").toLowerCase().includes(q),
    )
    .slice(0, 60);
});

function selectMunicipality(m: MunicipalityLookup) {
  form.value.municipalityId = m.municipalityId;
  form.value.municipalityName = m.name;
  form.value.municipalityType = m.municipalityType ?? "";
  form.value.stateAbbreviation = m.stateAbbreviation ?? "";
  municipalitySearch.value = `${m.name}${m.stateAbbreviation ? " (" + m.stateAbbreviation + ")" : ""}`;
  showDropdown.value = false;
  errors.value.municipalityId = "";
}

function onSearchInput() {
  form.value.municipalityId = 0;
  form.value.municipalityName = "";
  showDropdown.value = true;
}

function onBlur() {
  setTimeout(() => {
    showDropdown.value = false;
  }, 160);
}

// ── Load data ─────────────────────────────────────────────────────────────────
onMounted(async () => {
  // Always load municipality list for the create typeahead
  try {
    municipalityLoading.value = true;
    const res = await getMunicipalities();
    municipalityList.value = res.data ?? [];
  } catch {
    // Non-fatal — typeahead just won't have results
  } finally {
    municipalityLoading.value = false;
  }

  if (!isEdit.value) return;

  loading.value = true;
  try {
    const response = await getGisPortalById(Number(id));
    const data = response.data;
    Object.keys(form.value).forEach((key) => {
      if (key in data) (form.value as any)[key] = data[key] ?? "";
    });
    form.value.isVerified = !!data.isVerified;
    form.value.isActive = data.isActive !== false;
  } catch (error: any) {
    loadError.value = error?.response?.data?.message || error?.message || "Failed to load portal.";
  } finally {
    loading.value = false;
  }
});

// ── Validation ────────────────────────────────────────────────────────────────
function validate(): boolean {
  errors.value = {};
  if (!form.value.municipalityId || form.value.municipalityId <= 0) {
    errors.value.municipalityId = "Please select a municipality from the list.";
  }
  if (!form.value.baseUrl.trim()) {
    errors.value.baseUrl = "Base URL is required.";
  }
  if (!form.value.portalType.trim()) {
    errors.value.portalType = "Portal type is required.";
  }
  return Object.keys(errors.value).length === 0;
}

// ── Save ──────────────────────────────────────────────────────────────────────
async function save() {
  saveError.value = "";
  saveSuccess.value = false;
  if (!validate()) return;

  saving.value = true;
  try {
    const payload = {
      municipalityId: isEdit.value ? undefined : form.value.municipalityId,
      portalType: form.value.portalType,
      portalName: form.value.portalName || null,
      baseUrl: form.value.baseUrl,
      restEndpointUrl: form.value.restEndpointUrl || null,
      featureServiceUrl: form.value.featureServiceUrl || null,
      wmsUrl: form.value.wmsUrl || null,
      metadataUrl: form.value.metadataUrl || null,
      gisPattern: form.value.gisPattern || null,
      countyGisBaseUrl: form.value.countyGisBaseUrl || null,
      zoningPageUrl: form.value.zoningPageUrl || null,
      parcelSearchUrl: form.value.parcelSearchUrl || null,
      openDataUrl: form.value.openDataUrl || null,
      zoningAgencyName: form.value.zoningAgencyName || null,
      zoningAgencyPhone: form.value.zoningAgencyPhone || null,
      zoningAgencyEmail: form.value.zoningAgencyEmail || null,
      zoningJurisdictionNote: form.value.zoningJurisdictionNote || null,
      isVerified: form.value.isVerified,
      isActive: form.value.isActive,
      aiConfidence: form.value.aiConfidence || null,
      aiNotes: form.value.aiNotes || null,
    };

    if (isEdit.value) {
      await updateGisPortal(Number(id), payload);
    } else {
      await createGisPortal({ ...payload, municipalityId: form.value.municipalityId });
    }

    saveSuccess.value = true;
    setTimeout(() => router.push("/gis-portals"), 900);
  } catch (error: any) {
    saveError.value = error?.response?.data?.message || error?.message || "Failed to save portal.";
  } finally {
    saving.value = false;
  }
}

function goBack() {
  router.push("/gis-portals");
}

function formatDate(value: string) {
  if (!value) return "—";
  const d = new Date(value);
  return isNaN(d.getTime()) ? value : d.toLocaleDateString();
}
</script>

<style scoped>
.gis-card {
  border-radius: 1rem;
}

.card-section-title {
  font-size: 1rem;
  font-weight: 700;
  color: #1a2b45;
  border-bottom: 1px solid #e9ecef;
  padding-bottom: 0.5rem;
}

.meta-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.4rem 0;
  border-bottom: 1px solid #f0f0f0;
  font-size: 0.9rem;
}
.meta-row:last-child {
  border-bottom: none;
}
.meta-label {
  color: #6c757d;
  font-weight: 500;
}

/* ── Municipality typeahead ── */
.municipality-dropdown {
  position: absolute;
  top: calc(100% + 2px);
  left: 0;
  right: 0;
  background: #fff;
  border: 1px solid #dee2e6;
  border-radius: 0.5rem;
  max-height: 240px;
  overflow-y: auto;
  z-index: 1050;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
  list-style: none;
  padding: 0.25rem 0;
  margin: 0;
}

.municipality-option {
  padding: 0.5rem 0.875rem;
  cursor: pointer;
  font-size: 0.9rem;
  transition: background 0.1s;
  display: flex;
  align-items: center;
}
.municipality-option:hover {
  background: #f0f4ff;
}
</style>
