<script setup>
import { ref, onMounted, computed } from 'vue'
import { api } from '../lib/apiClient'
import Swal from 'sweetalert2'
import ShiftPalette from '../components/ShiftPalette.vue'
import RosterTable from '../components/RosterTable.vue'
import { Download, Printer, Sparkles, CheckCircle, Lock, Trash2 } from 'lucide-vue-next'
import * as XLSX from 'xlsx'
import { format, getDaysInMonth } from 'date-fns'

const selectedMonth = ref(format(new Date(), 'yyyy-MM'))
const startDate = ref(new Date())
const daysView = ref(31)
const rosterStatus = ref('DRAFT')

const currentMonthStr = computed(() => selectedMonth.value)

const updateMonth = () => {
  const [year, month] = selectedMonth.value.split('-')
  const start = new Date(year, parseInt(month) - 1, 1)
  startDate.value = start
  daysView.value = getDaysInMonth(start)
  fetchData()
}

const shiftTypes = ref([])
const staffList = ref([])
const rosters = ref([])
const holidays = ref([])
const selectedShiftType = ref(null)

const loading = ref(true)

const fetchData = async () => {
  try {
    loading.value = true
    
    // Fetch Shifts
    const shifts = await api.get('/api/shifts')
    shiftTypes.value = shifts
    
    // Select default 'M' shift
    if (shifts.length > 0) {
      selectedShiftType.value = shifts.find(s => s.code === 'M') || shifts[0]
    }

    // Fetch Staff
    const staff = await api.get('/api/staff')
    staffList.value = staff.sort((a, b) => {
      const orderA = a.seniority_order ?? 999;
      const orderB = b.seniority_order ?? 999;
      return orderA - orderB;
    })

    // Fetch Rosters, Status, and Holidays
    const [rosterData, statusRes, holidaysRes] = await Promise.all([
      api.get('/api/rosters'),
      api.get(`/api/roster-status/${currentMonthStr.value}`).catch(() => ({ status: 'DRAFT' })),
      api.get('/api/holidays').catch(() => [])
    ])
    rosters.value = rosterData
    rosterStatus.value = statusRes.status || 'DRAFT'
    holidays.value = holidaysRes

  } catch (error) {
    console.error('Error fetching data:', error)
    Swal.fire('ข้อผิดพลาด', 'ไม่สามารถโหลดข้อมูลได้', 'error')
  } finally {
    loading.value = false
  }
}

const autoGenerate = async () => {
  if (rosterStatus.value === 'PUBLISHED') {
    Swal.fire('ตารางถูกล็อค', 'ตารางเวรเดือนนี้ประกาศใช้แล้ว ไม่สามารถจัดอัตโนมัติได้', 'error')
    return
  }

  const result = await Swal.fire({
    title: 'จัดเวรอัตโนมัติ (AI)',
    text: "ระบบจะล้างตารางและใช้ AI จัดเวรให้ใหม่ทั้งหมด คุณต้องการดำเนินการต่อหรือไม่?",
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'ใช่, จัดเวรอัตโนมัติ',
    cancelButtonText: 'ยกเลิก'
  })

  if (result.isConfirmed) {
    try {
      Swal.fire({ title: 'กำลังจัดเวร...', allowOutsideClick: false, didOpen: () => Swal.showLoading() })
      const res = await api.post('/api/rosters/auto-generate', { month: currentMonthStr.value })
      await fetchData()
      Swal.fire('จัดเวรสำเร็จ', `จัดเวรสำเร็จแล้ว`, 'success')
    } catch (err) {
      console.error(err)
      Swal.fire('เกิดข้อผิดพลาด', err.message || 'ไม่สามารถจัดเวรอัตโนมัติได้', 'error')
    }
  }
}
const clearRoster = async () => {
  if (rosterStatus.value === 'PUBLISHED') {
    Swal.fire('ตารางถูกล็อค', 'ตารางเวรเดือนนี้ประกาศใช้แล้ว ไม่สามารถล้างข้อมูลได้', 'error')
    return
  }

  const result = await Swal.fire({
    title: 'ยืนยันล้างข้อมูล',
    text: "ตารางเวรทั้งหมดในเดือนนี้จะถูกลบ คุณต้องการดำเนินการต่อหรือไม่?",
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#ef4444',
    confirmButtonText: 'ใช่, ล้างข้อมูล',
    cancelButtonText: 'ยกเลิก'
  })

  if (result.isConfirmed) {
    try {
      Swal.fire({ title: 'กำลังล้างข้อมูล...', allowOutsideClick: false, didOpen: () => Swal.showLoading() })
      await api.post('/api/rosters/clear', { month: currentMonthStr.value })
      await fetchData()
      Swal.fire('สำเร็จ', 'ล้างข้อมูลตารางเวรเรียบร้อยแล้ว', 'success')
    } catch (err) {
      console.error(err)
      Swal.fire('เกิดข้อผิดพลาด', err.message || 'ไม่สามารถล้างข้อมูลได้', 'error')
    }
  }
}

const publishRoster = async () => {
  const result = await Swal.fire({
    title: 'ยืนยันการประกาศตาราง',
    text: "เมื่อประกาศแล้ว จะไม่สามารถแก้ไขได้อีก พนักงานจะเห็นตารางและขอแลกเวรได้",
    icon: 'question',
    showCancelButton: true,
    confirmButtonText: 'ยืนยันประกาศ',
    cancelButtonText: 'ยกเลิก',
    confirmButtonColor: '#0d9488'
  })

  if (result.isConfirmed) {
    try {
      await api.post(`/api/roster-status/${currentMonthStr.value}`, { status: 'PUBLISHED' })
      rosterStatus.value = 'PUBLISHED'
      Swal.fire('ประกาศตารางสำเร็จ', 'พนักงานสามารถดูตารางเวรได้แล้ว', 'success')
    } catch (err) {
      console.error(err)
      Swal.fire('เกิดข้อผิดพลาด', 'ไม่สามารถประกาศตารางได้', 'error')
    }
  }
}

onMounted(() => {
  updateMonth()
})

const handleSelectShift = (shift) => {
  if (rosterStatus.value === 'PUBLISHED') return
  selectedShiftType.value = shift
}

const getSessionUser = () => {
  const sessionStr = localStorage.getItem('session')
  if (sessionStr) {
    try {
      const session = JSON.parse(sessionStr)
      return session.user
    } catch (e) {
      return null
    }
  }
  return null
}

const handleCellClick = async ({ staff, date, currentRosters }) => {
  if (rosterStatus.value === 'PUBLISHED') {
    Swal.fire('แจ้งเตือน', 'ตารางถูกประกาศแล้ว ไม่สามารถแก้ไขได้', 'warning')
    return
  }
  
  if (!selectedShiftType.value) {
    Swal.fire('แจ้งเตือน', 'กรุณาเลือกประเภทเวรจากพาเลทด้านซ้ายก่อน', 'warning')
    return
  }

  // Permissions & Limits for OFF and L
  if (selectedShiftType.value.code === 'OFF' || selectedShiftType.value.code === 'L') {
    const currentUser = getSessionUser()
    const isOwner = currentUser && String(currentUser.staff_id) === String(staff.id)
    
    // Admin check removed as per strict requirement, only owner can manage
    if (!isOwner) {
      Swal.fire('แจ้งเตือน', 'คุณสามารถจัดการวันหยุด (OFF) และวันลา (L) ได้เฉพาะของตนเองเท่านั้น', 'warning')
      return
    }

    const newShiftIds = currentRosters.map(r => r.shift_id)
    // If adding a new OFF/L (not removing)
    if (!newShiftIds.includes(selectedShiftType.value.id)) {
      const currentDate = new Date()
      const targetDate = new Date(date)
      const monthDiff = (targetDate.getFullYear() - currentDate.getFullYear()) * 12 + (targetDate.getMonth() - currentDate.getMonth())
      
      if (monthDiff > 3) {
        Swal.fire('แจ้งเตือน', 'สามารถจองวันหยุดล่วงหน้าได้สูงสุด 3 เดือนนับจากเดือนปัจจุบันเท่านั้น', 'warning')
        return
      }
      if (monthDiff < 0) {
         Swal.fire('แจ้งเตือน', 'ไม่สามารถจองวันหยุดย้อนหลังได้', 'warning')
         return
      }
    }
  }

  if (staff.do_not_schedule_months && staff.do_not_schedule_months.includes(currentMonthStr.value)) {
    Swal.fire('แจ้งเตือน', 'พนักงานท่านนี้งดจัดเวรในเดือนนี้', 'warning')
    return
  }

  try {
    let newShiftIds = currentRosters.map(r => r.shift_id)
    if (newShiftIds.includes(selectedShiftType.value.id)) {
      newShiftIds = newShiftIds.filter(id => id !== selectedShiftType.value.id)
    } else {
      newShiftIds.push(selectedShiftType.value.id)
    }

    await api.post('/api/rosters', { staff_id: staff.id, shift_date: date, shift_ids: newShiftIds })
    rosters.value = rosters.value.filter(r => !(r.staff_id === staff.id && r.shift_date.startsWith(date)))
    newShiftIds.forEach(shiftId => {
      rosters.value.push({ id: Math.random().toString(), staff_id: staff.id, shift_date: date, shift_id: shiftId })
    })
  } catch (error) {
    console.error('Save error:', error)
    Swal.fire('ข้อผิดพลาด', 'ไม่สามารถบันทึกข้อมูลได้', 'error')
  }
}

const exportExcel = () => {
  const ws = XLSX.utils.json_to_sheet(rosters.value)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "Rosters")
  XLSX.writeFile(wb, "rosters.xlsx")
}

const printRoster = () => {
  window.print()
}
</script>

<template>
  <div class="h-full flex flex-col space-y-4 print:space-y-0">
    <div class="bg-teal-50 border border-teal-200 rounded-xl p-4 flex items-center justify-between shadow-sm print:hidden">
      <div class="flex items-center space-x-3 text-teal-800">
        <span class="text-xl">🔷</span>
        <p><strong>คำแนะนำ:</strong> จิ้มเลือกประเภทเวร ที่แถบด้านซ้าย แล้วคลิกลงบนช่องตารางเพื่อสลับเวรของพนักงานแต่ละคนได้ทันที หรือกดปุ่ม จัดเวรอัตโนมัติ เพื่อทดลองระบบคำนวณเวร</p>
      </div>
      <div class="flex items-center space-x-2">
        <label class="text-sm font-medium text-teal-800">เลือกเดือน:</label>
        <input type="month" v-model="selectedMonth" @change="updateMonth" class="border border-teal-200 rounded-lg px-3 py-1.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500 font-medium text-sm" />
      </div>
    </div>

    <div class="flex justify-between items-center print:hidden">
      <div class="flex space-x-3">
        <button @click="exportExcel" class="flex items-center space-x-2 px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors shadow-sm text-sm font-medium">
          <Download class="w-4 h-4" />
          <span>Export Excel</span>
        </button>
        <button @click="printRoster" class="flex items-center space-x-2 px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors shadow-sm text-sm font-medium">
          <Printer class="w-4 h-4" />
          <span>Print</span>
        </button>
      </div>
      <div class="flex items-center space-x-3">
        <button v-if="rosterStatus === 'DRAFT'" @click="clearRoster" class="px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white rounded-lg font-medium shadow-md transition-all flex items-center">
          <Trash2 :size="18" class="mr-2" />
          ล้างข้อมูล
        </button>
        <button v-if="rosterStatus === 'DRAFT'" @click="autoGenerate" class="px-4 py-2 bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-600 hover:to-indigo-600 text-white rounded-lg font-medium shadow-md transition-all flex items-center">
          <Sparkles :size="18" class="mr-2" />
          จัดเวรอัตโนมัติ (AI)
        </button>
        <button v-if="rosterStatus === 'DRAFT'" @click="publishRoster" class="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-medium shadow-md transition-all flex items-center">
          <CheckCircle :size="18" class="mr-2" />
          ประกาศตารางเวร (Publish)
        </button>
        <div v-if="rosterStatus === 'PUBLISHED'" class="px-4 py-2 bg-emerald-100 text-emerald-800 rounded-lg font-medium border border-emerald-300 flex items-center">
          <Lock :size="18" class="mr-2" />
          ตารางถูกประกาศแล้ว
        </div>
      </div>
    </div>

    <div v-if="loading" class="flex-1 flex justify-center items-center">
      <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600"></div>
    </div>

    <div v-else class="flex-1 flex flex-col lg:flex-row gap-6">
      <div class="w-full lg:w-72 flex-shrink-0 print:hidden">
        <ShiftPalette 
          :shift-types="shiftTypes" 
          :selected-shift="selectedShiftType"
          @select-shift="handleSelectShift"
        />
      </div>
      
      <!-- Right Content (Table) -->
      <div class="flex-1 overflow-hidden min-h-[500px]">
        <RosterTable 
          :start-date="startDate"
          :days="daysView"
          :staff-list="staffList"
          :shift-types="shiftTypes"
          :rosters="rosters"
          :holidays="holidays"
          :current-month="currentMonthStr"
          @cell-click="handleCellClick"
        />
      </div>
    </div>
  </div>
</template>

<style>
@media print {
  body * {
    visibility: hidden;
  }
  #app, #app * {
    visibility: visible;
  }
  #app {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
  }
}
</style>
