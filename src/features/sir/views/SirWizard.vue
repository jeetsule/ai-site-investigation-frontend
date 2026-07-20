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
          <span class="topbar-badge">{{ isDirty ? 'Draft — unsaved' : 'Draft' }}</span>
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
                    <path d="M1 4l3 3 5-6" stroke="#fff" stroke-width="1.5"
                      stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                </template>
                <template v-else>{{ index + 1 }}</template>
              </button>
              <span class="step-label" :class="{ active: index === currentStep, done: index < currentStep }">
                {{ step.label }}
              </span>
            </div>
            <div v-if="index < steps.length - 1" class="step-line" :class="{ done: index < currentStep }" />
          </template>
        </div>

        <!-- ── Step 1: Parcel info ─────────────────────────────────────────── -->
        <section v-if="currentStep === 0" class="card">
          <div class="card-title">Parcel information</div>
          <div class="card-sub">
            Enter the parcel details. The PM is expected to have this information
            prior to starting the report. Fields marked * are required.
          </div>

          <div class="field-row-3">
            <div>
              <label class="field-label">Parcel ID / APN <span class="required-asterisk">*</span></label>
              <input v-model="form.parcelId" type="text" class="field-input" placeholder="e.g. R01509-01-05" />
            </div>
            <div>
              <label class="field-label">Project name</label>
              <input v-model="form.projectName" type="text" class="field-input" placeholder="Optional" />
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
              <label class="field-label">County <span class="required-asterisk">*</span></label>
              <input v-model="form.county" type="text" class="field-input" />
            </div>
            <div>
              <label class="field-label">State <span class="required-asterisk">*</span></label>
              <input v-model="form.state" type="text" class="field-input" placeholder="e.g. SC" maxlength="2" />
            </div>
          </div>

          <div class="field-row-3">
            <div>
              <label class="field-label">Site address</label>
              <input v-model="form.siteAddress" type="text" class="field-input" placeholder="Optional" />
            </div>
            <div>
              <label class="field-label">Proposed use</label>
              <input v-model="form.proposedUse" type="text" class="field-input" />
            </div>
            <div>
              <label class="field-label">Building size</label>
              <input v-model="form.buildingSize" type="text" class="field-input" placeholder="e.g. 12,000 sq ft" />
            </div>
          </div>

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
            ⚠ No GIS portal found for {{ form.county }} County, {{ form.state }}.
            Report will be generated without GIS grounding.
          </div>
        </section>

        <!-- ── Step 2: Review & edit ──────────────────────────────────────── -->
        <section v-else-if="currentStep === 1" class="report-step">

          <!-- Generating state -->
          <div v-if="isGenerating" class="generating-state card">
            <div class="card-title">Generating report...</div>
            <div class="card-sub">
              Extracting ordinance data from GIS and Municode sources. This may take 30–60 seconds.
            </div>
            <div class="progress-bar-shell">
              <div class="progress-bar-fill" :style="{ width: `${reportProgress}%` }" />
            </div>
          </div>

          <!-- Report cards -->
          <template v-else-if="reportGenerated">

            <!-- Parcel summary bar -->
            <div class="parcel-bar">
              <div class="pi"><div class="pi-label">Parcel ID</div><div class="pi-value">{{ form.parcelId }}</div></div>
              <div class="pi"><div class="pi-label">City</div><div class="pi-value">{{ form.city || '—' }}</div></div>
              <div class="pi"><div class="pi-label">County</div><div class="pi-value">{{ form.county }}</div></div>
              <div class="pi"><div class="pi-label">State</div><div class="pi-value">{{ form.state }}</div></div>
              <div class="pi"><div class="pi-label">Report date</div><div class="pi-value">{{ reportDate }}</div></div>
            </div>

            <div class="info-bar">
              ℹ Source citations are displayed for PM reference only — they will not appear in the generated PDF.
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
          <div class="card-sub">
            Your report has been finalised. Download the PDF below.
          </div>
          <div v-if="pdfUrl" class="pdf-download-row">
            <a :href="pdfUrl" target="_blank" rel="noopener" class="primary-btn">
              Download PDF
            </a>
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

            <!-- Step 0 → generate report -->
            <button
              v-if="currentStep === 0"
              type="button"
              class="primary-btn"
              :disabled="isSaving"
              @click="handleNext"
            >
              {{ isSaving ? 'Saving...' : 'Generate report →' }}
            </button>

            <!-- Step 1 → finalize PDF -->
            <button
              v-if="currentStep === 1 && reportGenerated"
              type="button"
              class="secondary-btn"
              :disabled="isDraftSaved"
              @click="saveDraft"
            >
              {{ isDraftSaved ? 'Saved' : 'Save draft' }}
            </button>

            <button
              v-if="currentStep === 1 && reportGenerated"
              type="button"
              class="primary-btn"
              :disabled="isGeneratingPdf"
              @click="handleFinalize"
            >
              {{ isGeneratingPdf ? 'Generating PDF...' : 'Finalize & generate PDF' }}
            </button>

          </div>
        </div>

      </div>
    </div>
  </AppShell>
</template>

<script setup lang="ts">
import { reactive, ref, computed } from 'vue'
import AppShell from '@/components/layout/AppShell.vue'
import SirSectionCard from '@/components/sir/SirSectionCard.vue'
import SirUtilitiesSectionCard from '@/components/sir/SirUtilitiesSectionCard.vue'
import {
  saveGeneratedSir,
  generateSir,
  saveFindingsDraft,
  generatePdf,
  downloadPdf,
} from '@/api/openaiService'

// ── Types ─────────────────────────────────────────────────────────────────────

interface SirFieldSource { label: string; url: string }
interface SirReportField { fieldKey: string; value: string | null; source?: SirFieldSource }

interface SirUtilitiesData {
  water?:      SirReportField[]
  sewer?:      SirReportField[]
  electrical?: SirReportField[]
  gas?:        SirReportField[]
  telecom?:    SirReportField[]
}

interface SirSections {
  planningZoning?:       SirReportField[]
  parking?:              SirReportField[]
  landscaping?:          SirReportField[]
  utilities?:            SirUtilitiesData
  fireDepartment?:       SirReportField[]
  publicWorksDot?:       SirReportField[]
  stormwater?:           SirReportField[]
  erosionControl?:       SirReportField[]
  buildingRequirements?: SirReportField[]
  permitSummary?:        SirReportField[]
}

interface GisPortal {
  gisPortalId: number
  portalName?: string
  portalType?: string
  baseUrl?: string
}

// ── Steps ─────────────────────────────────────────────────────────────────────

const steps = [
  { key: 'parcel',  label: 'Parcel info' },
  { key: 'review',  label: 'Review & edit' },
  { key: 'pdf',     label: 'Finalize PDF' },
]

// ── State ─────────────────────────────────────────────────────────────────────

const currentStep    = ref(0)
const isDirty        = ref(true)
const isDraftSaved   = ref(false)
const isSaving       = ref(false)
const isGenerating   = ref(false)
const isGeneratingPdf = ref(false)
const reportGenerated = ref(false)
const reportProgress  = ref(0)
const reportDataId    = ref('')
const sirReportId     = ref('')
const pdfUrl          = ref('')
const resolvedPortal  = ref<GisPortal | null>(null)
const portalWarning   = ref(false)
const sections        = reactive<SirSections>({})

const reportDate = new Date().toLocaleDateString('en-US', {
  year: 'numeric', month: 'long', day: 'numeric'
})

// ── Form ──────────────────────────────────────────────────────────────────────

const form = reactive({
  parcelId:    '',
  projectName: '',
  zipCode:     '',
  city:        '',
  county:      '',
  state:       '',
  siteAddress: '',
  proposedUse: '',
  buildingSize: '',
})

// ── Validation ────────────────────────────────────────────────────────────────

function validateStep0(): boolean {
  if (!form.parcelId.trim()) {
    alert('Parcel ID is required.')
    return false
  }
  if (!form.county.trim() || !form.state.trim()) {
    alert('County and State are required.')
    return false
  }
  return true
}

// ── Navigation ────────────────────────────────────────────────────────────────

function goToStep(index: number): void {
  if (index <= currentStep.value) currentStep.value = index
}

function backStep(): void {
  if (currentStep.value > 0) currentStep.value -= 1
}

async function handleNext(): Promise<void> {
  if (currentStep.value === 0) {
    if (!validateStep0()) return
    await saveAndGenerate()
    return
  }
}

// ── Save & generate ───────────────────────────────────────────────────────────

async function saveAndGenerate(): Promise<void> {
  isSaving.value = true

  try {
    // Step 1 — save report header, resolve GIS portal
    const savePayload = {
      userId:      localStorage.getItem('userId') || '',
      parcelId:    form.parcelId,
      projectName: form.projectName,
      siteAddress: form.siteAddress,
      city:        form.city,
      county:      form.county,
      stateCode:   form.state,
      zipCode:     form.zipCode,
      proposedUse: form.proposedUse,
      buildingSize: form.buildingSize,
    }

    const saveResponse = await saveGeneratedSir(savePayload)
    const saved = saveResponse?.data

    if (!saved?.sirReportId) {
      throw new Error('Report saved but sirReportId was not returned.')
    }

    sirReportId.value  = saved.sirReportId
    reportDataId.value = saved.sirReportDataId

    // Show resolved GIS portal if returned
    if (saved.gisPortal) {
      resolvedPortal.value = saved.gisPortal
    } else {
      portalWarning.value = true
    }

    localStorage.setItem('currentReportId', saved.sirReportId)

    // Step 2 — advance to review step and start generation
    currentStep.value = 1
    isGenerating.value = true
    reportProgress.value = 10

    // Simulate progress while generation runs
    const ticker = setInterval(() => {
      if (reportProgress.value < 85) reportProgress.value += 5
    }, 1500)

    try {
      const genPayload = {
        sirReportId:  saved.sirReportId,
        userId:       localStorage.getItem('userId') || '',
        parcelId:     form.parcelId,
        siteAddress:  form.siteAddress,
        city:         form.city,
        county:       form.county,
        stateCode:    form.state,
        zipCode:      form.zipCode,
        projectName:  form.projectName,
        proposedUse:  form.proposedUse,
        buildingSize: form.buildingSize,
      }

      const genResponse = await generateSir(
        genPayload,
        saved.sirReportId,
        saved.gisPortal?.gisPortalId ?? null,
        'Strict'
      )

      reportProgress.value = 100
      clearInterval(ticker)

      const data = genResponse?.data
      if (!data?.success) {
        throw new Error(data?.errorMessage || 'Report generation failed.')
      }

      // Map per-section JSON strings into typed arrays
      mapSectionsFromResponse(data)
      reportGenerated.value = true
      isDirty.value = true

    } finally {
      clearInterval(ticker)
      isGenerating.value = false
    }

  } catch (err: any) {
    alert('Error: ' + (err?.message || 'Unknown error'))
    console.error('saveAndGenerate error:', err)
    isSaving.value = false
    isGenerating.value = false
  } finally {
    isSaving.value = false
  }
}

// ── Map response sections ─────────────────────────────────────────────────────

function mapSectionsFromResponse(data: any): void {
  const parse = (json: string | null): SirReportField[] => {
    if (!json) return []
    try { return JSON.parse(json) } catch { return [] }
  }

  const parseUtilities = (json: string | null): SirUtilitiesData | undefined => {
    if (!json) return undefined
    try { return JSON.parse(json) } catch { return undefined }
  }

  sections.planningZoning       = parse(data.planningZoningJson)
  sections.parking               = parse(data.parkingJson)
  sections.landscaping           = parse(data.landscapingJson)
  sections.utilities             = parseUtilities(data.utilitiesJson)
  sections.fireDepartment        = parse(data.fireDepartmentJson)
  sections.publicWorksDot        = parse(data.publicWorksDotJson)
  sections.stormwater            = parse(data.stormwaterJson)
  sections.erosionControl        = parse(data.erosionControlJson)
  sections.buildingRequirements  = parse(data.buildingRequirementsJson)
  sections.permitSummary         = parse(data.permitSummaryJson)
}

// ── Save draft ────────────────────────────────────────────────────────────────

async function saveDraft(): Promise<void> {
  try {
    await saveFindingsDraft({
      sirReportId: sirReportId.value,
      userId:      localStorage.getItem('userId') || '',
      jsonData:    '{}',   // legacy — sections already persisted by generate-sir
    })
    isDraftSaved.value = true
    isDirty.value = false
  } catch (err: any) {
    alert('Error saving draft: ' + err.message)
  }
}

// ── Finalize & generate PDF ───────────────────────────────────────────────────

async function handleFinalize(): Promise<void> {
  isGeneratingPdf.value = true
  try {
    const pdfResponse = await generatePdf(sirReportId.value)
    pdfUrl.value = pdfResponse?.data?.blobUrl || ''
    currentStep.value = 2
  } catch (err: any) {
    alert('Error generating PDF: ' + err.message)
  } finally {
    isGeneratingPdf.value = false
  }
}
</script>

<style scoped>
.sir-page { padding: 16px; max-width: 900px; margin: 0 auto; }
.sir-app  { display: flex; flex-direction: column; gap: 12px; }

/* Topbar */
.topbar { display: flex; align-items: center; justify-content: space-between; }
.topbar-title { font-size: 15px; font-weight: 600; color: #1d2733; }
.topbar-badge { font-size: 12px; color: #798491; background: #eef2f6; padding: 3px 10px; border-radius: 20px; }

/* Stepper */
.stepper { display: flex; align-items: center; gap: 0; padding: 4px 0; }
.step-item { display: flex; align-items: center; gap: 6px; }
.step-circle {
  width: 28px; height: 28px; border-radius: 50%;
  border: 2px solid #d7dee8; background: #fff;
  font-size: 12px; font-weight: 600; color: #798491;
  display: flex; align-items: center; justify-content: center;
  cursor: default;
}
.step-circle.active  { border-color: #185fa5; background: #185fa5; color: #fff; }
.step-circle.done    { border-color: #1d9e75; background: #1d9e75; color: #fff; }
.step-circle.clickable { cursor: pointer; }
.step-label { font-size: 12px; color: #798491; }
.step-label.active { color: #185fa5; font-weight: 600; }
.step-label.done   { color: #1d9e75; }
.step-line { flex: 1; height: 1px; background: #d7dee8; min-width: 24px; margin: 0 6px; }
.step-line.done { background: #1d9e75; }
.tick-svg { width: 10px; height: 10px; }

/* Card */
.card { background: #fff; border: 1px solid #d7dee8; border-radius: 12px; padding: 20px; }
.card-title { font-size: 15px; font-weight: 600; color: #1d2733; margin-bottom: 4px; }
.card-sub { font-size: 13px; color: #798491; margin-bottom: 16px; }

/* Form fields */
.field-row-3 {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 12px;
  margin-bottom: 12px;
}
.field-label { font-size: 12px; font-weight: 500; color: #425466; display: block; margin-bottom: 4px; }
.field-input {
  width: 100%; padding: 8px 10px; border: 1px solid #d7dee8;
  border-radius: 8px; font-size: 13px; color: #1d2733;
  background: #fff;
}
.field-input:focus { outline: none; border-color: #185fa5; box-shadow: 0 0 0 3px #185fa522; }
.required-asterisk { color: #d93025; margin-left: 3px; font-weight: 700; }

/* GIS portal confirmation */
.portal-confirm {
  margin-top: 14px;
  padding: 10px 14px;
  background: #e1f5ee;
  border: 1px solid #a8dfc9;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.portal-confirm-label { font-size: 12px; font-weight: 500; color: #085041; display: flex; align-items: center; gap: 8px; }
.portal-url { font-size: 11px; color: #185fa5; word-break: break-all; }
.portal-warning {
  margin-top: 14px;
  padding: 10px 14px;
  background: #fef9ec;
  border: 1px solid #fac775;
  border-radius: 8px;
  font-size: 12px;
  color: #854f0b;
}

/* Parcel bar */
.parcel-bar {
  background: #fff;
  border: 0.5px solid #d7dee8;
  border-radius: 10px;
  padding: 10px 16px;
  display: flex;
  gap: 24px;
  flex-wrap: wrap;
}
.pi { display: flex; flex-direction: column; gap: 2px; }
.pi-label { font-size: 10px; color: #798491; text-transform: uppercase; letter-spacing: 0.05em; }
.pi-value { font-size: 13px; font-weight: 500; color: #1d2733; }

/* Info bar */
.info-bar {
  background: #e6f1fb;
  border: 0.5px solid #85b7eb;
  border-radius: 8px;
  padding: 8px 14px;
  font-size: 12px;
  color: #0c447c;
}

/* Generating state */
.generating-state { text-align: center; }
.progress-bar-shell { height: 4px; background: #eef2f6; border-radius: 999px; overflow: hidden; margin-top: 16px; }
.progress-bar-fill  { height: 100%; background: #1d9e75; border-radius: 999px; transition: width 0.4s ease; }

/* Report step */
.report-step { display: flex; flex-direction: column; gap: 10px; }

/* PDF download */
.pdf-download-row { margin-top: 16px; display: flex; gap: 12px; }

/* Badges */
.badge { font-size: 11px; padding: 2px 8px; border-radius: 20px; font-weight: 500; }
.badge-green { background: #e1f5ee; color: #085041; }

/* Nav */
.nav-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 8px; }
.nav-back { font-size: 13px; color: #5f6b7a; background: transparent; border: 0; cursor: pointer; padding: 7px 0; }
.nav-actions { display: flex; align-items: center; gap: 12px; }

.primary-btn {
  background: #185fa5; color: #fff; border: 0;
  border-radius: 10px; padding: 10px 18px;
  font-size: 13px; font-weight: 600; cursor: pointer;
  text-decoration: none; display: inline-block;
}
.primary-btn:disabled { opacity: 0.6; cursor: not-allowed; }

.secondary-btn {
  height: 40px; padding: 0 18px; border-radius: 10px;
  border: 1px solid #d7dee8; background: #fff;
  color: #425466; font-weight: 600; cursor: pointer; font-size: 13px;
}
.secondary-btn:disabled { opacity: 0.6; cursor: not-allowed; }

@media (max-width: 900px) {
  .field-row-3 { grid-template-columns: 1fr; }
  .stepper { overflow-x: auto; padding-bottom: 8px; }
  .parcel-bar { gap: 12px; }
}
</style>
