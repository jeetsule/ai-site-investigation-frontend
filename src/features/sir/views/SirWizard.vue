<template>
  <AppShell
    active-key="new-sir"
    title="SIR Wizard"
    :footer-right="`${currentStep + 1} / ${steps.length}`"
  >
    <div class="sir-page">
      <div class="sir-app">
        <!-- Top bar -->
        <div class="topbar">
          <span class="topbar-title">New site investigation report</span>
          <span class="topbar-badge">{{ isDirty ? "Draft — unsaved" : "Draft" }}</span>
        </div>

        <!-- Coverage note (Step 1 only) -->
        <div v-if="currentStep === 0" class="coverage-note" role="note">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9" /><path d="M12 11v5" /><path d="M12 8h.01" />
          </svg>
          <span>
            <strong>Limited coverage (pilot).</strong> {{ coverageText }}
          </span>
        </div>

        <!-- Stepper -->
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
                <template v-else>{{ index + 1 }}</template>
              </button>
              <span
                class="step-label"
                :class="{ active: index === currentStep, done: index < currentStep }"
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

        <!-- ── Step 1: Parcel info ─────────────────────────────────────────── -->
        <section v-if="currentStep === 0" class="card">
          <div class="card-title">Parcel information</div>
          <div class="card-sub">
            Enter the parcel details. The PM is expected to have this information prior to starting
            the report. Fields marked * are required.
          </div>

          <div class="field-row-3">
            <div>
              <label class="field-label"
                >Parcel ID / APN <span class="required-asterisk">*</span></label
              >
              <input
                v-model="form.parcelId"
                type="text"
                class="field-input"
                placeholder="e.g. 0700324000036001"
              />
            </div>
            <div>
              <label class="field-label">Project name</label>
              <input
                v-model="form.projectName"
                type="text"
                class="field-input"
                placeholder="Optional"
              />
            </div>
            <div>
              <label class="field-label">Zip code</label>
              <input v-model="form.zipCode" type="text" class="field-input" placeholder="Optional" />
            </div>
          </div>

          <div class="field-row-3">
            <div>
              <label class="field-label">City</label>
              <input
                v-model="form.city"
                type="text"
                class="field-input"
                placeholder="Leave blank if unincorporated"
              />
            </div>
            <div class="county-field">
              <label class="field-label"
                >County name only <span class="required-asterisk">*</span></label
              >
              <input
                v-model="form.county"
                type="text"
                class="field-input"
                :class="{ 'field-input-error': countyErrorMessage }"
                placeholder="e.g. Jefferson (no 'County' suffix)"
                autocomplete="off"
                @focus="showCountyDropdown = true"
                @input="showCountyDropdown = true"
                @blur="onCountyBlur"
              />
              <ul v-if="showCountyDropdown && countySearchResults.length" class="county-dropdown">
                <li
                  v-for="c in countySearchResults"
                  :key="`${c.name}-${c.state}`"
                  class="county-dropdown-item"
                  @mousedown.prevent="selectCounty(c)"
                >
                  {{ c.name }}<span v-if="c.state" class="county-dropdown-state"> · {{ c.state }}</span>
                </li>
              </ul>
              <div v-if="countyErrorMessage" class="field-error">{{ countyErrorMessage }}</div>
              <div v-else-if="countyLoading" class="field-hint">Loading counties…</div>
            </div>
            <div>
              <label class="field-label">State <span class="required-asterisk">*</span></label>
              <input
                v-model="form.state"
                type="text"
                class="field-input"
                placeholder="e.g. AL"
                maxlength="2"
              />
            </div>
          </div>

          <!-- Jurisdiction: inside city limits or unincorporated county -->
          <div class="jurisdiction-block">
            <label class="field-label"
              >Whose zoning applies? <span class="required-asterisk">*</span></label
            >
            <div class="jurisdiction-choice">
              <label class="radio-option">
                <input v-model="form.jurisdictionKind" type="radio" value="city" :disabled="isJurisdictionLocked" />
                Inside city / town limits
              </label>
              <label class="radio-option">
                <input v-model="form.jurisdictionKind" type="radio" value="county" :disabled="isJurisdictionLocked" />
                Unincorporated {{ form.county ? `${form.county} County` : "county" }}
              </label>
            </div>
            <div class="field-hint">
              Not sure? Check city limits on the county GIS map. A city address doesn't always mean
              inside city limits.
            </div>

            <div v-if="form.jurisdictionKind === 'city'" class="city-picker">
              <div v-if="!canLoadCities" class="field-hint">Select the county first.</div>
              <template v-else>
                <select
                  v-model="form.cityMunicipalityId"
                  class="field-input city-select"
                  :disabled="citiesLoading || isJurisdictionLocked"
                  @change="onCitySelected"
                >
                  <option :value="null" disabled>
                    {{ citiesLoading ? "Loading cities…" : "— Select city / town —" }}
                  </option>
                  <option
                    v-for="c in cities"
                    :key="c.municipalityId"
                    :value="c.municipalityId"
                    :disabled="!c.hasOrdinance"
                  >
                    {{ c.name }}{{ cityOptionSuffix(c) }}
                  </option>
                </select>
                <button
                  v-if="allowAddCity && !isJurisdictionLocked && !addCity.open"
                  type="button"
                  class="link-btn"
                  @click="openAddCity"
                >
                  + Add a city / town
                </button>
                <div v-if="!allowAddCity && !isJurisdictionLocked" class="admin-notice">
                  City or town not listed, or shown as <em>no ordinance on file</em>? Contact your
                  administrator to add it. A report for a site inside city limits can't be generated
                  until the city's ordinance is on file.
                </div>
                <div v-if="citiesLoadFailed" class="field-error">
                  Could not load cities for this county.
                </div>
              </template>

              <!-- Add a city -->
              <div v-if="allowAddCity && addCity.open" class="add-city-panel">
                <div class="add-city-title">Add a city / town in {{ form.county }} County, {{ form.state }}</div>
                <div class="add-city-row">
                  <select v-model="addCity.type" class="field-input add-city-type">
                    <option value="City">City of</option>
                    <option value="Town">Town of</option>
                    <option value="Village">Village of</option>
                  </select>
                  <input
                    v-model="addCity.name"
                    type="text"
                    class="field-input"
                    placeholder="e.g. Weaverville"
                    @keyup.enter="findOrdinance"
                  />
                  <button
                    type="button"
                    class="primary-btn"
                    :disabled="addCity.searching || !addCity.name.trim()"
                    @click="findOrdinance"
                  >
                    {{ addCity.searching ? "Searching… (up to a minute)" : "Find ordinance" }}
                  </button>
                </div>

                <div v-if="addCity.error" class="field-error">{{ addCity.error }}</div>

                <div v-if="addCity.result" class="add-city-result">
                  <div v-if="addCity.result.similarExisting?.length" class="portal-warning">
                    Already on file:
                    <button
                      v-for="c in addCity.result.similarExisting"
                      :key="c.municipalityId"
                      type="button"
                      class="link-btn"
                      @click="useExistingCity(c.municipalityId)"
                    >
                      {{ c.name }}
                    </button>
                    — use one of these if it's the same place.
                  </div>

                  <div class="add-city-found">
                    <strong>{{ addCity.result.name }}, {{ form.state }}</strong>
                    <span v-if="addCity.result.found">
                      — {{ addCity.result.publisher }} · AI confidence:
                      <span :class="confidenceClass">{{ addCity.result.confidence || "Unknown" }}</span>
                    </span>
                    <span v-else> — no ordinance found automatically.</span>
                  </div>
                  <div v-if="addCity.result.notes" class="field-hint">{{ addCity.result.notes }}</div>

                  <label class="checkbox-option">
                    <input v-model="addCity.usesCountyOrdinance" type="checkbox" />
                    This {{ addCity.type.toLowerCase() }} uses {{ form.county }} County's zoning instead of its own
                  </label>

                  <template v-if="!addCity.usesCountyOrdinance">
                    <label class="field-label">Zoning ordinance URL</label>
                    <input
                      v-model="addCity.url"
                      type="url"
                      class="field-input"
                      placeholder="Paste the ordinance link if none was found"
                    />
                    <a v-if="addCity.url" :href="addCity.url" target="_blank" rel="noopener" class="portal-url">
                      Open the ordinance ↗
                    </a>
                    <label class="checkbox-option">
                      <input v-model="addCity.checked" type="checkbox" />
                      I opened the link and it is {{ addCity.result.name }}'s code of ordinances
                    </label>
                  </template>

                  <div class="add-city-actions">
                    <button
                      type="button"
                      class="primary-btn"
                      :disabled="!canConfirmCity || addCity.saving"
                      @click="confirmCity"
                    >
                      {{ addCity.saving ? "Saving…" : "Use this ordinance" }}
                    </button>
                    <button type="button" class="secondary-btn" @click="closeAddCity">Cancel</button>
                  </div>
                  <div class="field-hint">
                    Saved as PM-confirmed; an admin reviews new cities. The first report for a new city
                    takes about 10 minutes while its ordinance is read.
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="field-row-3">
            <div>
              <label class="field-label">Site address</label>
              <input
                v-model="form.siteAddress"
                type="text"
                class="field-input"
                placeholder="Optional"
              />
            </div>
            <div>
              <label class="field-label"
                >Proposed use <span class="required-asterisk">*</span></label
              >
              <select
                v-model="form.propertyTypeId"
                class="field-input property-type-select"
                :disabled="propertyTypesLoading || isPropertyTypeLocked"
              >
                <option :value="null" disabled>
                  {{ propertyTypesLoading ? "Loading…" : "— Select —" }}
                </option>
                <option
                  v-for="pt in propertyTypes"
                  :key="pt.propertyTypeId"
                  :value="pt.propertyTypeId"
                  :disabled="!isEnabledPropertyType(pt)"
                >
                  {{ pt.displayName }}{{ isEnabledPropertyType(pt) ? "" : " (Coming soon)" }}
                </option>
              </select>
              <div v-if="propertyTypesLoadFailed" class="field-error">
                Could not load property types. Refresh the page to try again.
              </div>
              <div v-else-if="isPropertyTypeLocked" class="field-hint">
                Locked after the report is created.
              </div>
            </div>
            <div>
              <label class="field-label">{{ sizeLabel }}</label>
              <input
                v-model="form.proposedSize"
                type="number"
                min="0"
                step="any"
                class="field-input"
                placeholder="e.g. 10640"
              />
            </div>
          </div>

          <div class="field-row-3">
            <div>
              <label class="field-label">Zoning district</label>
              <input
                v-model="form.zoningDistrict"
                type="text"
                class="field-input"
                placeholder="e.g. C-1"
                maxlength="20"
              />
              <div class="field-hint">
                From the county zoning map. Used to pull that district's setbacks, height and lot rules.
              </div>
            </div>
          </div>
        </section>

        <!-- What happens next (Step 1 only) -->
        <div v-if="currentStep === 0" class="next-steps" aria-label="What happens next">
          <div class="next-step">
            <span class="next-step-icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M6 3h9l4 4v14H6z" /><path d="M14 3v5h5" /><path d="M9 13h7M9 17h7" />
              </svg>
            </span>
            <div>
              <div class="next-step-title">Reads the official sources</div>
              <div class="next-step-text">The county's zoning ordinance and GIS layers, not general web results.</div>
            </div>
          </div>
          <div class="next-step">
            <span class="next-step-icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M10 14l-3 3a3 3 0 0 1-4-4l3-3" /><path d="M14 10l3-3a3 3 0 0 1 4 4l-3 3" /><path d="M9 15l6-6" />
              </svg>
            </span>
            <div>
              <div class="next-step-title">Cites every value</div>
              <div class="next-step-text">Setbacks, parking and permitted uses link to their ordinance section.</div>
            </div>
          </div>
          <div class="next-step">
            <span class="next-step-icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
              </svg>
            </span>
            <div>
              <div class="next-step-title">Your PM reviews it</div>
              <div class="next-step-text">Edit any field before the final PDF is produced.</div>
            </div>
          </div>
        </div>

        <!-- ── Step 2: Review & edit ──────────────────────────────────────── -->
        <section v-else-if="currentStep === 1" class="report-step">
          <!-- Generating state -->
          <div v-if="isGenerating" class="generating-state card">
            <div class="card-title">
              Generating report<span class="loading-dots"><span>.</span><span>.</span><span>.</span></span>
            </div>
            <div class="agent-status">
              <span class="agent-status-icon">✦</span>
              <Transition name="fade" mode="out-in">
                <span :key="generatingStatus">{{ generatingStatus }}</span>
              </Transition>
            </div>
            <div class="progress-bar-shell">
              <div class="progress-bar-fill" :style="{ width: `${reportProgress}%` }" />
            </div>
            <div class="generating-footnote">
              You can leave this page; the report keeps generating and appears in your reports list.
              <button type="button" class="link-btn" @click="startNewReport">Start a new report instead</button>
            </div>
          </div>

          <!-- Error state -->
          <div v-else-if="generationError" class="error-state card">
            <div class="error-icon">⚠</div>
            <div class="card-title">Report generation failed</div>
            <div class="card-sub">{{ generationError }}</div>
            <div v-if="generationErrorDetail" class="error-detail">{{ generationErrorDetail }}</div>
            <div class="error-actions">
              <button type="button" class="primary-btn" @click="retryGeneration">
                Retry generation
              </button>
              <button type="button" class="secondary-btn" @click="goToStep(0)">
                ← Back to parcel info
              </button>
              <button type="button" class="link-btn" @click="startNewReport">
                Start a new report instead
              </button>
            </div>
          </div>

          <!-- Report cards -->
          <template v-else-if="reportGenerated">
            <!-- GIS portal confirmation -->
            <div v-if="resolvedPortal" class="portal-confirm">
              <div class="portal-confirm-label">
                <span class="badge badge-green">GIS portal resolved</span>
                {{ resolvedPortal.portalName || resolvedPortal.portalType }}
              </div>
              <a :href="resolvedPortal.baseUrl" target="_blank" rel="noopener" class="portal-url">
                {{ resolvedPortal.baseUrl }}
              </a>
            </div>

            <div v-if="portalWarning" class="portal-warning">
              ⚠ No GIS portal found for {{ form.county }} County, {{ form.state }}. Report generated
              without GIS grounding.
            </div>

            <div v-for="(warning, i) in generationWarnings" :key="i" class="portal-warning">
              ⚠ {{ warning }}
            </div>

            <!-- Parcel summary bar -->
            <div class="parcel-bar">
              <div class="pi">
                <div class="pi-label">Parcel ID</div>
                <div class="pi-value">{{ form.parcelId }}</div>
              </div>
              <div class="pi">
                <div class="pi-label">City</div>
                <div class="pi-value">{{ form.city || "—" }}</div>
              </div>
              <div class="pi">
                <div class="pi-label">County</div>
                <div class="pi-value">{{ form.county }}</div>
              </div>
              <div class="pi">
                <div class="pi-label">State</div>
                <div class="pi-value">{{ form.state }}</div>
              </div>
              <div class="pi">
                <div class="pi-label">Report date</div>
                <div class="pi-value">{{ reportDate }}</div>
              </div>
            </div>

            <div class="info-bar">
              ℹ Source citations are displayed for PM reference only — they will not appear in the
              generated PDF.
            </div>

            <!-- Source documents bar -->
            <div v-if="sourceDocuments.length > 0" class="source-docs-bar">
              <div class="source-docs-label">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                  <path
                    d="M8 1H3a1 1 0 00-1 1v10a1 1 0 001 1h8a1 1 0 001-1V6M8 1l4 4M8 1v4h4"
                    stroke="#185fa5"
                    stroke-width="1.2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
                Source documents
              </div>
              <div class="source-docs-links">
                <a
                  v-for="doc in sourceDocuments"
                  :key="doc.id"
                  :href="doc.storagePath"
                  target="_blank"
                  rel="noopener"
                  class="source-doc-link"
                >
                  {{ doc.fileName }}
                </a>
              </div>
            </div>

            <!-- Section cards -->
            <SirSectionCard
              v-if="sections.planningZoning?.length"
              section-title="Planning / Zoning"
              section-key="planningZoning"
              :fields="sections.planningZoning"
              :report-data-id="reportDataId"
            />
            <SirSectionCard
              v-if="sections.parking?.length"
              section-title="Parking"
              section-key="parking"
              :fields="sections.parking"
              :report-data-id="reportDataId"
            />
            <SirSectionCard
              v-if="sections.landscaping?.length"
              section-title="Landscaping"
              section-key="landscaping"
              :fields="sections.landscaping"
              :report-data-id="reportDataId"
            />
            <SirUtilitiesSectionCard
              v-if="sections.utilities"
              :utilities-data="sections.utilities"
              :report-data-id="reportDataId"
            />
            <SirSectionCard
              v-if="sections.fireDepartment?.length"
              section-title="Fire Department"
              section-key="fireDepartment"
              :fields="sections.fireDepartment"
              :report-data-id="reportDataId"
            />
            <SirSectionCard
              v-if="sections.publicWorksDot?.length"
              section-title="Public Works / DOT"
              section-key="publicWorksDot"
              :fields="sections.publicWorksDot"
              :report-data-id="reportDataId"
            />
            <SirSectionCard
              v-if="sections.stormwater?.length"
              section-title="Stormwater"
              section-key="stormwater"
              :fields="sections.stormwater"
              :report-data-id="reportDataId"
            />
            <SirSectionCard
              v-if="sections.erosionControl?.length"
              section-title="Erosion Control"
              section-key="erosionControl"
              :fields="sections.erosionControl"
              :report-data-id="reportDataId"
            />
            <SirSectionCard
              v-if="sections.buildingRequirements?.length"
              section-title="Building Requirements"
              section-key="buildingRequirements"
              :fields="sections.buildingRequirements"
              :report-data-id="reportDataId"
            />
            <SirSectionCard
              v-if="sections.permitSummary?.length"
              section-title="Permit Summary"
              section-key="permitSummary"
              :fields="sections.permitSummary"
              :report-data-id="reportDataId"
            />
          </template>

          <div v-else class="card">
            <div class="card-title">Ready to generate</div>
            <div class="card-sub">
              Click "Generate report" to extract ordinance data and build your SIR.
            </div>
          </div>
        </section>

        <!-- ── Step 3: PDF ────────────────────────────────────────────────── -->
        <section v-else-if="currentStep === 2" class="card">
          <div class="card-title">Download report</div>
          <div class="card-sub">Your report has been finalised. Download the PDF below.</div>
          <div v-if="pdfUrl" class="pdf-download-row">
            <a :href="pdfUrl" target="_blank" rel="noopener" class="primary-btn">Download PDF</a>
          </div>
          <div v-else class="card-sub">Generating PDF...</div>
        </section>

        <!-- ── Navigation ─────────────────────────────────────────────────── -->
        <div class="nav-row">
          <button v-if="currentStep > 0" type="button" class="nav-back" @click="backStep">
            ← Back
          </button>
          <span v-else />
          <div class="nav-actions">
            <button
              v-if="currentStep === 0"
              type="button"
              class="primary-btn"
              :disabled="isSaving"
              @click="handleNext"
            >
              {{ isSaving ? "Saving..." : "Generate report →" }}
            </button>
            <button
              v-if="currentStep === 1 && reportGenerated"
              type="button"
              class="secondary-btn"
              :disabled="isDraftSaved"
              @click="saveDraft"
            >
              {{ isDraftSaved ? "Saved" : "Save draft" }}
            </button>
            <button
              v-if="currentStep === 1 && reportGenerated"
              type="button"
              class="primary-btn"
              :disabled="isGeneratingPdf"
              @click="handleFinalize"
            >
              {{ isGeneratingPdf ? "Generating PDF..." : "Finalize & generate PDF" }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </AppShell>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue";
import { useRoute } from "vue-router";
import AppShell from "@/components/layout/AppShell.vue";
import SirSectionCard from "@/components/sir/SirSectionCard.vue";
import SirUtilitiesSectionCard from "@/components/sir/SirUtilitiesSectionCard.vue";
import {
  saveGeneratedSir,
  queueGeneration,
  getGenerationStatus,
  saveFindingsDraft,
  generatePdf,
  getSirById,
} from "@/api/openaiService";
import { getAllGisPortals } from "@/api/gisPortalService";
import { getPropertyTypes } from "@/api/propertyTypeService";
import { getCities, lookupCity, addCity as addCityApi } from "@/api/jurisdictionService";

// ── Types ─────────────────────────────────────────────────────────────────────
interface SirFieldSource {
  label: string;
  url: string;
}
interface SirReportField {
  fieldKey: string;
  value: string | null;
  source?: SirFieldSource;
}
interface SirUtilitiesData {
  water?: SirReportField[];
  sewer?: SirReportField[];
  electrical?: SirReportField[];
  gas?: SirReportField[];
  telecom?: SirReportField[];
}
interface SirSections {
  planningZoning?: SirReportField[];
  parking?: SirReportField[];
  landscaping?: SirReportField[];
  utilities?: SirUtilitiesData;
  fireDepartment?: SirReportField[];
  publicWorksDot?: SirReportField[];
  stormwater?: SirReportField[];
  erosionControl?: SirReportField[];
  buildingRequirements?: SirReportField[];
  permitSummary?: SirReportField[];
}
interface GisPortal {
  gisPortalId: number;
  portalName?: string;
  portalType?: string;
  baseUrl?: string;
}
interface SourceDocument {
  id: string;
  fileName: string;
  storagePath: string;
}
interface CountyOption {
  name: string;
  state: string;
}
interface PropertyTypeOption {
  propertyTypeId: number;
  code: string;
  displayName: string;
  sizeMetric?: string | null;
  sortOrder?: number;
}

// ── Steps ─────────────────────────────────────────────────────────────────────
const steps = [
  { key: "parcel", label: "Parcel info" },
  { key: "review", label: "Review & edit" },
  { key: "pdf", label: "Finalize PDF" },
];

// ── State ─────────────────────────────────────────────────────────────────────
const currentStep = ref(0);
const isDirty = ref(true);
const isDraftSaved = ref(false);
const isSaving = ref(false);
const isGenerating = ref(false);
const isGeneratingPdf = ref(false);
const reportGenerated = ref(false);
const reportProgress = ref(0);

// Status line shown while a report is generating. Driven by the backend job's
// stage (GET /api/sir/{id}/generation-status); progress creeps within each stage.
const generatingStatus = ref("Queuing your report...");
const generationWarnings = ref<string[]>([]);

const STAGES: Record<string, { from: number; to: number; text: string }> = {
  Queued: { from: 5, to: 10, text: "Queued — starting shortly..." },
  EnsuringFacts: {
    from: 10,
    to: 20,
    text: "Locating the parcel's jurisdiction and checking the ordinance library...",
  },
  WaitingForFacts: {
    from: 20,
    to: 60,
    text: "Reading the zoning ordinance for this district and use — the first report for a new district takes a few minutes...",
  },
  Generating: {
    from: 60,
    to: 95,
    text: "Writing your SIR — setbacks, parking, utilities and permits, each with its citation...",
  },
};

const reportDataId = ref("");
const sirReportId = ref("");
const pdfUrl = ref("");
const resolvedPortal = ref<GisPortal | null>(null);
const portalWarning = ref(false);
const sections = reactive<SirSections>({});
const sourceDocuments = ref<SourceDocument[]>([]);
const generationError = ref<string | null>(null);
const generationErrorDetail = ref<string | null>(null);

const reportDate = new Date().toLocaleDateString("en-US", {
  year: "numeric",
  month: "long",
  day: "numeric",
});

// ── Form ──────────────────────────────────────────────────────────────────────
const form = reactive({
  parcelId: "",
  projectName: "",
  zipCode: "",
  city: "",
  county: "",
  state: "",
  siteAddress: "",
  propertyTypeId: null as number | null,
  proposedSize: "" as string | number,
  zoningDistrict: "",
  // "city" = inside city/town limits (cityMunicipalityId), "county" = unincorporated
  jurisdictionKind: "" as "" | "city" | "county",
  cityMunicipalityId: null as number | null,
});

// ── Coverage banner ───────────────────────────────────────────────────────────
// Per environment (VITE_COVERAGE_TEXT in .env.production / .env.development).
const coverageText =
  import.meta.env.VITE_COVERAGE_TEXT ||
  "Retail and restaurant sites in the jurisdictions loaded so far. Contact your administrator for others.";

// ── Property types ────────────────────────────────────────────────────────────
// Pilot: only these codes are selectable; the rest show as "Coming soon".
//   RETAIL_SMALL_FORMAT  Retail - Small Format / Discount Variety
//   QSR_DRIVE_THRU       Restaurant - Fast Food with Drive-Through
//   RESTAURANT_SIT_DOWN  Restaurant - Sit-Down
// (GMC's past SIRs: about 80% restaurant, most of the rest retail.)
const route = useRoute();

const ENABLED_PROPERTY_TYPE_CODES = ["RETAIL_SMALL_FORMAT", "QSR_DRIVE_THRU", "RESTAURANT_SIT_DOWN"];

const propertyTypes = ref<PropertyTypeOption[]>([]);
const propertyTypesLoading = ref(true);
const propertyTypesLoadFailed = ref(false);

function isEnabledPropertyType(pt: PropertyTypeOption): boolean {
  const code = (pt.code || "").toUpperCase();
  return ENABLED_PROPERTY_TYPE_CODES.includes(code);
}

// Property type cannot change once the report exists (server enforces this too)
const isPropertyTypeLocked = computed(() => !!sirReportId.value);

const selectedPropertyType = computed(
  () => propertyTypes.value.find((pt) => pt.propertyTypeId === form.propertyTypeId) ?? null,
);

const SIZE_METRIC_LABELS: Record<string, string> = {
  gfasqft: "sq ft GFA",
  sqft: "sq ft",
  squarefeet: "sq ft",
  acres: "acres",
  units: "units",
  seats: "seats",
  rooms: "rooms",
  beds: "beds",
  pumps: "pumps",
  bays: "bays",
};

const sizeMetricLabel = computed(() => {
  const metric = selectedPropertyType.value?.sizeMetric;
  if (!metric) return "sq ft";
  const key = metric.toLowerCase().replace(/[^a-z]/g, "");
  return SIZE_METRIC_LABELS[key] ?? metric;
});

const sizeLabel = computed(() => `Proposed size (${sizeMetricLabel.value})`);

const proposedSizeValue = computed<number | null>(() => {
  const n = Number(form.proposedSize);
  return form.proposedSize === "" || Number.isNaN(n) ? null : n;
});

// Legacy text fields still sent so existing prompts keep working until steps 9/14 land
const legacyProposedUse = computed(() => selectedPropertyType.value?.displayName ?? "");
const legacyBuildingSize = computed(() =>
  proposedSizeValue.value == null
    ? ""
    : `${proposedSizeValue.value.toLocaleString("en-US")} ${sizeMetricLabel.value}`,
);

onMounted(async () => {
  try {
    const res = await getPropertyTypes();
    const list: PropertyTypeOption[] = res?.data ?? [];
    list.sort(
      (a, b) =>
        (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.displayName.localeCompare(b.displayName),
    );
    propertyTypes.value = list;
    const enabled = list.filter(isEnabledPropertyType);
    if (enabled.length === 1 && form.propertyTypeId == null) {
      form.propertyTypeId = enabled[0]!.propertyTypeId;
    }
  } catch (err) {
    console.error("Failed to load property types:", err);
    propertyTypesLoadFailed.value = true;
  } finally {
    propertyTypesLoading.value = false;
  }
});

// ── County lookup (GIS Portals only) ─────────────────────────────────────────
const countyOptions = ref<CountyOption[]>([]);
const countyLoading = ref(true);
const countyLoadFailed = ref(false);
const showCountyDropdown = ref(false);

onMounted(async () => {
  try {
    const res = await getAllGisPortals();
    const portals = res?.data ?? [];
    const seen = new Set<string>();
    const options: CountyOption[] = [];
    for (const p of portals) {
      if (!p?.isActive) continue;
      const type = (p.municipalityType || "").toLowerCase();
      if (!type.includes("county")) continue;
      const name = (p.municipalityName || "").replace(/\s+county$/i, "").trim();
      if (!name) continue;
      const state = p.stateAbbreviation || "";
      const key = `${name.toLowerCase()}|${state.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      options.push({ name, state });
    }
    options.sort((a, b) => a.name.localeCompare(b.name));
    countyOptions.value = options;
  } catch (err) {
    console.error("Failed to load GIS portal counties:", err);
    countyLoadFailed.value = true;
  } finally {
    countyLoading.value = false;
  }
});

const countySearchResults = computed(() => {
  const q = form.county.trim().toLowerCase();
  if (!q) return [];
  return countyOptions.value.filter((c) => c.name.toLowerCase().includes(q)).slice(0, 20);
});

const isValidCounty = computed(() => {
  if (countyLoadFailed.value) return true; // don't hard-block if the portal list couldn't load
  const q = form.county.trim().toLowerCase();
  if (!q) return true;
  return countyOptions.value.some((c) => c.name.toLowerCase() === q);
});

const countyErrorMessage = computed(() => {
  if (countyLoading.value || countyLoadFailed.value) return "";
  if (!form.county.trim() || isValidCounty.value) return "";
  return `No GIS portal found for "${form.county.trim()}" County. Select a county from the list, or add it under GIS Portals first.`;
});

function selectCounty(option: CountyOption): void {
  form.county = option.name;
  if (option.state) form.state = option.state;
  showCountyDropdown.value = false;
}

function onCountyBlur(): void {
  setTimeout(() => {
    showCountyDropdown.value = false;
  }, 160);
}

// ── Jurisdiction (city / unincorporated county) ─────────────────────────────
interface CityOption {
  municipalityId: number;
  name: string;
  type: string;
  usesCountyOrdinance: boolean;
  hasOrdinance: boolean;
  ordinanceUrl?: string | null;
  verificationSource?: string | null;
}

const cities = ref<CityOption[]>([]);
const citiesLoading = ref(false);
const citiesLoadFailed = ref(false);

// Jurisdiction can't change once the report exists (the facts are tied to it)
const isJurisdictionLocked = computed(() => !!sirReportId.value);

const canLoadCities = computed(
  () => !!form.county.trim() && form.state.trim().length === 2 && isValidCounty.value,
);

const selectedCity = computed(
  () => cities.value.find((c) => c.municipalityId === form.cityMunicipalityId) ?? null,
);

function cityOptionSuffix(c: CityOption): string {
  if (!c.hasOrdinance) return " (no ordinance on file)";
  if (c.usesCountyOrdinance) return " (uses county zoning)";
  if (c.verificationSource === "PM") return " (PM-confirmed)";
  return "";
}

async function loadCities(): Promise<void> {
  if (!canLoadCities.value) {
    cities.value = [];
    return;
  }
  citiesLoading.value = true;
  citiesLoadFailed.value = false;
  try {
    const res = await getCities(form.county.trim(), form.state.trim());
    cities.value = res?.data?.cities ?? [];
  } catch (err: any) {
    // 404 = county not set up in MunicodeLocator yet: no cities, not an error
    cities.value = [];
    citiesLoadFailed.value = err?.response?.status !== 404;
  } finally {
    citiesLoading.value = false;
  }
}

let citiesTimer: ReturnType<typeof setTimeout> | null = null;
watch(
  () => [form.county, form.state, form.jurisdictionKind],
  () => {
    if (form.jurisdictionKind !== "city") return;
    if (citiesTimer) clearTimeout(citiesTimer);
    citiesTimer = setTimeout(loadCities, 400);
  },
);

function onCitySelected(): void {
  if (selectedCity.value) form.city = selectedCity.value.name;
}

// "Add a city" is for administrators. Hidden unless VITE_ALLOW_ADD_CITY=true
// (e.g. in an admin's local .env.development.local); PMs see a contact-admin notice.
const allowAddCity = import.meta.env.VITE_ALLOW_ADD_CITY === "true";

// "Add a city"
const addCity = reactive({
  open: false,
  type: "City",
  name: "",
  searching: false,
  saving: false,
  error: "",
  result: null as any,
  url: "",
  usesCountyOrdinance: false,
  checked: false,
});

function openAddCity(): void {
  Object.assign(addCity, {
    open: true, type: "City", name: "", searching: false, saving: false, error: "",
    result: null, url: "", usesCountyOrdinance: false, checked: false,
  });
}
function closeAddCity(): void {
  addCity.open = false;
}

const confidenceClass = computed(() => {
  const c = (addCity.result?.confidence || "").toLowerCase();
  return c === "high" ? "conf-high" : c === "medium" ? "conf-medium" : "conf-low";
});

const canConfirmCity = computed(() => {
  if (!addCity.result) return false;
  if (addCity.usesCountyOrdinance) return true;
  return /^https?:\/\/\S+$/i.test(addCity.url.trim()) && addCity.checked;
});

async function findOrdinance(): Promise<void> {
  if (!addCity.name.trim()) return;
  addCity.searching = true;
  addCity.error = "";
  addCity.result = null;
  try {
    const res = await lookupCity({
      county: form.county.trim(),
      state: form.state.trim(),
      cityName: addCity.name.trim(),
      type: addCity.type,
    });
    addCity.result = res?.data;
    addCity.url = res?.data?.ordinanceUrl ?? "";
    addCity.checked = false;
  } catch (err: any) {
    addCity.error =
      err?.response?.data?.message || err?.message || "The ordinance search failed. Try again.";
  } finally {
    addCity.searching = false;
  }
}

async function confirmCity(): Promise<void> {
  addCity.saving = true;
  addCity.error = "";
  try {
    const res = await addCityApi({
      county: form.county.trim(),
      state: form.state.trim(),
      cityName: addCity.result?.name || addCity.name.trim(),
      type: addCity.type,
      usesCountyOrdinance: addCity.usesCountyOrdinance,
      ordinanceUrl: addCity.usesCountyOrdinance ? null : addCity.url.trim(),
      publisher: addCity.result?.publisher ?? null,
      userId: localStorage.getItem("userId") || null,
    });
    await loadCities();
    form.cityMunicipalityId = res?.data?.municipalityId ?? null;
    onCitySelected();
    addCity.open = false;
  } catch (err: any) {
    addCity.error = err?.response?.data?.message || err?.message || "Could not save the city.";
  } finally {
    addCity.saving = false;
  }
}

function useExistingCity(municipalityId: number): void {
  form.cityMunicipalityId = municipalityId;
  onCitySelected();
  addCity.open = false;
}

// ── Validation ────────────────────────────────────────────────────────────────
function validateStep0(): boolean {
  if (!form.parcelId.trim()) {
    alert("Parcel ID is required.");
    return false;
  }
  if (!form.county.trim() || !form.state.trim()) {
    alert("County and State are required.");
    return false;
  }
  if (!isValidCounty.value) {
    alert(countyErrorMessage.value || "Please select a county that has a GIS portal on file.");
    return false;
  }
  if (!form.jurisdictionKind) {
    alert("Choose whether the parcel is inside city / town limits or in the unincorporated county.");
    return false;
  }
  if (form.jurisdictionKind === "city") {
    if (!selectedCity.value) {
      alert("Select the city / town. If it isn't listed, contact your administrator to add it.");
      return false;
    }
    if (!selectedCity.value.hasOrdinance) {
      alert(`No ordinance on file for ${selectedCity.value.name}. Contact your administrator to add it.`);
      return false;
    }
  }
  if (form.propertyTypeId == null) {
    alert("Proposed use is required.");
    return false;
  }
  if (form.proposedSize !== "" && (proposedSizeValue.value == null || proposedSizeValue.value < 0)) {
    alert("Proposed size must be a positive number.");
    return false;
  }
  return true;
}

// ── Navigation ────────────────────────────────────────────────────────────────
function goToStep(index: number): void {
  if (index <= currentStep.value) currentStep.value = index;
}
function backStep(): void {
  if (currentStep.value > 0) currentStep.value -= 1;
}
async function handleNext(): Promise<void> {
  if (currentStep.value === 0) {
    if (!validateStep0()) return;
    await saveAndGenerate();
  }
}

// ── Save & generate ───────────────────────────────────────────────────────────
async function saveAndGenerate(): Promise<void> {
  isSaving.value = true;
  generationError.value = null;
  generationErrorDetail.value = null;

  try {
    const savePayload = {
      userId: localStorage.getItem("userId") || "",
      parcelId: form.parcelId,
      projectName: form.projectName,
      siteAddress: form.siteAddress,
      city: form.jurisdictionKind === "city" ? (selectedCity.value?.name ?? form.city) : form.city,
      county: form.county,
      stateCode: form.state,
      zipCode: form.zipCode,
      proposedUse: legacyProposedUse.value,
      buildingSize: legacyBuildingSize.value,
      propertyTypeId: form.propertyTypeId,
      proposedSize: proposedSizeValue.value,
      zoningDistrict: form.zoningDistrict.trim() || null,
      jurisdictionMunicipalityId:
        form.jurisdictionKind === "city" ? form.cityMunicipalityId : null,
      jurisdictionName: form.jurisdictionKind === "city" ? (selectedCity.value?.name ?? null) : null,
    };

    const saveResponse = await saveGeneratedSir(savePayload);
    const saved = saveResponse?.data;

    if (!saved?.sirReportId) throw new Error("Report saved but sirReportId was not returned.");

    sirReportId.value = saved.sirReportId;
    reportDataId.value = saved.sirReportDataId;

    if (saved.gisPortal) {
      resolvedPortal.value = saved.gisPortal;
    } else {
      portalWarning.value = true;
    }

    localStorage.setItem("currentReportId", saved.sirReportId);
    currentStep.value = 1;
  } catch (err: any) {
    generationError.value = "Failed to save the report.";
    generationErrorDetail.value = err?.message || "Please check your input and try again.";
    currentStep.value = 1;
    console.error("saveAndGenerate error:", err);
    return;
  } finally {
    isSaving.value = false;
  }

  await startGeneration();
}

// ── Queued generation + polling ───────────────────────────────────────────────
const POLL_MS = 4000;
const MAX_WAIT_MS = 30 * 60 * 1000; // matches the job's fact timeout + one retry
let pollTimer: ReturnType<typeof setTimeout> | null = null;
let pollStartedAt = 0;
let currentStage = "";

function stopPolling(): void {
  if (pollTimer) clearTimeout(pollTimer);
  pollTimer = null;
}
onBeforeUnmount(stopPolling);

/** POSTs .../generate (the backend reuses a job that is already running), then polls. */
async function startGeneration(): Promise<void> {
  if (!sirReportId.value) {
    goToStep(0);
    return;
  }

  generationError.value = null;
  generationErrorDetail.value = null;
  generationWarnings.value = [];
  reportGenerated.value = false;
  isGenerating.value = true;
  reportProgress.value = 5;
  generatingStatus.value = STAGES.Queued!.text;

  try {
    await queueGeneration(sirReportId.value);
  } catch (err: any) {
    showGenerationError(err?.response?.data?.message || err?.message || "");
    return;
  }

  beginPolling();
}

function beginPolling(): void {
  stopPolling();
  pollStartedAt = Date.now();
  currentStage = "";
  isGenerating.value = true;
  void pollOnce();
}

async function pollOnce(): Promise<void> {
  try {
    const res = await getGenerationStatus(sirReportId.value);
    const st = res?.data ?? {};

    if (st.status === "Completed") {
      generationWarnings.value = st.warnings ?? [];
      reportProgress.value = 100;
      await loadGeneratedReport();
      return;
    }

    if (st.status === "Failed" || st.status === "Cancelled") {
      showGenerationError(st.error || "");
      return;
    }

    // Queued / Running
    const stageKey = st.status === "Queued" ? "Queued" : st.stage || "EnsuringFacts";
    const stage = STAGES[stageKey] ?? STAGES.EnsuringFacts!;
    if (stageKey !== currentStage) {
      currentStage = stageKey;
      reportProgress.value = Math.max(reportProgress.value, stage.from);
    } else if (reportProgress.value < stage.to) {
      reportProgress.value += 1;
    }
    generatingStatus.value = st.retrying
      ? "The first attempt hit a problem — retrying automatically..."
      : stage.text;
  } catch (err: any) {
    // A failed status call is not a failed generation: keep polling until the deadline
    console.warn("generation-status poll failed:", err?.message);
  }

  if (Date.now() - pollStartedAt > MAX_WAIT_MS) {
    showGenerationError("timeout");
    return;
  }
  pollTimer = setTimeout(pollOnce, POLL_MS);
}

/** The job has saved the sections; read them back from the report. */
async function loadGeneratedReport(): Promise<void> {
  try {
    const sirResponse = await getSirById(sirReportId.value);
    const data = sirResponse?.data;
    mapSectionsFromResponse(data);
    if (data?.sourceDocuments?.length) sourceDocuments.value = data.sourceDocuments;
    reportGenerated.value = true;
    isDirty.value = true;
    stopPolling();
    isGenerating.value = false;
  } catch (err: any) {
    showGenerationError(err?.message || "The report finished but could not be loaded.");
  }
}

function showGenerationError(message: string): void {
  stopPolling();
  isGenerating.value = false;
  const m = (message || "").toLowerCase();
  if (m.includes("timeout") || m.includes("not ready after")) {
    generationError.value = "The report is taking longer than expected.";
    generationErrorDetail.value =
      "The ordinance for this jurisdiction is still being read. Retry in a few minutes — the work already done is kept.";
  } else if (m.includes("credit") || m.includes("billing")) {
    generationError.value = "AI service credits have been exhausted.";
    generationErrorDetail.value =
      "Please contact your administrator to add API credits before generating another report.";
  } else if (m.includes("network")) {
    generationError.value = "Could not reach the report generation service.";
    generationErrorDetail.value = "Check your network connection and try again.";
  } else {
    generationError.value = "Report generation failed.";
    generationErrorDetail.value = message || "An unexpected error occurred. Please try again.";
  }
}

// ── Retry ─────────────────────────────────────────────────────────────────────
async function retryGeneration(): Promise<void> {
  await startGeneration();
}

// ── Open a saved report / resume after a reload ───────────────────────────────
// /sir-wizard?reportId=<id>  → the reports list's "Open": any state, the PM's own report.
// No query string            → resume the last report started in this browser, but only
//                              while it is generating or after it failed.
onMounted(async () => {
  const requested = typeof route.query.reportId === "string" ? route.query.reportId : null;
  const id = requested ?? localStorage.getItem("currentReportId");
  if (!id) return;
  try {
    const st = (await getGenerationStatus(id))?.data ?? {};
    const status: string = st.status ?? "NotStarted";
    if (!requested && status !== "Queued" && status !== "Running" && status !== "Failed") return;

    const header = (await getSirById(id))?.data;
    if (!header) return;

    // Only the signed-in user's own reports
    const me = (localStorage.getItem("userId") || "").toLowerCase();
    if (header.userId && me && String(header.userId).toLowerCase() !== me) {
      if (!requested) localStorage.removeItem("currentReportId");
      return;
    }

    sirReportId.value = id;
    reportDataId.value = header.sirReportDataId ?? "";
    form.parcelId = header.parcelId ?? "";
    form.projectName = header.projectName ?? "";
    form.zipCode = header.zipCode ?? "";
    form.city = header.city ?? "";
    form.county = header.county ?? "";
    form.state = header.stateCode ?? "";
    form.siteAddress = header.siteAddress ?? "";
    form.propertyTypeId = header.propertyTypeId ?? null;
    form.proposedSize = header.proposedSize ?? "";
    form.zoningDistrict = header.zoningDistrict ?? "";
    form.jurisdictionKind = header.jurisdictionMunicipalityId ? "city" : "county";
    form.cityMunicipalityId = header.jurisdictionMunicipalityId ?? null;
    if (header.jurisdictionMunicipalityId) {
      cities.value = [{
        municipalityId: header.jurisdictionMunicipalityId,
        name: header.jurisdictionName ?? header.city ?? "City",
        type: "City", usesCountyOrdinance: false, hasOrdinance: true,
      }];
    }

    currentStep.value = 1;
    localStorage.setItem("currentReportId", id);

    if (status === "Queued" || status === "Running") {
      reportProgress.value = 10;
      beginPolling();
      return;
    }
    if (status === "Failed") {
      // Error screen, so Retry is available after a reload, a sign-in or from the list
      showGenerationError(st.error || "");
      return;
    }

    // Completed (or generated before queued generation existed): open Review & edit
    if (header.planningZoningJson || header.parkingJson) {
      mapSectionsFromResponse(header);
      if (header.sourceDocuments?.length) sourceDocuments.value = header.sourceDocuments;
      reportGenerated.value = true;
    } else {
      showGenerationError("This report was never generated. Click Retry to generate it.");
    }
  } catch {
    /* nothing to open */
  }
});

/** Leave the report generating (it finishes on the server) and open an empty wizard. */
function startNewReport(): void {
  stopPolling();
  localStorage.removeItem("currentReportId");
  window.location.assign(window.location.pathname); // drop ?reportId= so it doesn't reopen
}

// ── Map sections ──────────────────────────────────────────────────────────────
function mapSectionsFromResponse(data: any): void {
  const parse = (json: string | null): SirReportField[] => {
    if (!json) return [];
    try {
      return JSON.parse(json);
    } catch {
      return [];
    }
  };
  const parseUtilities = (json: string | null): SirUtilitiesData | undefined => {
    if (!json) return undefined;
    try {
      return JSON.parse(json);
    } catch {
      return undefined;
    }
  };
  sections.planningZoning = parse(data.planningZoningJson);
  sections.parking = parse(data.parkingJson);
  sections.landscaping = parse(data.landscapingJson);
  sections.utilities = parseUtilities(data.utilitiesJson);
  sections.fireDepartment = parse(data.fireDepartmentJson);
  sections.publicWorksDot = parse(data.publicWorksDotJson);
  sections.stormwater = parse(data.stormwaterJson);
  sections.erosionControl = parse(data.erosionControlJson);
  sections.buildingRequirements = parse(data.buildingRequirementsJson);
  sections.permitSummary = parse(data.permitSummaryJson);
}

// ── Save draft ────────────────────────────────────────────────────────────────
async function saveDraft(): Promise<void> {
  try {
    await saveFindingsDraft({
      sirReportId: sirReportId.value,
      userId: localStorage.getItem("userId") || "",
      jsonData: "{}",
    });
    isDraftSaved.value = true;
    isDirty.value = false;
  } catch (err: any) {
    alert("Error saving draft: " + err.message);
  }
}

// ── Finalize PDF ──────────────────────────────────────────────────────────────
async function handleFinalize(): Promise<void> {
  isGeneratingPdf.value = true;
  try {
    const pdfResponse = await generatePdf(sirReportId.value);
    pdfUrl.value = pdfResponse?.data?.blobUrl || "";
    currentStep.value = 2;
  } catch (err: any) {
    alert("Error generating PDF: " + err.message);
  } finally {
    isGeneratingPdf.value = false;
  }
}
</script>

<style scoped>
/* Proposed use dropdown: enabled options black, "Coming soon" options greyed */
.property-type-select,
.property-type-select option {
  color: #111;
}
.property-type-select option:disabled {
  color: #9aa0a6;
}
/* Step 1: coverage note */
.coverage-note {
  display: flex;
  align-items: center;
  gap: 10px;
  background: #e6effa;
  border: 1px solid #c3d6ee;
  border-radius: 10px;
  padding: 10px 14px;
  font-size: 13px;
  color: #1b3a63;
}
.coverage-note svg {
  flex-shrink: 0;
  color: #1d4f91;
}
/* Step 1: what happens next */
.next-steps {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}
.next-step {
  display: flex;
  gap: 10px;
  background: #fff;
  border: 1px solid #d7dee8;
  border-radius: 12px;
  padding: 14px;
}
.next-step-icon {
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  border-radius: 8px;
  background: #e6effa;
  color: #1d4f91;
  display: flex;
  align-items: center;
  justify-content: center;
}
.next-step-title {
  font-size: 13px;
  font-weight: 600;
  color: #1d2733;
  margin-bottom: 2px;
}
.next-step-text {
  font-size: 12px;
  color: #5b6573;
  line-height: 1.45;
}
.sir-page {
  padding: 16px;
  max-width: 900px;
  margin: 0 auto;
}
.sir-app {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.topbar-title {
  font-size: 15px;
  font-weight: 600;
  color: #1d2733;
}
.topbar-badge {
  font-size: 12px;
  color: #798491;
  background: #eef2f6;
  padding: 3px 10px;
  border-radius: 20px;
}
.stepper {
  display: flex;
  align-items: center;
  gap: 0;
  padding: 4px 0;
}
.step-item {
  display: flex;
  align-items: center;
  gap: 6px;
}
.step-circle {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 2px solid #d7dee8;
  background: #fff;
  font-size: 12px;
  font-weight: 600;
  color: #798491;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: default;
}
.step-circle.active {
  border-color: #185fa5;
  background: #185fa5;
  color: #fff;
}
.step-circle.done {
  border-color: #1d9e75;
  background: #1d9e75;
  color: #fff;
}
.step-circle.clickable {
  cursor: pointer;
}
.step-label {
  font-size: 12px;
  color: #798491;
}
.step-label.active {
  color: #185fa5;
  font-weight: 600;
}
.step-label.done {
  color: #1d9e75;
}
.step-line {
  flex: 1;
  height: 1px;
  background: #d7dee8;
  min-width: 24px;
  margin: 0 6px;
}
.step-line.done {
  background: #1d9e75;
}
.tick-svg {
  width: 10px;
  height: 10px;
}
.card {
  background: #fff;
  border: 1px solid #d7dee8;
  border-radius: 12px;
  padding: 20px;
}
.card-title {
  font-size: 15px;
  font-weight: 600;
  color: #1d2733;
  margin-bottom: 4px;
}
.card-sub {
  font-size: 13px;
  color: #798491;
  margin-bottom: 16px;
}
.field-row-3 {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 12px;
  margin-bottom: 12px;
}
.field-label {
  font-size: 12px;
  font-weight: 500;
  color: #425466;
  display: block;
  margin-bottom: 4px;
}
.field-input {
  width: 100%;
  padding: 8px 10px;
  border: 1px solid #d7dee8;
  border-radius: 8px;
  font-size: 13px;
  color: #1d2733;
  background: #fff;
}
.field-input:focus {
  outline: none;
  border-color: #185fa5;
  box-shadow: 0 0 0 3px #185fa522;
}
.required-asterisk {
  color: #d93025;
  margin-left: 3px;
  font-weight: 700;
}
.county-field {
  position: relative;
}
.field-input-error {
  border-color: #d93025 !important;
}
.field-input-error:focus {
  box-shadow: 0 0 0 3px #d9302522;
}
.field-error {
  font-size: 11px;
  color: #d93025;
  margin-top: 4px;
  line-height: 1.4;
}
.field-hint {
  font-size: 11px;
  color: #798491;
  margin-top: 4px;
}
.county-dropdown {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  z-index: 20;
  margin: 4px 0 0;
  padding: 4px;
  list-style: none;
  background: #fff;
  border: 1px solid #d7dee8;
  border-radius: 8px;
  box-shadow: 0 6px 16px rgba(20, 30, 45, 0.12);
  max-height: 220px;
  overflow-y: auto;
}
.county-dropdown-item {
  padding: 7px 10px;
  font-size: 13px;
  color: #1d2733;
  border-radius: 6px;
  cursor: pointer;
}
.county-dropdown-item:hover {
  background: #eef2f6;
}
.county-dropdown-state {
  color: #798491;
  font-size: 11px;
}
.portal-confirm {
  padding: 10px 14px;
  background: #e1f5ee;
  border: 1px solid #a8dfc9;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.portal-confirm-label {
  font-size: 12px;
  font-weight: 500;
  color: #085041;
  display: flex;
  align-items: center;
  gap: 8px;
}
.portal-url {
  font-size: 11px;
  color: #185fa5;
  word-break: break-all;
}
.portal-warning {
  padding: 10px 14px;
  background: #fef9ec;
  border: 1px solid #fac775;
  border-radius: 8px;
  font-size: 12px;
  color: #854f0b;
}
.parcel-bar {
  background: #fff;
  border: 0.5px solid #d7dee8;
  border-radius: 10px;
  padding: 10px 16px;
  display: flex;
  gap: 24px;
  flex-wrap: wrap;
}
.pi {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.pi-label {
  font-size: 10px;
  color: #798491;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
.pi-value {
  font-size: 13px;
  font-weight: 500;
  color: #1d2733;
}
.info-bar {
  background: #e6f1fb;
  border: 0.5px solid #85b7eb;
  border-radius: 8px;
  padding: 8px 14px;
  font-size: 12px;
  color: #0c447c;
}
.source-docs-bar {
  background: #eef7ff;
  border: 0.5px solid #85b7eb;
  border-radius: 8px;
  padding: 8px 14px;
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.source-docs-label {
  font-size: 12px;
  font-weight: 500;
  color: #185fa5;
  display: flex;
  align-items: center;
  gap: 5px;
  flex-shrink: 0;
}
.source-docs-links {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}
.source-doc-link {
  font-size: 11px;
  color: #185fa5;
  text-decoration: none;
  padding: 2px 8px;
  border: 0.5px solid #85b7eb;
  border-radius: 4px;
  background: #fff;
}
.source-doc-link:hover {
  background: #e6f1fb;
  text-decoration: underline;
}
.generating-state {
  text-align: center;
}
.loading-dots span {
  animation: loading-dots-blink 1.4s infinite;
  opacity: 0.2;
}
.loading-dots span:nth-child(1) {
  animation-delay: 0s;
}
.loading-dots span:nth-child(2) {
  animation-delay: 0.2s;
}
.loading-dots span:nth-child(3) {
  animation-delay: 0.4s;
}
@keyframes loading-dots-blink {
  0%,
  80%,
  100% {
    opacity: 0.2;
  }
  40% {
    opacity: 1;
  }
}
.agent-status {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 8px;
  font-size: 13px;
  color: #4a5a6a;
  min-height: 20px;
}
.agent-status-icon {
  color: #1d9e75;
  animation: agent-status-pulse 1.4s ease-in-out infinite;
}
@keyframes agent-status-pulse {
  0%,
  100% {
    opacity: 0.4;
  }
  50% {
    opacity: 1;
  }
}
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
.progress-bar-shell {
  height: 4px;
  background: #eef2f6;
  border-radius: 999px;
  overflow: hidden;
  margin-top: 16px;
}
.progress-bar-fill {
  height: 100%;
  background: #1d9e75;
  border-radius: 999px;
  transition: width 0.4s ease;
}
.error-state {
  text-align: center;
  border-color: #f09595 !important;
  background: #fff8f8;
}
.error-icon {
  font-size: 28px;
  margin-bottom: 8px;
}
.error-detail {
  font-size: 12px;
  color: #798491;
  margin-top: 6px;
  margin-bottom: 16px;
  max-width: 480px;
  margin-left: auto;
  margin-right: auto;
  line-height: 1.5;
}
.error-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
  margin-top: 16px;
}
.report-step {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.pdf-download-row {
  margin-top: 16px;
  display: flex;
  gap: 12px;
}
.badge {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 20px;
  font-weight: 500;
}
.badge-green {
  background: #e1f5ee;
  color: #085041;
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
.nav-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}
.primary-btn {
  background: #185fa5;
  color: #fff;
  border: 0;
  border-radius: 10px;
  padding: 10px 18px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  text-decoration: none;
  display: inline-block;
}
.primary-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.secondary-btn {
  height: 40px;
  padding: 0 18px;
  border-radius: 10px;
  border: 1px solid #d7dee8;
  background: #fff;
  color: #425466;
  font-weight: 600;
  cursor: pointer;
  font-size: 13px;
}
.secondary-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
@media (max-width: 900px) {
  .field-row-3 {
    grid-template-columns: 1fr;
  }
  .next-steps {
    grid-template-columns: 1fr;
  }
  .stepper {
    overflow-x: auto;
    padding-bottom: 8px;
  }
  .parcel-bar {
    gap: 12px;
  }
}
.jurisdiction-block {
  margin: 4px 0 14px;
}
.jurisdiction-choice {
  display: flex;
  gap: 20px;
  margin: 4px 0;
  flex-wrap: wrap;
}
.radio-option,
.checkbox-option {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  cursor: pointer;
}
.checkbox-option {
  margin: 8px 0;
}
.city-picker {
  margin-top: 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-width: 560px;
}
.link-btn {
  background: none;
  border: none;
  padding: 0;
  color: #185fa5;
  font-size: 13px;
  cursor: pointer;
  text-align: left;
  margin-right: 6px;
}
.link-btn:hover {
  text-decoration: underline;
}
.add-city-panel {
  border: 1px solid #d5dbe1;
  border-radius: 8px;
  padding: 12px 14px;
  background: #f8fafc;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.add-city-title {
  font-size: 13px;
  font-weight: 600;
}
.add-city-row {
  display: flex;
  gap: 8px;
  align-items: center;
}
.add-city-type {
  max-width: 120px;
}
.add-city-result {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.add-city-found {
  font-size: 13px;
}
.add-city-actions {
  display: flex;
  gap: 8px;
}
.conf-high {
  color: #2e7d32;
  font-weight: 600;
}
.conf-medium {
  color: #b26a00;
  font-weight: 600;
}
.conf-low {
  color: #c62828;
  font-weight: 600;
}
.admin-notice {
  font-size: 12.5px;
  color: #6b4e00;
  background: #fff8e1;
  border: 1px solid #f3dfa2;
  border-radius: 6px;
  padding: 8px 10px;
}
.generating-footnote {
  margin-top: 12px;
  font-size: 12px;
  color: #6b7280;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  align-items: center;
}
</style>
