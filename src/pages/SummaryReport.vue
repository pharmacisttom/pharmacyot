<script setup>
import { ref, onMounted, computed } from 'vue'
import { api } from '../lib/apiClient'
import Swal from 'sweetalert2'
import { Printer, Download } from 'lucide-vue-next'
import { format, getDaysInMonth, startOfMonth, addDays } from 'date-fns'
import { th } from 'date-fns/locale'
import * as XLSX from 'xlsx'

const loading = ref(true)
const shiftTypes = ref([])
const staffList = ref([])
const rosters = ref([])

// Month Selection
const selectedDate = ref(format(new Date(), 'yyyy-MM'))

const fetchData = async () => {
  try {
    loading.value = true
    
    // Fetch Shifts
    shiftTypes.value = await api.get('/api/shifts')
    
    // Fetch Staff
    staffList.value = await api.get('/api/staff')

    // Fetch Rosters
    rosters.value = await api.get('/api/rosters')

  } catch (error) {
    console.error('Error fetching data:', error)
    Swal.fire('ข้อผิดพลาด', 'ไม่สามารถโหลดข้อมูลได้', 'error')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchData()
})

const daysInMonth = computed(() => {
  const [year, month] = selectedDate.value.split('-')
  const date = new Date(year, parseInt(month) - 1, 1)
  return getDaysInMonth(date)
})

const dateColumns = computed(() => {
  const cols = []
  const [year, month] = selectedDate.value.split('-')
  const start = new Date(year, parseInt(month) - 1, 1)
  
  for (let i = 0; i < daysInMonth.value; i++) {
    const d = addDays(start, i)
    cols.push({
      date: d,
      formattedDate: format(d, 'yyyy-MM-dd'),
      dayNumber: format(d, 'd')
    })
  }
  return cols
})

const getRostersForCell = (staffId, dateStr) => {
  return rosters.value.filter(r => r.staff_id === staffId && r.shift_date.startsWith(dateStr))
}

const getShiftType = (shiftId) => {
  return shiftTypes.value.find(s => s.id === shiftId)
}

const renderCell = (staffId, dateStr) => {
  const cellRosters = getRostersForCell(staffId, dateStr)
  if (cellRosters.length === 0) return ''
  
  // Return shift codes joined by slash (e.g. "ช1/บ")
  return cellRosters.map(r => {
    const st = getShiftType(r.shift_id)
    return st ? st.code : '?'
  }).join('/')
}

const calculateTotalDays = (staffId) => {
  let daysWorked = 0
  dateColumns.value.forEach(col => {
    if (getRostersForCell(staffId, col.formattedDate).length > 0) {
      daysWorked++
    }
  })
  return daysWorked
}

const calculateTotalHours = (staffId) => {
  let totalHours = 0
  dateColumns.value.forEach(col => {
    const dailyRosters = getRostersForCell(staffId, col.formattedDate)
    dailyRosters.forEach(r => {
      const st = getShiftType(r.shift_id)
      if (st && st.duration_hours) {
        totalHours += parseFloat(st.duration_hours)
      }
    })
  })
  return totalHours
}

const calculateTotalMoney = (staff) => {
  let totalMoney = 0
  dateColumns.value.forEach(col => {
    const dailyRosters = getRostersForCell(staff.id, col.formattedDate)
    dailyRosters.forEach(r => {
      const st = getShiftType(r.shift_id)
      if (st && st.duration_hours) {
        const hours = parseFloat(st.duration_hours)
        if (hours === 8) {
          totalMoney += parseFloat(staff.rate_8hr || 0)
        } else if (hours === 4) {
          totalMoney += parseFloat(staff.rate_4hr || 0)
        } else {
          // Fallback just in case
          totalMoney += (hours / 8) * parseFloat(staff.rate_8hr || 0)
        }
      }
    })
  })
  return totalMoney
}

const printReport = () => {
  window.print()
}

const exportExcel = () => {
  const tableData = []
  
  // Header row
  const header = ['ลำดับ', 'ชื่อ-สกุล', 'ตำแหน่ง']
  dateColumns.value.forEach(c => header.push(c.dayNumber))
  header.push('รวมวัน')
  header.push('รวม ชม.')
  header.push('ยอดเงิน (บาท)')
  tableData.push(header)

  // Data rows
  staffList.value.forEach((staff, index) => {
    const row = [
      index + 1,
      `${staff.first_name} ${staff.last_name}`,
      staff.position_title || staff.role
    ]
    dateColumns.value.forEach(c => {
      row.push(renderCell(staff.id, c.formattedDate))
    })
    row.push(calculateTotalDays(staff.id))
    row.push(calculateTotalHours(staff.id))
    row.push(calculateTotalMoney(staff))
    tableData.push(row)
  })

  const ws = XLSX.utils.aoa_to_sheet(tableData)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "Summary_Report")
  XLSX.writeFile(wb, `รายงานสรุปเวร_${selectedDate.value}.xlsx`)
}

// Map thai month
const thaiMonth = computed(() => {
  const [year, month] = selectedDate.value.split('-')
  const date = new Date(year, parseInt(month) - 1, 1)
  return format(date, 'MMMM yyyy', { locale: th })
})
</script>

<template>
  <div class="h-full flex flex-col space-y-6 print:space-y-0">
    
    <!-- Controls (Hidden on Print) -->
    <div class="flex flex-wrap justify-between items-center bg-white p-4 rounded-xl shadow-sm border border-slate-200 print:hidden">
      <div>
        <h2 class="text-2xl font-bold text-navy-900">สรุปเวลาปฏิบัติงาน (Summary Report)</h2>
        <p class="text-slate-500 mt-1">รายงานสรุปการปฏิบัติงานรายเดือน สำหรับนำส่งและเบิกจ่าย</p>
      </div>
      
      <div class="flex items-center space-x-4 mt-4 sm:mt-0">
        <input 
          type="month" 
          v-model="selectedDate"
          class="border border-slate-300 rounded-lg px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
        />
        
        <button @click="exportExcel" class="flex items-center space-x-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium transition-colors shadow-sm">
          <Download class="w-4 h-4" />
          <span>Excel</span>
        </button>
        
        <button @click="printReport" class="flex items-center space-x-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-medium transition-colors shadow-sm">
          <Printer class="w-4 h-4" />
          <span>พิมพ์รายงาน</span>
        </button>
      </div>
    </div>

    <!-- Print View Container -->
    <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-6 print:border-none print:shadow-none print:p-0 flex-1 overflow-auto">
      
      <div v-if="loading" class="flex justify-center items-center h-48 print:hidden">
        <div class="animate-spin rounded-full h-10 w-10 border-b-2 border-teal-600"></div>
      </div>
      
      <div v-else class="w-full">
        <!-- Print Header -->
        <div class="text-center mb-6 text-navy-900">
          <h1 class="text-xl font-bold">สรุปเวลาปฏิบัติงานจริง ของกลุ่มงานเภสัชกรรม โรงพยาบาล</h1>
          <p class="text-lg font-medium mt-1">ประจำเดือน {{ thaiMonth }}</p>
        </div>

        <!-- Report Table -->
        <table class="w-full text-xs border-collapse border border-slate-800">
          <thead>
            <tr class="bg-slate-100 print:bg-transparent text-center font-bold">
              <th class="border border-slate-800 p-2 w-8">ลำดับ</th>
              <th class="border border-slate-800 p-2 text-left min-w-[120px]">ชื่อ-สกุล</th>
              <th class="border border-slate-800 p-2 text-left min-w-[100px]">ตำแหน่ง</th>
              <th 
                v-for="col in dateColumns" 
                :key="col.formattedDate"
                class="border border-slate-800 p-1 w-6"
              >
                {{ col.dayNumber }}
              </th>
              <th class="border border-slate-800 p-2 w-12">รวม<br>วัน</th>
              <th class="border border-slate-800 p-2 w-12">รวม<br>ชม.</th>
              <th class="border border-slate-800 p-2 w-16">ยอดเงิน<br>(บาท)</th>
            </tr>
          </thead>
          <tbody>
            <tr 
              v-for="(staff, index) in staffList" 
              :key="staff.id"
              class="text-center hover:bg-slate-50 print:hover:bg-transparent"
            >
              <td class="border border-slate-800 p-1">{{ index + 1 }}</td>
              <td class="border border-slate-800 p-1 text-left whitespace-nowrap">{{ staff.first_name }} {{ staff.last_name }}</td>
              <td class="border border-slate-800 p-1 text-left whitespace-nowrap text-[10px]">{{ staff.position_title || staff.role }}</td>
              
              <td 
                v-for="col in dateColumns" 
                :key="col.formattedDate"
                class="border border-slate-800 p-1 font-medium"
              >
                <span class="inline-block break-all max-w-[24px] text-[10px] leading-tight">{{ renderCell(staff.id, col.formattedDate) }}</span>
              </td>
              
              <td class="border border-slate-800 p-1 font-bold">{{ calculateTotalDays(staff.id) }}</td>
              <td class="border border-slate-800 p-1 font-bold">{{ calculateTotalHours(staff.id) }}</td>
              <td class="border border-slate-800 p-1 font-bold text-teal-700">{{ calculateTotalMoney(staff).toLocaleString() }}</td>
            </tr>
          </tbody>
        </table>

        <!-- Signatures (Print only) -->
        <div class="mt-16 flex justify-around text-sm font-medium print:flex text-center mb-8">
          <div>
            <p class="mb-12">(ลงชื่อ)....................................................................</p>
            <p>(....................................................................)</p>
            <p class="mt-2">ผู้จัดทำตารางเวร</p>
          </div>
          <div>
            <p class="mb-12">(ลงชื่อ)....................................................................</p>
            <p>(....................................................................)</p>
            <p class="mt-2">หัวหน้ากลุ่มงานเภสัชกรรม</p>
          </div>
        </div>
        
        <!-- Legend -->
        <div class="mt-8 text-xs text-slate-700 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
           <div v-for="st in shiftTypes" :key="st.id">
              <strong>{{ st.code }}</strong> = {{ st.name }} ({{ st.duration_hours }} ชม.)
           </div>
        </div>

      </div>
    </div>
  </div>
</template>

<style>
@media print {
  @page {
    size: A4 landscape;
    margin: 10mm;
  }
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
