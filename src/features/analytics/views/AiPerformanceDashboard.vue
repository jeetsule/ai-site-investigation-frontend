<template>
  <AppShell active-key="analytics" title="Analytics">
    <div class="analytics-page">

      <!-- Header -->
      <div class="page-header">
        <div>
          <div class="page-title">AI Performance Dashboard</div>
          <div class="page-sub">How the SIR platform learns from PM corrections over time</div>
        </div>
        <span class="badge-live">Live data</span>
      </div>

      <!-- Loading state -->
      <div v-if="loading" class="loading-state">
        Loading analytics...
      </div>

      <template v-else-if="data">

        <!-- KPI row -->
        <div class="kpi-row">
          <div class="kpi">
            <div class="kpi-label">Reports generated</div>
            <div class="kpi-value">{{ data.totalReports }}</div>
            <div class="kpi-delta delta-good">{{ data.reportsThisMonth }} this month</div>
          </div>
          <div class="kpi">
            <div class="kpi-label">AI accuracy rate</div>
            <div class="kpi-value">{{ data.aiAccuracyPct }}%</div>
            <div class="kpi-delta delta-good">Fields correct without PM edits</div>
          </div>
          <div class="kpi">
            <div class="kpi-label">Fields auto-populated</div>
            <div class="kpi-value">{{ data.totalFieldsPopulated.toLocaleString() }}</div>
            <div class="kpi-delta delta-good">By AI across all reports</div>
          </div>
          <div class="kpi">
            <div class="kpi-label">PM corrections made</div>
            <div class="kpi-value">{{ data.totalCorrections }}</div>
            <div class="kpi-delta delta-warn">{{ data.correctionsThisMonth }} this month</div>
          </div>
        </div>

        <div class="grid-2">

          <!-- Override rate trend -->
          <div class="card">
            <div class="card-title">Override rate trend</div>
            <div class="card-sub">Fewer corrections = AI is learning · goal below 15%</div>
            <div class="chart-area" v-if="data.overrideRateTrend?.length">
              <div class="bar-chart">
                <div
                  v-for="item in data.overrideRateTrend"
                  :key="item.monthLabel"
                  class="bar-col"
                >
                  <div class="bar-label-top">{{ item.overrideRatePct }}%</div>
                  <div class="bar-track">
                    <div
                      class="bar-fill"
                      :style="{ height: Math.min(item.overrideRatePct * 2, 100) + '%' }"
                    />
                  </div>
                  <div class="bar-label-bot">{{ item.monthLabel.slice(5) }}</div>
                </div>
              </div>
              <div class="target-line-label">Target: 15%</div>
            </div>
            <div v-else class="no-data">Not enough data yet — generate more reports to see the trend.</div>
            <div class="trend-note" v-if="data.overrideRateTrend?.length > 1">
              ↓ AI improving with each report cycle
            </div>
          </div>

          <!-- Top corrected fields -->
          <div class="card">
            <div class="card-title">Top fields needing improvement</div>
            <div class="card-sub">Fields most frequently corrected by PMs — drives prompt updates</div>
            <div v-if="data.topCorrectedFields?.length" style="margin-top: 8px;">
              <div
                v-for="field in data.topCorrectedFields"
                :key="field.fieldKey"
                class="field-row"
              >
                <div class="field-label" :title="field.fieldKey">
                  {{ formatFieldKey(field.fieldKey) }}
                </div>
                <div class="field-bar-wrap">
                  <div
                    class="field-bar"
                    :style="{ width: (field.overrideCount / (data.topCorrectedFields[0]?.overrideCount || 1) * 100) + '%' }"
                  />
                </div>
                <div class="field-count">{{ field.overrideCount }}</div>
              </div>
            </div>
            <div v-else class="no-data">No PM corrections recorded yet.</div>
          </div>

        </div>

        <div class="grid-2">

          <!-- Monthly report stats -->
          <div class="card">
            <div class="card-title">Reports generated per month</div>
            <div class="card-sub">Last 6 months</div>
            <div v-if="data.monthlyStats?.length" class="monthly-list">
              <div
                v-for="month in data.monthlyStats"
                :key="month.monthLabel"
                class="monthly-row"
              >
                <div class="monthly-label">{{ month.monthLabel }}</div>
                <div class="monthly-bar-wrap">
                  <div
                    class="monthly-bar"
                    :style="{ width: (month.totalReports / maxMonthlyReports * 100) + '%' }"
                  />
                </div>
                <div class="monthly-count">{{ month.totalReports }}</div>
                <span class="pill pill-green">{{ month.completed }} complete</span>
              </div>
            </div>
            <div v-else class="no-data">No reports generated yet.</div>
          </div>

          <!-- Most corrected field highlight -->
          <div class="card">
            <div class="card-title">AI learning summary</div>
            <div class="card-sub">Key insights from PM correction patterns</div>
            <div class="insight-list">
              <div class="insight-item">
                <div class="insight-icon">🎯</div>
                <div>
                  <div class="insight-label">Most corrected field</div>
                  <div class="insight-value">{{ formatFieldKey(data.mostCorrectedField || '—') }}</div>
                </div>
              </div>
              <div class="insight-item">
                <div class="insight-icon">📈</div>
                <div>
                  <div class="insight-label">Fields auto-populated per report</div>
                  <div class="insight-value">
                    {{ data.totalReports > 0
                      ? Math.round(data.totalFieldsPopulated / data.totalReports)
                      : 0 }} avg fields
                  </div>
                </div>
              </div>
              <div class="insight-item">
                <div class="insight-icon">✅</div>
                <div>
                  <div class="insight-label">PM acceptance rate</div>
                  <div class="insight-value">{{ data.aiAccuracyPct }}% of fields accepted as-is</div>
                </div>
              </div>
              <div class="insight-item">
                <div class="insight-icon">🔧</div>
                <div>
                  <div class="insight-label">Prompt improvement opportunity</div>
                  <div class="insight-value">
                    {{ data.topCorrectedFields?.[0]
                      ? 'Update ' + formatFieldKey(data.topCorrectedFields[0].fieldKey) + ' extraction'
                      : 'No improvements needed yet' }}
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>

      </template>

      <div v-else class="loading-state">Failed to load analytics data.</div>

    </div>
  </AppShell>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import AppShell from '@/components/layout/AppShell.vue'
import { getAnalytics } from '@/api/openaiService'

interface MonthlyOverrideRate {
  monthLabel: string
  totalReports: number
  totalOverrides: number
  overrideRatePct: number
}

interface FieldOverrideCount {
  fieldKey: string
  overrideCount: number
}

interface MonthlyReportStats {
  monthLabel: string
  totalReports: number
  completed: number
  drafts: number
}

interface AnalyticsData {
  totalReports: number
  reportsThisMonth: number
  totalFieldsPopulated: number
  totalCorrections: number
  correctionsThisMonth: number
  aiAccuracyPct: number
  mostCorrectedField: string | null
  overrideRateTrend: MonthlyOverrideRate[]
  topCorrectedFields: FieldOverrideCount[]
  monthlyStats: MonthlyReportStats[]
}

const loading = ref(true)
const data    = ref<AnalyticsData | null>(null)

const maxMonthlyReports = computed(() =>
  Math.max(...(data.value?.monthlyStats?.map(m => m.totalReports) ?? [1]))
)

onMounted(async () => {
  try {
    const response = await getAnalytics()
    data.value = response?.data
  } catch (err) {
    console.error('Failed to load analytics:', err)
  } finally {
    loading.value = false
  }
})

function formatFieldKey(key: string): string {
  if (!key) return '—'
  // "planningZoning.setbackRequirements" → "Setback Requirements"
  const field = key.includes('.') ? key.split('.').pop()! : key
  return field
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^./, s => s.toUpperCase())
}
</script>

<style scoped>
.analytics-page { padding: 20px; max-width: 1000px; margin: 0 auto; display: flex; flex-direction: column; gap: 14px; }

.page-header { display: flex; align-items: center; justify-content: space-between; }
.page-title { font-size: 18px; font-weight: 600; color: #1d2733; }
.page-sub { font-size: 13px; color: #798491; margin-top: 2px; }
.badge-live { font-size: 11px; background: #e1f5ee; color: #085041; padding: 3px 10px; border-radius: 20px; font-weight: 500; }

.loading-state { text-align: center; padding: 40px; color: #798491; font-size: 14px; }

.kpi-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
.kpi { background: #fff; border: 1px solid #d7dee8; border-radius: 12px; padding: 16px; }
.kpi-label { font-size: 12px; color: #798491; margin-bottom: 6px; }
.kpi-value { font-size: 28px; font-weight: 600; color: #1d2733; line-height: 1; }
.kpi-delta { font-size: 12px; margin-top: 5px; }
.delta-good { color: #085041; }
.delta-warn { color: #854f0b; }

.grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.card { background: #fff; border: 1px solid #d7dee8; border-radius: 12px; padding: 18px; }
.card-title { font-size: 14px; font-weight: 600; color: #1d2733; margin-bottom: 4px; }
.card-sub { font-size: 12px; color: #798491; margin-bottom: 12px; }
.no-data { font-size: 13px; color: #798491; font-style: italic; padding: 12px 0; }

/* Bar chart */
.chart-area { position: relative; }
.bar-chart { display: flex; align-items: flex-end; gap: 8px; height: 120px; padding-bottom: 24px; }
.bar-col { display: flex; flex-direction: column; align-items: center; flex: 1; gap: 4px; height: 100%; }
.bar-label-top { font-size: 11px; color: #798491; }
.bar-track { flex: 1; width: 100%; background: #f0f4f8; border-radius: 4px; display: flex; align-items: flex-end; overflow: hidden; }
.bar-fill { width: 100%; background: #185fa5; border-radius: 4px; transition: height 0.4s ease; min-height: 4px; }
.bar-label-bot { font-size: 10px; color: #798491; position: absolute; bottom: 4px; }
.target-line-label { font-size: 11px; color: #1d9e75; margin-top: 6px; }
.trend-note { font-size: 12px; color: #085041; margin-top: 8px; }

/* Field rows */
.field-row { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.field-label { font-size: 12px; color: #5f6b7a; width: 160px; flex-shrink: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.field-bar-wrap { flex: 1; height: 6px; background: #f0f4f8; border-radius: 3px; overflow: hidden; }
.field-bar { height: 100%; background: #185fa5; border-radius: 3px; transition: width 0.4s ease; }
.field-count { font-size: 12px; color: #798491; width: 24px; text-align: right; }

/* Monthly stats */
.monthly-list { display: flex; flex-direction: column; gap: 8px; }
.monthly-row { display: flex; align-items: center; gap: 8px; }
.monthly-label { font-size: 12px; color: #5f6b7a; width: 56px; flex-shrink: 0; }
.monthly-bar-wrap { flex: 1; height: 8px; background: #f0f4f8; border-radius: 4px; overflow: hidden; }
.monthly-bar { height: 100%; background: #1d9e75; border-radius: 4px; transition: width 0.4s ease; min-width: 4px; }
.monthly-count { font-size: 12px; color: #798491; width: 20px; text-align: right; }
.pill { font-size: 10px; padding: 2px 7px; border-radius: 20px; white-space: nowrap; }
.pill-green { background: #e1f5ee; color: #085041; }

/* Insights */
.insight-list { display: flex; flex-direction: column; gap: 14px; margin-top: 4px; }
.insight-item { display: flex; align-items: flex-start; gap: 12px; }
.insight-icon { font-size: 18px; flex-shrink: 0; margin-top: 1px; }
.insight-label { font-size: 12px; color: #798491; margin-bottom: 2px; }
.insight-value { font-size: 13px; font-weight: 500; color: #1d2733; }

@media (max-width: 768px) {
  .kpi-row { grid-template-columns: 1fr 1fr; }
  .grid-2   { grid-template-columns: 1fr; }
}
</style>
