<script setup>
import { defineProps, defineEmits, computed } from 'vue'
import { format, addDays } from 'date-fns'
import { th } from 'date-fns/locale'

const props = defineProps({
  startDate: {
    type: Date,
    required: true
  },
  days: {
    type: Number,
    default: 14
  },
  staffList: {
    type: Array,
    required: true
  },
  rosters: {
    type: Array,
    required: true
  },
  shiftTypes: {
    type: Array,
    required: true
  },
  holidays: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['cell-click'])

const dateColumns = computed(() => {
  const cols = []
  for (let i = 0; i < props.days; i++) {
    const d = addDays(props.startDate, i)
    const dateStr = format(d, 'yyyy-MM-dd')
    const isHoliday = props.holidays.some(h => h.holiday_date.startsWith(dateStr))
    cols.push({
      date: d,
      formattedDate: dateStr,
      dayName: format(d, 'EE', { locale: th }),
      dayNumber: format(d, 'd'),
      isHoliday
    })
  }
  return cols
})

const getRostersForCell = (staffId, dateStr) => {
  return props.rosters.filter(r => r.staff_id === staffId && r.shift_date.startsWith(dateStr))
}

const getShiftType = (shiftId) => {
  return props.shiftTypes.find(s => s.id === shiftId)
}

const calculateTotalHours = (staffId) => {
  let total = 0
  dateColumns.value.forEach(col => {
    const dailyRosters = getRostersForCell(staffId, col.formattedDate)
    dailyRosters.forEach(r => {
      const st = getShiftType(r.shift_id)
      if (st && st.duration_hours) {
        total += parseFloat(st.duration_hours)
      }
    })
  })
  return total
}

const calculateShiftCount = (dateStr, shiftCode) => {
  let count = 0
  props.rosters.forEach(r => {
    if (r.shift_date.startsWith(dateStr)) {
      const st = getShiftType(r.shift_id)
      if (st && st.code === shiftCode) count++
    }
  })
  return count
}

const getDailyTotalShifts = (dateStr) => {
  return props.rosters.filter(r => r.shift_date.startsWith(dateStr)).length
}
</script>

<template>
  <div class="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-full">
    <div class="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
      <div class="flex items-center space-x-2 text-navy-800 font-bold">
        <span class="text-xl">📅</span>
        <h3>ตารางวางปฏิทินปฏิบัติงานกลุ่มงานเภสัชกรรม ({{ days }} วัน)</h3>
      </div>
    </div>
    
    <div class="overflow-x-auto flex-1 p-2">
      <table class="w-full text-xs text-left border-collapse min-w-[1200px]">
        <thead>
          <tr class="text-slate-600 border-b-2 border-slate-300">
            <th class="py-2 px-2 font-medium w-48 min-w-[200px] sticky left-0 bg-white shadow-[1px_0_0_0_#e2e8f0] z-10">รายชื่อพนักงาน</th>
            <th 
              v-for="col in dateColumns" 
              :key="col.formattedDate"
              class="py-2 px-1 font-bold text-center border-l border-slate-200 min-w-[35px] relative"
              :class="{
                'bg-red-50 border-b-red-200': col.dayName === 'อา.' || col.isHoliday,
                'bg-blue-50 border-b-blue-200': col.dayName === 'ส.' && !col.isHoliday
              }"
            >
              <div v-if="col.isHoliday" class="absolute -top-1 right-0 text-[8px] text-red-500">⭐</div>
              <div class="text-[10px]" :class="(col.dayName === 'อา.' || col.isHoliday) ? 'text-red-400' : (col.dayName === 'ส.' ? 'text-blue-400' : 'text-slate-400')">{{ col.dayName }}</div>
              <div :class="(col.dayName === 'อา.' || col.isHoliday) ? 'text-red-600' : (col.dayName === 'ส.' ? 'text-blue-600' : 'text-slate-700')">{{ col.dayNumber }}</div>
            </th>
            <th class="py-2 px-2 font-bold text-center border-l border-slate-200 w-16 sticky right-0 bg-white shadow-[-1px_0_0_0_#e2e8f0] z-10">ชม. รวม</th>
          </tr>
        </thead>
        <tbody>
          <tr 
            v-for="staff in staffList" 
            :key="staff.id"
            class="border-b border-slate-100 hover:bg-teal-50 transition-colors"
          >
            <td class="py-2 px-2 sticky left-0 bg-white group-hover:bg-teal-50 shadow-[1px_0_0_0_#e2e8f0] z-10">
              <div class="font-bold text-navy-800 truncate" :title="`${staff.first_name} ${staff.last_name}`">
                {{ staff.first_name }} {{ staff.last_name }}
              </div>
              <div class="text-[10px] text-slate-500 truncate">{{ staff.position_title || staff.role }}</div>
            </td>
            
            <td 
              v-for="col in dateColumns" 
              :key="col.formattedDate"
              class="p-0 border-l border-slate-200 text-center relative align-top cursor-pointer hover:bg-slate-100"
              @click="emit('cell-click', { staff, date: col.formattedDate, currentRosters: getRostersForCell(staff.id, col.formattedDate) })"
            >
              <div class="min-h-[40px] w-full p-0.5 flex flex-col gap-0.5">
                <div 
                  v-for="roster in getRostersForCell(staff.id, col.formattedDate)" 
                  :key="roster.id"
                  class="w-full text-[10px] py-0.5 leading-tight flex items-center justify-center rounded border font-bold"
                  :class="[
                    getShiftType(roster.shift_id)?.color_bg || 'bg-slate-100', 
                    getShiftType(roster.shift_id)?.color_text || 'text-slate-800',
                    'border-' + (getShiftType(roster.shift_id)?.color_text?.split('-')[1] || 'slate') + '-200'
                  ]"
                >
                  {{ getShiftType(roster.shift_id)?.code || '?' }}
                </div>
              </div>
            </td>
            
            <td class="py-2 px-2 text-center border-l border-slate-200 font-bold text-orange-600 sticky right-0 bg-white shadow-[-1px_0_0_0_#e2e8f0] z-10">
              {{ calculateTotalHours(staff.id) }}
            </td>
          </tr>
        </tbody>
        
        <!-- Summary Rows -->
        <tfoot>
          <tr class="bg-slate-50 border-t-2 border-slate-300 text-slate-600 font-medium">
            <td class="py-2 px-2 sticky left-0 bg-slate-50 shadow-[1px_0_0_0_#e2e8f0] z-10">จำนวนเวรทั้งหมดในแต่ละวัน</td>
            <td 
              v-for="col in dateColumns" 
              :key="col.formattedDate"
              class="py-2 px-1 border-l border-slate-200 text-center font-bold text-teal-700"
            >
              {{ getDailyTotalShifts(col.formattedDate) }}
            </td>
            <td class="border-l border-slate-200 sticky right-0 bg-slate-50 shadow-[-1px_0_0_0_#e2e8f0] z-10"></td>
          </tr>
        </tfoot>
      </table>
    </div>
  </div>
</template>
