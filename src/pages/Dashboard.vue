<script setup>
import { ref, onMounted, computed } from 'vue'
import { api } from '../lib/apiClient'
import { AlertTriangle, Users, Calendar, CheckCircle } from 'lucide-vue-next'
import { format, startOfWeek, endOfWeek, parseISO, isWithinInterval } from 'date-fns'

const stats = ref({
  totalStaff: 0,
  publishedMonths: 0,
  alerts: []
})

const loading = ref(true)

const fetchDashboardData = async () => {
  try {
    loading.value = true
    const [staff, rosters, shiftTypes] = await Promise.all([
      api.get('/api/staff'),
      api.get('/api/rosters'),
      api.get('/api/shifts')
    ])

    stats.value.totalStaff = staff.filter(s => s.is_active).length

    // Calculate weekly hours for the current week
    const now = new Date()
    const weekStart = startOfWeek(now, { weekStartsOn: 1 }) // Monday
    const weekEnd = endOfWeek(now, { weekStartsOn: 1 }) // Sunday

    const currentWeekRosters = rosters.filter(r => {
      const d = parseISO(r.shift_date)
      return isWithinInterval(d, { start: weekStart, end: weekEnd })
    })

    const hoursPerStaff = {}
    currentWeekRosters.forEach(r => {
      if (!hoursPerStaff[r.staff_id]) hoursPerStaff[r.staff_id] = 0
      const st = shiftTypes.find(s => s.id === r.shift_id)
      const duration = parseFloat(st?.duration_hours || 0)
      hoursPerStaff[r.staff_id] += duration
    })

    const overworkAlerts = []
    staff.forEach(s => {
      const hours = hoursPerStaff[s.id] || 0
      if (hours > 48) {
        overworkAlerts.push({
          staff: s,
          hours: hours
        })
      }
    })

    stats.value.alerts = overworkAlerts
  } catch (error) {
    console.error(error)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchDashboardData()
})
</script>

<template>
  <div class="space-y-6">
    <div class="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
      <div>
        <h1 class="text-2xl font-bold text-navy-900">แดชบอร์ด (Dashboard)</h1>
        <p class="text-slate-500 mt-1">ภาพรวมของระบบตารางเวรและการแจ้งเตือน</p>
      </div>
    </div>

    <div v-if="loading" class="flex justify-center p-12">
      <div class="w-8 h-8 border-4 border-teal-500 border-t-transparent rounded-full animate-spin"></div>
    </div>

    <div v-else class="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex items-center">
        <div class="w-14 h-14 rounded-full bg-teal-100 text-teal-600 flex items-center justify-center mr-4">
          <Users size="28" />
        </div>
        <div>
          <p class="text-slate-500 text-sm font-medium">บุคลากรที่เปิดใช้งาน</p>
          <h3 class="text-2xl font-bold text-navy-900">{{ stats.totalStaff }} คน</h3>
        </div>
      </div>

      <div class="md:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <h3 class="text-lg font-bold text-navy-800 mb-4 flex items-center">
          <AlertTriangle class="mr-2 text-rose-500" />
          การแจ้งเตือน (กฎหมายแรงงาน - สัปดาห์นี้)
        </h3>
        
        <div v-if="stats.alerts.length === 0" class="p-4 bg-emerald-50 rounded-xl border border-emerald-100 flex items-start">
          <CheckCircle class="text-emerald-500 mr-3 mt-0.5" />
          <div>
            <p class="text-emerald-800 font-medium">ไม่มีการทำผิดข้อกำหนด</p>
            <p class="text-emerald-600 text-sm">สัปดาห์นี้ไม่มีพนักงานคนใดที่ชั่วโมงทำงานเกิน 48 ชั่วโมง/สัปดาห์</p>
          </div>
        </div>

        <div v-else class="space-y-3">
          <div v-for="alert in stats.alerts" :key="alert.staff.id" class="p-4 bg-rose-50 rounded-xl border border-rose-100 flex items-start">
            <AlertTriangle class="text-rose-500 mr-3 mt-0.5" />
            <div>
              <p class="text-rose-800 font-medium">ชั่วโมงทำงานเกินกำหนด: {{ alert.staff.first_name }} {{ alert.staff.last_name }}</p>
              <p class="text-rose-600 text-sm">ชั่วโมงทำงานรวมสัปดาห์นี้: <strong>{{ alert.hours }} ชั่วโมง</strong> (เกินเพดาน 48 ชั่วโมง)</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
