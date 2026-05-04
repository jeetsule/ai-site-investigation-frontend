<template>
  <AppShell
    active-key="new-sir"
    title="SIR Wizard"
    :footer-right="`${currentStep + 1} / ${steps.length}`"
  >
    <div class="sir-page">
      <div class="sir-app">
        <div class="topbar">
          <span class="topbar-title">New site investigation report</span>
          <span class="topbar-badge">{{ isDirty ? "Draft — unsaved" : "Draft" }}</span>
        </div>

        <div class="stepper">
          <template v-for="(step, index) in steps" :key="step.key">
            <div class="step-item">
              <button
                class="step-circle"
                :class="{
                  active: index === currentStep,
                  done: index < currentStep,
                  clickable: index <= currentStep,
                }"
                :disabled="index > currentStep"
                type="button"
                @click="goToStep(index)"
              >
                <template v-if="index < currentStep">
                  <svg class="tick-svg" viewBox="0 0 10 8" fill="none" aria-hidden="true">
                    <path
                      d="M1 4l3 3 5-6"
                      stroke="#fff"
                      stroke-width="1.5"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  </svg>
                </template>
                <template v-else>
                  {{ index + 1 }}
                </template>
              </button>

              <span
                class="step-label"
                :class="{
                  active: index === currentStep,
                  done: index < currentStep,
                }"
              >
                {{ step.label }}
              </span>
            </div>

            <div
              v-if="index < steps.length - 1"
              class="step-line"
              :class="{ done: index < currentStep }"
            />
          </template>
        </div>

        <section v-if="currentStep === 0" class="card">
          <div class="card-title">Identify the site</div>
          <div class="card-sub">
            Enter the site address or parcel ID. Use parcel ID if a street address is not available.
            Fields marked with * are mandatory.
          </div>

          <div class="tab-row">
            <button
              type="button"
              class="tab"
              :class="{ active: siteLookupMode === 'address' }"
              @click="siteLookupMode = 'address'"
            >
              Street address
            </button>
            <button
              type="button"
              class="tab"
              :class="{ active: siteLookupMode === 'parcel' }"
              @click="siteLookupMode = 'parcel'"
            >
              Parcel ID / APN
            </button>
          </div>

          <div class="field-row-3">
            <div>
              <label class="field-label"
                >Street address
                <span v-if="isStreetAddressRequired" class="required-asterisk">*</span></label
              >
              <input v-model="form.streetAddress" type="text" class="field-input" />
            </div>
            <div>
              <label class="field-label">Suite / unit</label>
              <input v-model="form.suite" type="text" class="field-input" placeholder="Optional" />
            </div>
            <div>
              <label class="field-label">Zip code</label>
              <input v-model="form.zipCode" type="text" class="field-input" />
            </div>
          </div>

          <div class="field-row-3">
            <div>
              <label class="field-label">City</label>
              <input v-model="form.city" type="text" class="field-input" />
            </div>
            <div>
              <label class="field-label"
                >County <span v-if="isCountyStateRequired" class="required-asterisk">*</span></label
              >
              <input v-model="form.county" type="text" class="field-input" />
            </div>
            <div>
              <label class="field-label">State</label>
              <input v-model="form.state" type="text" class="field-input" />
            </div>
          </div>

          <div class="form-group mt-2">
            <input type="checkbox" id="autoResolveAddress" v-model="autoResolveAddress" />
            <label for="autoResolveAddress" class="checkbox-label">
              Let SIR resolve the Address
            </label>
          </div>

          <div class="divider">or use parcel ID instead</div>

          <div class="field-stack">
            <label class="field-label"
              >Parcel ID / APN
              <span v-if="isParcelIdRequired" class="required-asterisk">*</span></label
            >
            <input
              v-model="form.parcelId"
              type="text"
              class="field-input"
              placeholder="e.g. 0660430010006"
            />
          </div>

          <div class="field-row m-top">
            <div>
              <label class="field-label">Link to project</label>
              <input v-model="form.projectId" type="text" class="field-input" />
            </div>
            <div>
              <label class="field-label">Prepared by</label>
              <input v-model="form.preparedBy" type="text" class="field-input" />
            </div>
          </div>
        </section>

        <section v-else-if="currentStep === 1" class="card">
          <div class="card-title">Confirm parcel</div>
          <div class="card-sub">
            Verify this is the correct parcel before proceeding. All report findings will be based
            on this location.
          </div>

          <!-- <div class="map-shell"> -->

          <!-- <div class="map-placeholder"> -->
          <ParcelGeoJsonMap :response-packet="parcelMapPacket" height="260px" />
          <!-- </div> -->
          <!-- </div> -->

          <div class="info-row">
            <span class="info-key">Address</span>
            <span class="info-val">{{ fullAddress }}</span>
          </div>
          <div class="info-row">
            <span class="info-key">Parcel ID</span>
            <span class="info-val">{{ resolvedParcel.parcelId }}</span>
          </div>
          <div class="info-row">
            <span class="info-key">City</span>
            <span class="info-val">
              {{ resolvedParcel.cityJurisdiction }}
              <span class="badge badge-green">Resolved</span>
            </span>
          </div>
          <div class="info-row">
            <span class="info-key">County</span>
            <span class="info-val">
              {{ resolvedParcel.countyJurisdiction }}
              <span class="badge badge-green">Resolved</span>
            </span>
          </div>
          <div class="info-row">
            <span class="info-key">Lat / Lon</span>
            <span class="info-val">
              {{ resolvedParcel.latitude }}, {{ resolvedParcel.longitude }}
              <span class="badge badge-green">Resolved</span>
            </span>
          </div>
          <div class="info-row">
            <span class="info-key">Zoning Code</span>
            <span class="info-val">
              {{ resolvedParcel.zoningCode }}
              <span class="badge badge-green">Resolved</span>
            </span>
          </div>
          <div class="info-row">
            <span class="info-key">Lot area</span>
            <span class="info-val">{{ resolvedParcel.lotArea }}</span>
          </div>
        </section>

        <section v-else-if="currentStep === 2" class="card">
          <div class="card-title">Knowledge sources</div>
          <div class="card-sub">
            These are the verified data sources your report will be based on. Override any URL if
            you have a more accurate source.
          </div>

          <template v-if="knowledgeSources.length">
            <template v-for="group in knowledgeSources" :key="group.name">
              <div class="section-label">{{ group.name }}</div>

              <div
                v-for="source in group.sources"
                :key="`${group.name}-${source.title}-${source.platform}`"
                class="source-card"
              >
                <div class="source-icon" :class="source.iconClass">
                  {{ source.icon }}
                </div>

                <div class="source-main">
                  <div class="source-title-row">
                    <div class="source-title">{{ source.title }}</div>

                    <span class="badge" :class="source.verified ? 'badge-green' : 'badge-amber'">
                      {{ source.verified ? "Verified" : "Unverified" }}
                    </span>
                  </div>

                  <input v-model="source.url" type="text" class="source-url-input" />

                  <div class="source-badges">
                    <span class="badge badge-gray">{{ source.platform }}</span>

                    <span
                      class="badge"
                      :class="
                        source.confidence?.startsWith('High')
                          ? 'badge-blue'
                          : source.confidence?.startsWith('Medium')
                            ? 'badge-amber'
                            : 'badge-gray'
                      "
                    >
                      {{ source.confidence }}
                    </span>

                    <span v-if="source.status" class="badge badge-gray">
                      {{ source.status }}
                    </span>
                  </div>
                  <!--
                  <div v-if="source.notes" class="source-notes">
                    {{ source.notes }}
                  </div>

                  <button
                    type="button"
                    class="override-link"
                    @click="source.isOverride = !source.isOverride"
                  >
                    {{ source.isOverride ? "Override active" : "Override URL" }}
                  </button>-->
                </div>
              </div>
            </template>
          </template>

          <div v-else class="empty-state">No knowledge sources found yet.</div>
        </section>

        <section v-else-if="currentStep === 3" class="card">
          <div class="card-title">Select report scope</div>
          <div class="card-sub">
            Choose which topics to include. Only selected topics will be researched and included in
            the final report.
          </div>

          <div class="check-grid">
            <button
              v-for="topic in scopeTopics"
              :key="topic.key"
              type="button"
              class="check-item"
              :class="{ checked: topic.selected }"
              @click="topic.selected = !topic.selected"
            >
              <div class="chk">
                <div class="chk-tick" />
              </div>
              <span>{{ topic.label }}</span>
            </button>
          </div>

          <div class="selection-count">
            {{ selectedTopicCount }} of {{ scopeTopics.length }} topics selected
          </div>
        </section>

        <section v-else class="report-step">
          <!--
          <div class="card">
            <div class="card-title">Generating report</div>
            <div class="card-sub">
              Analyzing ordinances and GIS data for each selected topic. This takes about 30–60
              seconds.
            </div>


            <div class="progress-list">
              <div v-for="item in progressItems" :key="item.label" class="prog-row">
                <div class="prog-icon" :class="progressIconClass(item.status)">
                  <svg
                    v-if="item.status === 'done'"
                    viewBox="0 0 10 8"
                    width="10"
                    height="10"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M1 4l3 3 5-6"
                      stroke="#1D9E75"
                      stroke-width="1.5"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  </svg>
                  <svg
                    v-else-if="item.status === 'spin'"
                    viewBox="0 0 16 16"
                    width="12"
                    height="12"
                    aria-hidden="true"
                  >
                    <circle cx="8" cy="8" r="6" class="spinner-circle" />
                  </svg>
                  <svg v-else viewBox="0 0 10 10" width="10" height="10" aria-hidden="true">
                    <circle cx="5" cy="5" r="3.5" class="wait-circle" />
                  </svg>
                </div>

                <span class="progress-label" :class="`progress-label-${item.status}`">{{
                  item.label
                }}</span>
              </div>
            </div>


            <div class="progress-bar-shell">
              <div class="progress-bar-fill" :style="{ width: `${reportProgress}%` }" />
            </div>
          </div>
          -->

          <div class="card">
            <div class="card-title findings-title">Findings so far</div>

            <div class="findings-grid">
              <div v-for="finding in findings" :key="finding.title" class="finding">
                <div class="finding-header">
                  <span class="finding-title">{{ finding.title }}</span>
                  <span class="badge" :class="finding.badgeClass">{{ finding.status }}</span>
                </div>
                <div class="finding-body">{{ finding.body }}</div>
                <div class="finding-source">{{ finding.source }}</div>
              </div>
            </div>
          </div>
        </section>

        <div v-if="currentStep === 1" class="notice-row">
          <div class="dot-amber" />
          <span>Not the right parcel?</span>
          <button type="button" class="inline-link" @click="manualOverride = !manualOverride">
            Override manually
          </button>
        </div>

        <Teleport to="body">
          <div v-if="isMapModalOpen" class="map-modal-overlay" @click.self="closeMapModal">
            <div class="map-modal">
              <div class="map-modal-header">
                <div class="map-modal-title">Parcel map</div>

                <button type="button" class="map-modal-close" @click="closeMapModal">✕</button>
              </div>

              <div class="map-modal-body">
                <ParcelGeoJsonMap
                  v-if="parcelMapPacket && isMapModalOpen"
                  :response-packet="parcelMapPacket"
                  :view-mode="mapViewMode"
                  height="75vh"
                  basemap="streets-vector"
                />
              </div>
            </div>
          </div>
        </Teleport>

        <div class="nav-row">
          <button v-if="currentStep > 0" type="button" class="nav-back" @click="backStep">
            ← Back
          </button>
          <span v-else />

          <div class="nav-actions">
            <button
              v-if="currentStep < steps.length - 1"
              type="button"
              class="primary-btn"
              @click="handleNext"
            >
              {{ nextButtonLabel }}
            </button>

            <button
              v-if="currentStep === steps.length - 1"
              type="button"
              class="secondary-btn"
              @click="saveDraft"
            >
              {{ isDraftSaved ? "Saved" : "Save Draft" }}
            </button>

            <button
              v-if="currentStep === steps.length - 1"
              type="button"
              :class="isDraftSaved ? 'primary-btn' : 'secondary-btn'"
              :disabled="!isDraftSaved"
              @click="handleGenerateReport"
            >
              Generate PDF Report
            </button>
          </div>
        </div>
      </div>
    </div>
  </AppShell>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from "vue";
import AppShell from "@/components/layout/AppShell.vue";
import { resolveParcel, extractByReportId, resolveByAddressDirect } from "@/api/parcelService";
import {
  saveGeneratedSir,
  locatorLookup,
  generateSir,
  saveFindingsDraft,
  generatePdf,
  downloadPdf,
} from "@/api/openaiService";
import ParcelGeoJsonMap from "@/components/gis/ParcelGeoJsonMap.vue";
import { json } from "stream/consumers";

// import Sirservice from "@/services/Sirservice";

type StepKey = "site" | "parcel" | "sources" | "scope" | "report";
type LookupMode = "address" | "parcel";
type ProgressStatus = "done" | "spin" | "wait";

interface StepItem {
  key: StepKey;
  label: string;
}

interface ScopeTopic {
  key: string;
  label: string;
  selected: boolean;
}

interface SourceItem {
  icon: string;
  iconClass: string;
  title: string;
  url: string;
  verified: boolean;
  confidence: string;
  platform: string;
  isOverride: boolean;
  status?: string;
  notes?: string | null;
}

interface SourceGroup {
  name: string;
  sources: SourceItem[];
}

const steps: StepItem[] = [
  { key: "site", label: "Site ID" },
  { key: "parcel", label: "Parcel confirm" },
  { key: "sources", label: "Sources" },
  { key: "scope", label: "Scope" },
  { key: "report", label: "Report" },
];

const currentStep = ref(0);
const siteLookupMode = ref<LookupMode>("address");
const isDirty = ref(true);
const isDraftSaved = ref(false);
const manualOverride = ref(false);
const parcelMapPacket = ref(null);
const isMapModalOpen = ref(false);
const mapViewMode = ref<"2d" | "3d">("2d");
const isConfirming = ref(false);
const isExtractingFacts = ref(false);
const isDisplayingSummary = ref(false);
const generatedReport = ref(null);
const verifiedResearchJson = ref(null);
const autoResolveAddress = ref(false);

//Manage mandatory fields
const isCountyStateRequired = computed(() => !autoResolveAddress.value);
const isStreetAddressRequired = computed(() => !form.parcelId?.trim());
const isParcelIdRequired = computed(() => !form.streetAddress?.trim());

const form = reactive({
  streetAddress: "",
  suite: "",
  zipCode: "",
  city: "",
  county: "dallas",
  state: "tx",
  parcelId: "99813640000350750",
  projectId: "PRJ-2024-0042",
  preparedBy: localStorage.getItem("name") || "Unknown preparer", // default to name from auth or "Unknown preparer"
});

const resolvedParcel = reactive({
  parcelId: "",
  cityJurisdiction: "",
  countyJurisdiction: "",
  zoningCode: "",
  lotArea: "",
  floodZone: "",
  ownerName: "",
  latitude: "",
  longitude: "",
});

const knowledgeSources = ref<SourceGroup[]>([]);

const scopeTopics = reactive<ScopeTopic[]>([
  { key: "site", label: "Existing Site Characteristics", selected: false },
  { key: "overall", label: "Overall Development", selected: true },
  { key: "zoning", label: "Planning / Zoning", selected: true },
  { key: "parking", label: "Parking requirements", selected: true },
  { key: "landscaping", label: "Landscaping requirements", selected: true },
  { key: "utilities", label: "Utility requirements", selected: false },

  { key: "fire", label: "Fire Plan Review", selected: false },
  { key: "public", label: "Public Works / DOT", selected: true },
  { key: "building", label: "Building Requirements", selected: false },
  { key: "permit", label: "Permit Summary", selected: false },
  { key: "landscaping", label: "Landscaping requirements", selected: true },

  { key: "overlay", label: "Overlay districts", selected: true },
]);

const progressItems = reactive([
  { status: "done" as ProgressStatus, label: "Parcel resolved — 2800 Post Oak Blvd, Houston TX" },
  {
    status: "done" as ProgressStatus,
    label: "Municode sources verified — Houston + Harris County",
  },
  { status: "done" as ProgressStatus, label: "GIS zoning data retrieved — GD General Development" },
  { status: "done" as ProgressStatus, label: "Zoning classification analyzed" },
  { status: "done" as ProgressStatus, label: "Permitted uses analyzed" },
  { status: "spin" as ProgressStatus, label: "Parking requirements — analyzing..." },
  { status: "wait" as ProgressStatus, label: "Setback requirements" },
  { status: "wait" as ProgressStatus, label: "Flood zone (AE) — review required" },
  { status: "wait" as ProgressStatus, label: "Building report document" },
]);

const findings = reactive([
  {
    title: "Zoning classification",
    status: "Compliant",
    badgeClass: "badge-green",
    body: "The subject property is zoned GD (General Development) under the City of Houston Code of Ordinances Chapter 42. This district permits a broad range of commercial, office, and mixed-use development.",
    source: "Source: library.municode.com/tx/houston — Ch. 42 §42-152",
  },
  {
    title: "Permitted uses",
    status: "Compliant",
    badgeClass: "badge-green",
    body: "Office, retail, restaurant, and hotel uses are all permitted by right in the GD district. No special use permit required for the proposed commercial office development.",
    source: "Source: library.municode.com/tx/houston — Ch. 42 §42-157",
  },
  {
    title: "Flood zone",
    status: "Needs review",
    badgeClass: "badge-amber",
    body: "Parcel falls within FEMA Flood Zone AE — base flood elevations determined. Development will require an Elevation Certificate and may require flood-proofing measures per Harris County regulations.",
    source: "Source: harriscountytx.gov/gis — FEMA FIRM Panel 48201C0465L",
  },
]);

const fullAddress = computed(() => {
  const addressParts = [form.streetAddress, form.suite]
    .filter(Boolean)
    .join(form.suite ? ", " : "");
  return `${addressParts}, ${form.city} ${form.state} ${form.zipCode}`.replace(" ,", ",");
});

const selectedTopicCount = computed(() => scopeTopics.filter((topic) => topic.selected).length);

const reportProgress = computed(() => {
  const doneWeight = progressItems.filter((item) => item.status === "done").length;
  const spinWeight = progressItems.filter((item) => item.status === "spin").length * 0.5;
  return Math.round(((doneWeight + spinWeight) / progressItems.length) * 100);
});

const generateReportButtonLabel = computed(() =>
  isDraftSaved.value ? "Report Saved" : "Generate Report",
);

const nextButtonLabel = computed(() => {
  if (currentStep.value === 1 && isConfirming.value) {
    return "Confirming Address & Getting URLs";
  }

  if (currentStep.value === 2 && isExtractingFacts.value) {
    return "Verifying sources and extracting facts...";
  }

  if (currentStep.value === 3 && isDisplayingSummary.value) {
    return "Generating verified findings...";
  }

  switch (currentStep.value) {
    case 0:
      return "Resolve jurisdiction →";
    case 1:
      return "Confirm parcel →";
    case 2:
      return "Confirm sources →";
    case 3:
      return "Generate Information →";
    default:
      return "Next";
  }
});

function goToStep(index: number): void {
  if (index <= currentStep.value) {
    currentStep.value = index;
  }
}

function backStep(): void {
  if (currentStep.value > 0) {
    currentStep.value -= 1;
  }
}

function openMapModal(): void {
  isMapModalOpen.value = true;
}

function closeMapModal(): void {
  isMapModalOpen.value = false;
}

function handleEsc(event: KeyboardEvent): void {
  if (event.key === "Escape" && isMapModalOpen.value) {
    closeMapModal();
  }
}

onMounted(() => {
  window.addEventListener("keydown", handleEsc);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", handleEsc);
});

async function handleNext(): Promise<void> {
  if (currentStep.value === 0) {
    if (!validateSiteIdentification()) {
      return;
    }

    await resolveParcelAndJurisdictions();
    currentStep.value += 1;
    return;
  }

  if (currentStep.value === 1) {
    isConfirming.value = true;

    try {
      await confirmParcelSelection();
      currentStep.value += 1;
    } finally {
      isConfirming.value = false;
    }

    return;
  }

  if (currentStep.value === 2) {
    isExtractingFacts.value = true;
    try {
      await verifyKnowledgeSources();
      currentStep.value += 1;
    } finally {
      isExtractingFacts.value = false;
    }

    return;
  }

  if (currentStep.value === 3) {
    isDisplayingSummary.value = true;
    try {
      await generateReportPreview();
      currentStep.value += 1;
    } finally {
      isDisplayingSummary.value = false;
    }

    return;
  }

  await saveDraft();
}

function validateSiteIdentification(): boolean {
  const hasStreetAddress = !!form.streetAddress?.trim();
  const hasParcelId = !!form.parcelId?.trim();

  if (!hasStreetAddress && !hasParcelId) {
    alert("Please enter either Street Address or Parcel ID.");
    return false;
  }

  if (!autoResolveAddress.value) {
    if (!form.county?.trim() || !form.state?.trim()) {
      alert("County and State are required when SIR address resolution is not selected.");
      return false;
    }
  }

  return true;
}

async function resolveParcelAndJurisdictions(): Promise<void> {
  if (!autoResolveAddress.value) {
    const payload = {
      address: form.streetAddress,
      zip: form.zipCode,
      city: form.city,
      state: form.state,
      county: form.county,
      parcelId: form.parcelId,
    };

    //Call address direct from parcel
    const addressResponse = await resolveByAddressDirect(payload);
    if (addressResponse.data.found) {
      parcelMapPacket.value = addressResponse.data;

      form.streetAddress = addressResponse.data.fullAddress;
      resolvedParcel.cityJurisdiction = form.city = addressResponse.data.city;
      resolvedParcel.countyJurisdiction = form.county = addressResponse.data.county;
      resolvedParcel.parcelId = form.parcelId = addressResponse.data.parcelNumber;
      resolvedParcel.zoningCode = addressResponse.data.zoningCode;
      resolvedParcel.ownerName = addressResponse.data.ownerName;
      //resolvedParcel.lotArea = addressResponse.data.lotAreaSqFt.toLocaleString() + " sq ft";
      resolvedParcel.floodZone = addressResponse.data.femaFloodZone ?? "No Data";
      resolvedParcel.latitude = addressResponse.data.latitude;
      resolvedParcel.longitude = addressResponse.data.longitude;
    } else {
      alert("Address could not be resolved using direct address lookup.");
    }

    //return;
  } else {
    const payload = {
      lookupMode: siteLookupMode.value,
      streetAddress: form.streetAddress,
      suite: form.suite,
      zipCode: form.zipCode,
      city: form.city,
      state: form.state,
      county: form.county,
      parcelId: form.parcelId,
      projectId: form.projectId,
      preparedBy: form.preparedBy,
    };

    const parcelResponse = await resolveParcel(payload);

    if (parcelResponse.data.found) {
      // save full packet for ParcelGeoJsonMap.vue
      parcelMapPacket.value = parcelResponse.data;

      form.streetAddress = parcelResponse.data.fullAddress;
      resolvedParcel.cityJurisdiction = form.city = parcelResponse.data.city;
      resolvedParcel.countyJurisdiction = parcelResponse.data.county;
      resolvedParcel.parcelId = parcelResponse.data.parcelNumber;
      resolvedParcel.zoningCode = parcelResponse.data.zoningCode;
      resolvedParcel.ownerName = parcelResponse.data.ownerName;
      resolvedParcel.lotArea = parcelResponse.data.lotAreaSqFt.toLocaleString() + " sq ft";
      resolvedParcel.floodZone = parcelResponse.data.femaFloodZone ?? "No Data";
      resolvedParcel.latitude = parcelResponse.data.latitude;
      resolvedParcel.longitude = parcelResponse.data.longitude;
      //alert(parcelResponse.data.femaFloodZone);
    } else {
      // handle not found case as needed, e.g. show error message or allow manual override
      alert(
        "Address could not be resolved to a parcel. Please check the input or try manual override.",
      );
    }
  }
}

async function confirmParcelSelection(): Promise<void> {
  const userId = localStorage.getItem("userId");
  isConfirming.value = true;

  const payload = {
    userId,
    projectName: form.projectId || "",
    siteAddress: form.streetAddress,
    parcelId: form.parcelId || "",
    city: form.city,
    county: form.county,
    stateCode: form.state,
    //zipCode: extractZip(resolvedParcel.fullAddress),
    proposedUse: "New commercial office building", // This would ideally come from user input
    buildingSize: resolvedParcel.lotArea.toString() || "",
    //constructionType: report?.constructionType || "",
    //jsonData: report ? JSON.stringify(report) : "{}",
  };

  try {
    const response = await saveGeneratedSir(payload); //API call to save the parcel information
    //console.log("Site Address Confirmed:", response.data);
    const savedReportId = response?.data?.sirReportId;
    //alert(JSON.stringify(response.data));
    if (!savedReportId) {
      throw new Error("Report saved but sirReportId was not returned.");
    } else {
      const lookupResponse = await locatorLookup(savedReportId); //API call to find the legit Municode and GIS sources based on the saved report ID

      const lookupData = lookupResponse?.data ?? lookupResponse;
      knowledgeSources.value = mapLookupResponseToKnowledgeSources(lookupData);

      //console.debug("locatorLookup response", lookupData);
      //console.debug("knowledgeSources mapped", knowledgeSources.value);

      localStorage.setItem("currentReportId", savedReportId);
    }
  } catch (error) {
    alert("Error confirming parcel: " + error.message);
    console.error("Error in confirmParcelSelection:", error);
  } finally {
    isConfirming.value = false;
  }
}

function toDisplayName(value?: string | null): string {
  if (!value) return "";
  return value
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

//Function to map Lookup response to knowledgeSources structure
function mapLookupResponseToKnowledgeSources(data: any): SourceGroup[] {
  const groups: SourceGroup[] = [];

  const municodeResults = data?.municodeLookup?.results ?? [];
  const gisLookup = data?.gisLookup;

  for (const item of municodeResults) {
    const groupName =
      item.city && item.city.trim() !== ""
        ? `${toDisplayName(item.city)}, ${item.stateAbbreviation}`
        : `${toDisplayName(item.county)} County, ${item.stateAbbreviation}`;

    groups.push({
      name: groupName,
      sources: [
        {
          icon: "MC",
          iconClass: "source-icon-blue",
          title: "Municipal code",
          url: item.bestUrl ?? item.municodeUrl ?? "",
          verified: item.patternUrlExists === true || item.status === "FoundViaPattern",
          confidence: item.aiConfidence
            ? `${item.aiConfidence} confidence`
            : item.status === "FoundViaPattern"
              ? "High confidence"
              : "Medium confidence",
          platform: "Municode",
          isOverride: false,
          status: item.status,
          notes: item.aiNotes ?? null,
        },
      ],
    });
  }

  if (gisLookup) {
    const groupName =
      gisLookup.city && gisLookup.city.trim() !== ""
        ? `${toDisplayName(gisLookup.city)}, ${gisLookup.stateAbbreviation}`
        : `${toDisplayName(gisLookup.county)} County, ${gisLookup.stateAbbreviation}`;

    const gisSource: SourceItem = {
      icon: "GIS",
      iconClass: "source-icon-teal",
      title: "GIS portal",
      url:
        gisLookup.restEndpointUrl ||
        gisLookup.featureServiceUrl ||
        gisLookup.wmsUrl ||
        gisLookup.metadataUrl ||
        gisLookup.baseUrl ||
        "",
      verified: gisLookup.urlVerified === true,
      confidence: gisLookup.aiConfidence
        ? `${gisLookup.aiConfidence} confidence`
        : gisLookup.found
          ? "Medium confidence"
          : "Low confidence",
      platform: gisLookup.portalName || gisLookup.portalType || "GIS",
      isOverride: false,
      status: gisLookup.status,
      notes: gisLookup.aiNotes ?? null,
    };

    const existingGroup = groups.find((g) => g.name === groupName);

    if (existingGroup) {
      existingGroup.sources.push(gisSource);
    } else {
      groups.push({
        name: groupName,
        sources: [gisSource],
      });
    }
  }

  return groups;
}

//function to verify knowledge
//Call to extract facts
async function verifyKnowledgeSources(): Promise<void> {
  try {
    const reportid = localStorage.getItem("currentReportId");
    await extractByReportId(reportid || ""); //API call to extract facts
  } catch (error) {
    alert("Error verifying knowledge sources: " + error.message);
    console.error("Error in verifyKnowledgeSources:", error);
  } finally {
    isExtractingFacts.value = false;
  }
}

async function generateReportPreview(): Promise<void> {
  const reportId = localStorage.getItem("currentReportId");

  const payload = {
    parcelId: resolvedParcel.parcelId,
    siteAddress: form.streetAddress,
    city: resolvedParcel.cityJurisdiction,
    county: resolvedParcel.countyJurisdiction,
    //stateCode:        resolvedParcel.state,
    //zipCode:          resolvedParcel.zipCode,
    projectName: form.projectId,
    //proposedUse:      form.proposedUse,
    buildingSize: resolvedParcel.lotArea.toString(),
    //constructionType: form.constructionType,
    selectedTopics: scopeTopics.filter((t) => t.selected).map((t) => t.key),
  };

  try {
    const response = await generateSir(payload, reportId, "Demo");
    const data = response.data;

    // Store for save + PDF steps
    generatedReport.value = data.report;
    verifiedResearchJson.value = data.verifiedResearchJson;

    // Parse verified research for source lookup
    let extractedFacts: any[] = [];
    if (data.verifiedResearchJson) {
      try {
        const research = JSON.parse(
          typeof data.verifiedResearchJson === "string"
            ? data.verifiedResearchJson
            : JSON.stringify(data.verifiedResearchJson),
        );
        extractedFacts = research.extractedFacts ?? [];
      } catch (e) {
        console.warn("Could not parse verifiedResearchJson", e);
      }
    }

    // Helper — find source URL for a section + factKey
    const getSource = (section: string, factKey: string): string => {
      const fact = extractedFacts.find((f) => f.section === section && f.factKey === factKey);
      return fact?.sourceUrl ?? "";
    };

    // Helper — determine badge based on value
    const getBadge = (value: string): { status: string; badgeClass: string } => {
      if (!value || value === "Needs verification")
        return { status: "Needs Verification", badgeClass: "badge-warning" };
      if (value.startsWith("Preliminary -") || value.startsWith("Likely -"))
        return { status: "Preliminary", badgeClass: "badge-info" };
      return { status: "Verified", badgeClass: "badge-success" };
    };

    const sir = data.report?.siteInvestigationReport;
    if (!sir) return;

    const mapped = [
      // Existing Site Characteristics
      {
        title: "Parcel / Space Size",
        body: sir.existingSiteCharacteristics?.parcelOrSpaceSize,
        source: "",
        ...getBadge(sir.existingSiteCharacteristics?.parcelOrSpaceSize),
      },

      // Planning / Zoning
      {
        title: "Zoning Classification",
        body: sir.planningZoning?.presentZoningClassification,
        source: getSource("planningZoning", "presentZoningClassification"),
        ...getBadge(sir.planningZoning?.presentZoningClassification),
      },
      {
        title: "Setback Requirements",
        body: sir.planningZoning?.setbackRequirements,
        source: getSource("planningZoning", "setbackRequirements"),
        ...getBadge(sir.planningZoning?.setbackRequirements),
      },
      {
        title: "Public Hearings",
        body: sir.planningZoning?.publicHearingsAndSchedule,
        source: getSource("planningZoning", "publicHearingsAndSchedule"),
        ...getBadge(sir.planningZoning?.publicHearingsAndSchedule),
      },
      {
        title: "Overlay District",
        body: sir.planningZoning?.overlayDistrict,
        source: getSource("planningZoning", "overlayDistrict"),
        ...getBadge(sir.planningZoning?.overlayDistrict),
      },

      // Parking
      {
        title: "Parking Requirements",
        body: sir.parking?.parkingRequirements,
        source: getSource("parking", "parkingRequirements"),
        ...getBadge(sir.parking?.parkingRequirements),
      },
      {
        title: "Drive Aisle Width",
        body: sir.parking?.driveAisleWidth,
        source: getSource("parking", "driveAisleWidth"),
        ...getBadge(sir.parking?.driveAisleWidth),
      },
      {
        title: "Space Size (Std. & HC)",
        body: sir.parking?.requiredSpaceSizeStandardAndHC,
        source: getSource("parking", "requiredSpaceSizeStandardAndHC"),
        ...getBadge(sir.parking?.requiredSpaceSizeStandardAndHC),
      },
      {
        title: "Parking Lot Striping",
        body: sir.parking?.codeRequirementForParkingLotStriping,
        source: getSource("parking", "codeRequirementForParkingLotStriping"),
        ...getBadge(sir.parking?.codeRequirementForParkingLotStriping),
      },
      {
        title: "Bicycle Parking",
        body: sir.parking?.bicycleParkingRequired,
        source: getSource("parking", "bicycleParkingRequired"),
        ...getBadge(sir.parking?.bicycleParkingRequired),
      },

      // Landscaping
      {
        title: "Landscaping Requirements",
        body: sir.landscaping?.landscapingRequirements,
        source: getSource("landscaping", "landscapingRequirements"),
        ...getBadge(sir.landscaping?.landscapingRequirements),
      },
      {
        title: "Buffer Requirements",
        body: sir.landscaping?.bufferRequirements,
        source: getSource("landscaping", "bufferRequirements"),
        ...getBadge(sir.landscaping?.bufferRequirements),
      },
      {
        title: "Irrigation Requirements",
        body: sir.landscaping?.irrigationRequirements,
        source: getSource("landscaping", "irrigationRequirements"),
        ...getBadge(sir.landscaping?.irrigationRequirements),
      },
      {
        title: "Dumpster Requirements",
        body: sir.landscaping?.dumpsterRequirements,
        source: getSource("landscaping", "dumpsterRequirements"),
        ...getBadge(sir.landscaping?.dumpsterRequirements),
      },

      // Permits
      {
        title: "Permits Required",
        body: Array.isArray(sir.permitSummary?.permitsRequired)
          ? sir.permitSummary.permitsRequired.join(", ")
          : sir.permitSummary?.permitsRequired,
        source: getSource("permitSummary", "permitsRequired"),
        ...getBadge(sir.permitSummary?.permitsRequired?.[0]),
      },
      {
        title: "Submittal Process & Timeline",
        body: sir.permitSummary?.submittalProcessAndReviewTimelineForEach,
        source: getSource("permitSummary", "submittalProcessAndReviewTimeline"),
        ...getBadge(sir.permitSummary?.submittalProcessAndReviewTimelineForEach),
      },
      {
        title: "Fees Required",
        body: sir.permitSummary?.feesRequired,
        source: getSource("permitSummary", "feesRequired"),
        ...getBadge(sir.permitSummary?.feesRequired),
      },

      // Utilities
      {
        title: "Water Agency",
        body: sir.utilities?.water?.agencyNameAndContactInfo?.agencyName,
        source: "",
        ...getBadge(sir.utilities?.water?.agencyNameAndContactInfo?.agencyName),
      },
      {
        title: "Sewer Agency",
        body: sir.utilities?.sanitarySewer?.agencyNameAndContactInfo?.agencyName,
        source: "",
        ...getBadge(sir.utilities?.sanitarySewer?.agencyNameAndContactInfo?.agencyName),
      },

      // Stormwater / Erosion
      {
        title: "Stormwater NOI Required",
        body: sir.stormwater?.noiRequired,
        source: "",
        ...getBadge(sir.stormwater?.noiRequired),
      },
      {
        title: "Erosion Control NOI Required",
        body: sir.erosionControl?.noiRequired,
        source: "",
        ...getBadge(sir.erosionControl?.noiRequired),
      },
    ];

    findings.splice(0, findings.length, ...mapped);

    console.debug("generateReportPreview response", data);
  } finally {
    isDisplayingSummary.value = false;
  }
}

async function saveDraft(): Promise<void> {
  const payload = {
    sirReportId: localStorage.getItem("currentReportId") || "",
    userId: localStorage.getItem("userId") || "",
    jsonData: JSON.stringify(generatedReport.value),
  };

  //alert(JSON.stringify(payload));
  await saveFindingsDraft(payload);
  // await Sirservice.saveDraft(payload);

  isDirty.value = false;
  isDraftSaved.value = true;
  console.debug("saveDraft payload", payload);
}

async function handleGenerateReport(): Promise<void> {
  const reportId = localStorage.getItem("currentReportId");

  try {
    // Step 1 — generate and upload to blob
    await generatePdf(reportId, generatedReport.value);

    // Step 2 — download from blob
    const downloadResult = await downloadPdf(reportId);

    // Step 3 — trigger browser download
    const url = window.URL.createObjectURL(new Blob([downloadResult.data]));
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `sir-report-${reportId}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  } catch (error) {
    console.error("PDF generation failed", error);
  }
}

function progressIconClass(status: ProgressStatus): string {
  if (status === "done") return "prog-done";
  if (status === "spin") return "prog-spin";
  return "prog-wait";
}
</script>

<style scoped>
.sir-page {
  height: 100%;
  padding: 24px;
  background: #f6f8fb;
}

.sir-app {
  max-width: 1100px;
  margin: 0 auto;
  background: #eef2f6;
  border-radius: 16px;
  padding: 24px;
  font-family:
    Inter,
    system-ui,
    -apple-system,
    BlinkMacSystemFont,
    "Segoe UI",
    sans-serif;
}

.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24px;
}

.topbar-title {
  font-size: 13px;
  font-weight: 500;
  color: #5f6b7a;
}

.topbar-badge {
  font-size: 11px;
  background: #fff;
  border: 1px solid #d7dee8;
  border-radius: 10px;
  padding: 3px 10px;
  color: #798491;
}

.stepper {
  display: flex;
  align-items: center;
  margin-bottom: 28px;
}

.step-item {
  display: flex;
  align-items: center;
  flex-shrink: 0;
}

.step-circle {
  width: 28px;
  height: 28px;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 600;
  border: 1px solid #d7dee8;
  background: #fff;
  color: #798491;
}

.step-circle.active {
  background: #185fa5;
  border-color: #185fa5;
  color: #fff;
}

.step-circle.done {
  background: #1d9e75;
  border-color: #1d9e75;
  color: #fff;
}

.step-circle.clickable {
  cursor: pointer;
}

.step-label {
  font-size: 11px;
  color: #798491;
  margin-left: 6px;
  white-space: nowrap;
}

.step-label.active {
  color: #1d2733;
  font-weight: 600;
}

.step-label.done {
  color: #1d9e75;
}

.step-line {
  flex: 1;
  height: 1px;
  background: #d7dee8;
  margin: 0 8px;
}

.step-line.done {
  background: #1d9e75;
}

.card {
  background: #fff;
  border: 1px solid #d7dee8;
  border-radius: 16px;
  padding: 20px 24px;
  margin-bottom: 16px;
}

.card-title {
  font-size: 15px;
  font-weight: 600;
  color: #1d2733;
  margin-bottom: 4px;
}

.card-sub {
  font-size: 13px;
  color: #5f6b7a;
  margin-bottom: 16px;
  line-height: 1.5;
}

.field-label,
.section-label {
  display: block;
  font-size: 12px;
  color: #5f6b7a;
  margin-bottom: 5px;
  font-weight: 600;
}

.checkbox-label {
  display: inline-block;
  margin-left: 6px;
  vertical-align: top;
  font-size: 12px;
  color: #5f6b7a;
  font-weight: 600;
}

.field-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 12px;
  margin-bottom: 12px;
}

.field-row-3 {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr);
  gap: 12px;
  margin-bottom: 12px;
}

.field-stack {
  margin-bottom: 16px;
}

.field-input,
.source-url-input {
  width: 100%;
  border: 1px solid #d7dee8;
  border-radius: 10px;
  padding: 10px 12px;
  font-size: 13px;
  color: #1d2733;
  background: #fff;
}

.field-input:focus,
.source-url-input:focus {
  outline: none;
  border-color: #185fa5;
  box-shadow: 0 0 0 3px rgba(24, 95, 165, 0.12);
}

.tab-row {
  display: flex;
  margin-bottom: 16px;
  border: 1px solid #d7dee8;
  border-radius: 10px;
  overflow: hidden;
}

.tab {
  flex: 1;
  padding: 8px;
  font-size: 13px;
  text-align: center;
  cursor: pointer;
  background: #fff;
  color: #5f6b7a;
  border: 0;
}

.tab.active {
  background: #eef2f6;
  color: #1d2733;
  font-weight: 600;
}

.tab + .tab {
  border-left: 1px solid #d7dee8;
}

.divider {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 12px 0;
  font-size: 12px;
  color: #798491;
}

.divider::before,
.divider::after {
  content: "";
  flex: 1;
  height: 1px;
  background: #d7dee8;
}

.badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  padding: 3px 9px;
  border-radius: 999px;
  font-weight: 600;
}

.badge-green {
  background: #e1f5ee;
  color: #085041;
}

.badge-amber {
  background: #faeeda;
  color: #633806;
}

.badge-blue {
  background: #e6f1fb;
  color: #0c447c;
}

.badge-gray {
  background: #f1efe8;
  color: #444441;
}

.map-shell {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 14px;
}

.map-shell-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.map-shell-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.map-shell-title {
  font-size: 14px;
  font-weight: 600;
  color: #1d2733;
}

.map-mode-btn,
.map-expand-btn {
  border: 1px solid #d7dee8;
  background: #fff;
  color: #1d2733;
  border-radius: 10px;
  padding: 8px 12px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.map-mode-btn:hover,
.map-expand-btn:hover {
  background: #f6f8fb;
}

.map-mode-btn.active {
  background: #e6f1fb;
  border-color: #9bbbe0;
  color: #0c447c;
}

.map-placeholder {
  background: #eef2f6;
  border: 1px solid #d7dee8;
  border-radius: 10px;
  min-height: 280px;
  display: flex;
  align-items: stretch;
  justify-content: stretch;
  position: relative;
  overflow: hidden;
}

.map-modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 3000;
  background: rgba(15, 23, 42, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.map-modal {
  width: min(1100px, 96vw);
  height: min(82vh, 900px);
  background: #fff;
  border-radius: 18px;
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.25);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.map-modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 18px;
  border-bottom: 1px solid #d7dee8;
}

.map-modal-title {
  font-size: 16px;
  font-weight: 700;
  color: #1d2733;
}

.map-modal-close {
  border: 0;
  background: transparent;
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
  color: #5f6b7a;
}

.map-modal-body {
  flex: 1;
  min-height: 0;
  padding: 12px;
}

.map-grid {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0.35;
}

.map-grid line {
  stroke: #d7dee8;
  stroke-width: 0.5;
}

.parcel-box {
  fill: #b5d4f4;
  stroke: #185fa5;
  stroke-width: 1;
  opacity: 0.7;
}

.map-pin {
  width: 14px;
  height: 14px;
  border-radius: 50% 50% 50% 0;
  background: #185fa5;
  transform: rotate(-45deg);
  position: absolute;
  top: 50%;
  left: 50%;
  margin: -7px 0 0 -7px;
}

.map-pin::after {
  content: "";
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: #fff;
  position: absolute;
  top: 4px;
  left: 4px;
}

.info-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 0;
  border-bottom: 1px solid #d7dee8;
  font-size: 13px;
}

.info-row:last-child {
  border-bottom: 0;
}

.info-key {
  color: #5f6b7a;
}

.info-val {
  color: #1d2733;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 6px;
  text-align: right;
}

.notice-row {
  background: #eef2f6;
  border: 1px solid #d7dee8;
  border-radius: 10px;
  padding: 10px 14px;
  font-size: 12px;
  color: #5f6b7a;
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.dot-amber {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: #ba7517;
  flex-shrink: 0;
}

.inline-link,
.override-link {
  font-size: 11px;
  color: #5f6b7a;
  text-decoration: underline;
  background: transparent;
  border: 0;
  padding: 0;
  cursor: pointer;
}

.source-card {
  border: 1px solid #d7dee8;
  border-radius: 10px;
  padding: 12px 14px;
  margin-bottom: 10px;
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.source-main {
  flex: 1;
  min-width: 0;
}

.source-icon {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 700;
  flex-shrink: 0;
}

.source-icon-blue {
  background: #e6f1fb;
  color: #0c447c;
}

.source-icon-teal {
  background: #e1f5ee;
  color: #085041;
}

.source-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 8px;
}

.source-title {
  font-size: 13px;
  font-weight: 600;
  color: #1d2733;
}

.source-badges {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
  margin-top: 8px;
}

.check-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-bottom: 4px;
}

.check-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 12px;
  border: 1px solid #d7dee8;
  border-radius: 10px;
  cursor: pointer;
  font-size: 13px;
  color: #1d2733;
  background: #fff;
  text-align: left;
}

.check-item.checked {
  border-color: #185fa5;
  background: #e6f1fb;
}

.chk {
  width: 16px;
  height: 16px;
  border-radius: 4px;
  border: 1px solid #aab6c3;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.check-item.checked .chk {
  background: #185fa5;
  border-color: #185fa5;
}

.chk-tick {
  width: 8px;
  height: 5px;
  border-left: 1.5px solid #fff;
  border-bottom: 1.5px solid #fff;
  transform: rotate(-45deg) translate(1px, -1px);
  display: none;
}

.check-item.checked .chk-tick {
  display: block;
}

.selection-count {
  font-size: 12px;
  color: #798491;
  margin-top: 10px;
}

.progress-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 16px;
}

.prog-row {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
}

.prog-icon {
  width: 20px;
  height: 20px;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.prog-done {
  background: #e1f5ee;
}

.prog-spin {
  background: #e6f1fb;
}

.prog-wait {
  background: #eef2f6;
}

.spinner-circle {
  stroke: #185fa5;
  stroke-width: 2;
  fill: none;
  stroke-dasharray: 20 18;
}

.wait-circle {
  stroke: #aab6c3;
  stroke-width: 1;
  fill: none;
}

.progress-label-done {
  color: #1d2733;
}

.progress-label-spin {
  color: #185fa5;
}

.progress-label-wait {
  color: #798491;
}

.progress-bar-shell {
  height: 4px;
  background: #eef2f6;
  border-radius: 999px;
  overflow: hidden;
}

.progress-bar-fill {
  height: 100%;
  background: #1d9e75;
  border-radius: 999px;
}

.findings-title {
  margin-bottom: 12px;
}

.findings-grid {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.finding {
  border: 1px solid #d7dee8;
  border-radius: 10px;
  padding: 12px 14px;
}

.finding-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 6px;
}

.finding-title {
  font-size: 13px;
  font-weight: 600;
  color: #1d2733;
}

.finding-body {
  font-size: 12px;
  color: #5f6b7a;
  line-height: 1.5;
  margin-bottom: 6px;
}

.finding-source {
  display: block;
  font-size: 11px;
  font-style: italic;
  color: #6c8fb3;
  margin-top: 4px;
  opacity: 0.9;
}
.empty-state {
  padding: 18px 0 6px;
  color: #798491;
  font-size: 14px;
}

.nav-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 8px;
}

.nav-back {
  font-size: 13px;
  color: #5f6b7a;
  background: transparent;
  border: 0;
  cursor: pointer;
  padding: 7px 0;
}

.primary-btn {
  background: #185fa5;
  color: #fff;
  border: 0;
  border-radius: 10px;
  padding: 10px 14px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.tick-svg {
  width: 10px;
  height: 10px;
}

.m-top {
  margin-top: 12px;
}

@media (max-width: 900px) {
  .field-row,
  .field-row-3,
  .check-grid {
    grid-template-columns: 1fr;
  }

  .stepper {
    overflow-x: auto;
    padding-bottom: 8px;
  }

  .info-row,
  .source-title-row,
  .finding-header,
  .nav-row,
  .map-shell-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .info-val {
    text-align: left;
  }

  .map-modal-overlay {
    padding: 12px;
  }

  .map-modal {
    width: 100%;
    height: 88vh;
  }
}

.nav-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.secondary-btn {
  height: 42px;
  padding: 0 18px;
  border-radius: 10px;
  border: 1px solid #d7dee8;
  background: #fff;
  color: #425466;
  font-weight: 600;
  cursor: pointer;
}

.secondary-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.badge-success {
  background: #3a7c22;
  color: white;
}
.badge-warning {
  background: #f59e0b;
  color: white;
}
.badge-info {
  background: #3b82f6;
  color: white;
}

.required-asterisk {
  color: #d93025;
  margin-left: 3px;
  font-weight: 700;
}
</style>
