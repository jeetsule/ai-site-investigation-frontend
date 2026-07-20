<template>
  <div class="sir-section">
    <div class="section-header">
      <span class="section-title">Utilities</span>
      <div class="section-actions">
        <button type="button" class="sec-btn" @click="editAll">Edit all</button>
      </div>
    </div>

    <div class="section-body">
      <template v-for="sub in subSections" :key="sub.key">
        <!-- Sub-section header -->
        <div class="sub-header">{{ sub.label }}</div>

        <!-- Fields for this sub-section -->
        <div
          v-for="field in sub.fields"
          :key="`${sub.key}-${field.fieldKey}`"
          class="sir-row"
        >
          <div class="row-label">{{ formatLabel(field.fieldKey) }}</div>
          <div class="row-right">

            <!-- View mode -->
            <div
              v-if="field._editMode !== true"
              class="view-mode"
              :class="{
                'pm-edited': field._state === 'edited',
                'pm-added':  field._state === 'added'
              }"
            >
              <div class="val-row">
                <span class="val-text">{{ field.value || '—' }}</span>
                <div class="view-actions">
                  <span v-if="field._state === 'edited'" class="edit-badge badge-edited">PM edited</span>
                  <span v-if="field._state === 'added'"  class="edit-badge badge-added">PM added</span>
                  <button type="button" class="vbtn" @click="openEdit(field)">Edit</button>
                  <button
                    v-if="field._state === 'edited' || field._state === 'added'"
                    type="button"
                    class="vbtn vbtn-revert"
                    @click="revertField(field, sub.key)"
                  >Revert</button>
                </div>
              </div>
              <div v-if="field.source?.url" class="source-line">
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
                  <path d="M4 1H2a1 1 0 00-1 1v6a1 1 0 001 1h6a1 1 0 001-1V6M6 1h3m0 0v3m0-3L4.5 5.5"
                    stroke="#6C8FB3" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                <span class="source-label">{{ field.source.label }}</span>
                <a :href="field.source.url" target="_blank" rel="noopener" class="source-url">
                  {{ field.source.url }}
                </a>
              </div>
            </div>

            <!-- Edit mode -->
            <div v-else class="edit-mode">
              <textarea
                v-model="field._draft"
                class="edit-textarea"
                rows="1"
                placeholder="Enter value..."
                @input="autoResize($event)"
                @paste="sanitisePaste($event, field)"
              />
              <div class="edit-hint">
                Paste from any source — HTML formatting stripped automatically
              </div>
              <div class="edit-actions">
                <button type="button" class="ebtn save"   @click="saveEdit(field, sub.key)">Save</button>
                <button type="button" class="ebtn cancel" @click="cancelEdit(field)">Cancel</button>
                <button type="button" class="ebtn revert" @click="revertField(field, sub.key)">
                  Revert to AI original
                </button>
              </div>
            </div>

          </div>
        </div>

        <!-- Add row per sub-section -->
        <div class="add-row-wrap">
          <button type="button" class="add-row-btn" @click="addRow(sub)">
            + Add row
          </button>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, nextTick } from 'vue'
import { saveOverrides, revertOverride } from '@/api/openaiService'

// ── Types ─────────────────────────────────────────────────────────────────────

interface SirFieldSource {
  label: string
  url: string
}

interface SirReportField {
  fieldKey: string
  value: string | null
  source?: SirFieldSource
  _editMode?: boolean
  _draft?: string
  _original?: string | null
  _state?: 'ai' | 'edited' | 'added'
}

interface SirUtilitiesData {
  water?:      SirReportField[]
  sewer?:      SirReportField[]
  electrical?: SirReportField[]
  gas?:        SirReportField[]
  telecom?:    SirReportField[]
}

interface SubSection {
  key: string
  label: string
  fields: SirReportField[]
}

// ── Props ─────────────────────────────────────────────────────────────────────

const props = defineProps<{
  utilitiesData: SirUtilitiesData
  reportDataId: string
}>()

// ── Sub-section setup ─────────────────────────────────────────────────────────

function hydrateFields(fields: SirReportField[] = []): SirReportField[] {
  return fields.map(f => ({
    ...f,
    _editMode: false,
    _draft: f.value ?? '',
    _original: f.value ?? null,
    _state: 'ai' as const
  }))
}

const subSections = reactive<SubSection[]>([
  { key: 'water',      label: 'Water',           fields: hydrateFields(props.utilitiesData.water) },
  { key: 'sewer',      label: 'Sanitary Sewer',  fields: hydrateFields(props.utilitiesData.sewer) },
  { key: 'electrical', label: 'Electrical',      fields: hydrateFields(props.utilitiesData.electrical) },
  { key: 'gas',        label: 'Gas',             fields: hydrateFields(props.utilitiesData.gas) },
  { key: 'telecom',    label: 'Telecommunications', fields: hydrateFields(props.utilitiesData.telecom) },
])

// ── Edit helpers ──────────────────────────────────────────────────────────────

function openEdit(field: SirReportField): void {
  field._draft = field.value ?? ''
  field._editMode = true
  nextTick(() => {
    const textareas = document.querySelectorAll('.edit-textarea')
    const last = textareas[textareas.length - 1] as HTMLTextAreaElement
    if (last) autoResizeEl(last)
  })
}

function cancelEdit(field: SirReportField): void {
  field._draft = field.value ?? ''
  field._editMode = false
}

async function saveEdit(field: SirReportField, subKey: string): Promise<void> {
  const newValue = (field._draft ?? '').trim()
  if (!newValue) return

  // FieldKey format: utilities.water.agencyName
  const fieldKey = `utilities.${subKey}.${field.fieldKey}`

  try {
    await saveOverrides(props.reportDataId, {
      overrides: [{
        fieldKey,
        overrideValue: newValue,
        originalValue: field._original ?? ''
      }]
    })
    field.value = newValue
    field._state = field._state === 'added' ? 'added' : 'edited'
    field._editMode = false
  } catch (err) {
    console.error('Failed to save override:', err)
    alert('Could not save — please try again.')
  }
}

async function revertField(field: SirReportField, subKey: string): Promise<void> {
  const fieldKey = `utilities.${subKey}.${field.fieldKey}`
  try {
    await revertOverride(props.reportDataId, fieldKey)
    field.value = field._original ?? ''
    field._state = 'ai'
    field._editMode = false
  } catch (err) {
    console.error('Failed to revert override:', err)
    alert('Could not revert — please try again.')
  }
}

function editAll(): void {
  subSections.forEach(sub => {
    sub.fields.forEach(f => {
      f._draft = f.value ?? ''
      f._editMode = true
    })
  })
}

// ── Add row ───────────────────────────────────────────────────────────────────

function addRow(sub: SubSection): void {
  const label = prompt(`Add row to ${sub.label}:`)
  if (!label?.trim()) return

  const key = label.trim()
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, '')
    .replace(/\s+(.)/g, (_, c) => c.toUpperCase())

  sub.fields.push({
    fieldKey: key,
    value: '',
    source: { label: '', url: '' },
    _editMode: true,
    _draft: '',
    _original: null,
    _state: 'added'
  })

  nextTick(() => {
    const textareas = document.querySelectorAll('.edit-textarea')
    const last = textareas[textareas.length - 1] as HTMLTextAreaElement
    if (last) last.focus()
  })
}

// ── Textarea helpers ──────────────────────────────────────────────────────────

function autoResize(event: Event): void {
  autoResizeEl(event.target as HTMLTextAreaElement)
}

function autoResizeEl(el: HTMLTextAreaElement): void {
  el.style.height = 'auto'
  el.style.height = el.scrollHeight + 'px'
}

function sanitisePaste(event: ClipboardEvent, field: SirReportField): void {
  event.preventDefault()
  const plain = event.clipboardData?.getData('text/plain') ?? ''
  const ta = event.target as HTMLTextAreaElement
  const start = ta.selectionStart ?? 0
  const end = ta.selectionEnd ?? 0
  field._draft = (field._draft ?? '').slice(0, start) + plain + (field._draft ?? '').slice(end)
  nextTick(() => autoResizeEl(ta))
}

// ── Label formatter ───────────────────────────────────────────────────────────

function formatLabel(key: string): string {
  if (!key) return ''
  const spaced = key
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
  return spaced.charAt(0).toUpperCase() + spaced.slice(1)
}
</script>

<style scoped>
.sir-section {
  background: #fff;
  border: 0.5px solid #d7dee8;
  border-radius: 10px;
  overflow: hidden;
}

.section-header {
  background: #d85a30;
  padding: 6px 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.section-title {
  font-size: 11px;
  font-weight: 600;
  color: #fff;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.section-actions { display: flex; gap: 6px; }

.sec-btn {
  font-size: 10px;
  padding: 2px 8px;
  border-radius: 3px;
  border: 1px solid rgba(255,255,255,0.5);
  background: transparent;
  color: #fff;
  cursor: pointer;
}

.sub-header {
  padding: 4px 12px;
  background: #f5c4b355;
  border-bottom: 0.5px solid #d7dee8;
  font-size: 10px;
  font-weight: 600;
  color: #712b13;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.sir-row {
  display: flex;
  border-bottom: 0.5px solid #d7dee8;
}

.row-label {
  width: 165px;
  flex-shrink: 0;
  padding: 8px 10px;
  font-size: 11px;
  font-weight: 500;
  color: #5f6b7a;
  background: #f8f9fb;
  border-right: 0.5px solid #d7dee8;
  line-height: 1.4;
}

.row-right {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.view-mode {
  padding: 7px 10px 6px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.view-mode.pm-edited { border-left: 3px solid #185fa5; background: #e6f1fb18; }
.view-mode.pm-added  { border-left: 3px solid #1d9e75; background: #e1f5ee18; }

.val-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
}

.val-text { font-size: 11px; color: #1d2733; line-height: 1.55; flex: 1; }

.view-actions {
  display: flex;
  gap: 5px;
  flex-shrink: 0;
  margin-top: 1px;
  align-items: center;
}

.vbtn {
  font-size: 10px;
  padding: 2px 7px;
  border-radius: 3px;
  border: 0.5px solid #d7dee8;
  background: transparent;
  color: #5f6b7a;
  cursor: pointer;
}

.vbtn:hover { background: #f0f4f8; }
.vbtn-revert { color: #a32d2d; border-color: #f09595; }

.edit-badge { font-size: 9px; padding: 1px 5px; border-radius: 3px; white-space: nowrap; }
.badge-edited { background: #e6f1fb; color: #185fa5; }
.badge-added  { background: #e1f5ee; color: #085041; }

.source-line {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 10px;
  color: #6c8fb3;
  flex-wrap: wrap;
}

.source-label { color: #798491; font-style: italic; }
.source-url { color: #185fa5; text-decoration: none; word-break: break-all; }
.source-url:hover { text-decoration: underline; }

.edit-mode {
  padding: 7px 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  border-left: 3px solid #185fa5;
  background: #e6f1fb10;
}

.edit-textarea {
  width: 100%;
  font-size: 11px;
  line-height: 1.6;
  padding: 6px 8px;
  border: 0.5px solid #185fa5;
  border-radius: 4px;
  background: #fff;
  color: #1d2733;
  font-family: inherit;
  resize: none;
  overflow: hidden;
  min-height: 32px;
}

.edit-textarea:focus { outline: none; box-shadow: 0 0 0 2px #185fa522; }
.edit-hint { font-size: 10px; color: #798491; }

.edit-actions { display: flex; gap: 6px; align-items: center; }

.ebtn { font-size: 10px; padding: 3px 10px; border-radius: 3px; cursor: pointer; border: 0.5px solid; }
.ebtn.save   { background: #185fa5; border-color: #185fa5; color: #fff; }
.ebtn.cancel { background: transparent; border-color: #d7dee8; color: #5f6b7a; }
.ebtn.revert { background: transparent; border-color: #f09595; color: #a32d2d; margin-left: auto; }

.add-row-wrap { padding: 7px 10px; border-top: 0.5px dashed #d7dee8; }
.add-row-btn {
  font-size: 11px;
  color: #185fa5;
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 0;
}
.add-row-btn:hover { text-decoration: underline; }
</style>
