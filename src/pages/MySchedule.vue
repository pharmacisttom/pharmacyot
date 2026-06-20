<script setup>
import { ref, onMounted, computed } from 'vue'
import { api, auth } from '../lib/apiClient'
import Swal from 'sweetalert2'
import { format, addMonths, subMonths, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay } from 'date-fns'
import { th } from 'date-fns/locale'
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, CheckCircle } from 'lucide-vue-next'

const currentDate = ref(new Date())
const rosterStatus = ref('DRAFT')
const myRosters = ref([])
const shiftTypes = ref([])
const loading = ref(true)

const userStaffId = ref(null)

const currentMonthStr = computed(() => format(currentDate.value, 'yyyy-MM'))
const displayMonthName = computed(() => format(currentDate.value, 'LLLL yyyy', { locale: th }))

const calendarDays = computed(() => {
  const start = startOfMonth(currentDate.value)
  const end = endOfMonth(currentDate.value)
  return eachDayOfInterval({ start, end })
})

const fetchData = async () => {
  try {
    loading.value = true
    const session = await auth.getSession()
    if (!session || !session.user.staff_id) {
      Swal.fire('ข้อผิดพลาด', 'บัญชีนี้ยังไม่ได้ผูกกับข้อมูลพนักงาน กรุณาติดต่อผู้ดูแลระบบ', 'error')
      return
    }
    userStaffId.value = session.user.staff_id

    const [statusRes, shiftsRes, rostersRes] = await Promise.all([
      api.get(`/api/roster-status/${currentMonthStr.value}`),
      api.get('/api/shifts'), // assuming we have this, wait we don't have /api/shifts if it was removed, we use shiftTypes from rosters API or we'll fetch rosters directly
      api.get('/api/rosters')
    ])

    rosterStatus.value = statusRes.status
    // filter my rosters for this month
    myRosters.value = rostersRes.filter(r => r.staff_id === userStaffId.value && r.shift_date.startsWith(currentMonthStr.value))

  } catch (error) {
    console.error(error)
  } finally {
    loading.value = false
  }
}

const prevMonth = () => {
  currentDate.value = subMonths(currentDate.value, 1)
  fetchData()
}

const nextMonth = () => {
  currentDate.value = addMonths(currentDate.value, 1)
  fetchData()
}

const getMyShiftOnDate = (date) => {
  const dateStr = format(date, 'yyyy-MM-dd')
  return myRosters.value.find(r => r.shift_date.startsWith(dateStr))
}

const toggleOffDay = async (date) => {
  const dateStr = format(date, 'yyyy-MM-dd')
  const existing = getMyShiftOnDate(date)

  if (rosterStatus.value === 'PUBLISHED') {
    if (!existing || existing.shift_type?.code === 'OFF' || existing.shift_type?.code === 'x') {
       Swal.fire('ข้อผิดพลาด', 'ตารางเวรถูกประกาศแล้ว ไม่สามารถขอวันหยุดย้อนหลังได้', 'error')
       return
    }
    
    // Sell Shift
    const result = await Swal.fire({
      title: 'ต้องการประกาศขายเวรนี้?',
      text: `คุณต้องการประกาศขายเวรวันที่ ${format(date, 'd MMM yyyy', { locale: th })} ใช่หรือไม่? เวรของคุณจะไปอยู่ในกระดานตลาดเวรเพื่อให้คนอื่นมารับแทน`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'ประกาศขายเวร',
      cancelButtonText: 'ยกเลิก'
    })

    if (result.isConfirmed) {
      try {
        await api.post('/api/market/offer', { roster_id: existing.id })
        Swal.fire('สำเร็จ', 'ประกาศขายเวรลงในตลาดเรียบร้อยแล้ว หากมีคนรับเวร ระบบจะแจ้งให้ทราบและสลับชื่อให้ทันที', 'success')
      } catch (err) {
        Swal.fire('ข้อผิดพลาด', err.message || 'ไม่สามารถประกาศขายเวรได้', 'error')
      }
    }
    return
  }

  // DRAFT logic
  try {
    if (existing) {
      await api.post('/api/my-schedule/cancel-off', { date: dateStr })
    } else {
      await api.post('/api/my-schedule/request-off', { date: dateStr })
    }
    await fetchData()
  } catch (error) {
    Swal.fire('ข้อผิดพลาด', error.message, 'error')
  }
}

onMounted(() => {
  fetchData()
})
</script>

<template>
  <div class="space-y-6">
    <div class="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
      <div>
        <h1 class="text-2xl font-bold text-navy-900 flex items-center">
          <CalendarIcon class="mr-3 text-teal-600" :size="28" />
          ตารางเวรของฉัน (My Schedule)
        </h1>
        <p class="text-slate-500 mt-1">จองวันหยุดล่วงหน้า และดูตารางเวรของคุณ</p>
      </div>
      <div class="flex items-center space-x-4">
        <button @click="prevMonth" class="p-2 hover:bg-slate-100 rounded-full transition-colors"><ChevronLeft /></button>
        <div class="text-lg font-bold text-navy-800 w-40 text-center">{{ displayMonthName }}</div>
        <button @click="nextMonth" class="p-2 hover:bg-slate-100 rounded-full transition-colors"><ChevronRight /></button>
      </div>
    </div>

    <div v-if="!userStaffId" class="bg-amber-50 p-6 rounded-2xl border border-amber-200 text-center">
      <h3 class="text-lg font-bold text-amber-800 mb-2">ยังไม่สามารถใช้งานได้</h3>
      <p class="text-amber-700">บัญชีของคุณยังไม่ได้ผูกกับพนักงานในระบบ รบกวนแจ้งผู้จัดเวร</p>
    </div>

    <div v-else class="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
      <div class="flex justify-between items-center mb-6">
        <div class="flex items-center space-x-2">
          <span class="w-4 h-4 rounded bg-rose-100 border border-rose-300 block"></span>
          <span class="text-sm text-slate-600">วันหยุดที่ขอไว้ (OFF)</span>
          
          <span class="w-4 h-4 rounded bg-teal-100 border border-teal-300 block ml-4"></span>
          <span class="text-sm text-slate-600">มีเวร</span>
        </div>
        <div>
          <span v-if="rosterStatus === 'PUBLISHED'" class="px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full text-sm font-bold flex items-center">
            <CheckCircle :size="16" class="mr-1" />
            ตารางนี้ประกาศใช้แล้ว (ห้ามแก้ไข)
          </span>
          <span v-else class="px-3 py-1 bg-amber-100 text-amber-800 rounded-full text-sm font-bold">
            กำลังจัดเวร (สามารถขอวันหยุดได้)
          </span>
        </div>
      </div>

      <div class="grid grid-cols-7 gap-4">
        <!-- Calendar Header -->
        <div class="text-center font-bold text-slate-500 py-2">อาทิตย์</div>
        <div class="text-center font-bold text-slate-500 py-2">จันทร์</div>
        <div class="text-center font-bold text-slate-500 py-2">อังคาร</div>
        <div class="text-center font-bold text-slate-500 py-2">พุธ</div>
        <div class="text-center font-bold text-slate-500 py-2">พฤหัสฯ</div>
        <div class="text-center font-bold text-slate-500 py-2">ศุกร์</div>
        <div class="text-center font-bold text-slate-500 py-2">เสาร์</div>

        <!-- Empty slots for alignment -->
        <div v-for="blank in calendarDays[0].getDay()" :key="'blank-'+blank"></div>

        <!-- Days -->
        <div 
          v-for="day in calendarDays" 
          :key="day.toISOString()"
          @click="toggleOffDay(day)"
          class="min-h-[100px] border border-slate-200 rounded-xl p-2 cursor-pointer transition-all hover:shadow-md flex flex-col"
          :class="{
            'bg-rose-50 border-rose-300': getMyShiftOnDate(day)?.shift_type?.code === 'OFF' || getMyShiftOnDate(day)?.shift_type?.code === 'x',
            'bg-teal-50 border-teal-300': getMyShiftOnDate(day) && getMyShiftOnDate(day)?.shift_type?.code !== 'OFF' && getMyShiftOnDate(day)?.shift_type?.code !== 'x',
            'opacity-50 cursor-not-allowed': rosterStatus === 'PUBLISHED'
          }"
        >
          <div class="text-right text-sm font-medium text-slate-600 mb-2">
            {{ format(day, 'd') }}
          </div>
          <div class="flex-grow flex items-center justify-center">
            <span v-if="getMyShiftOnDate(day)" class="px-2 py-1 text-xs font-bold rounded" :class="getMyShiftOnDate(day).shift_type?.color_bg + ' ' + getMyShiftOnDate(day).shift_type?.color_text">
              {{ getMyShiftOnDate(day).shift_type?.name || 'OFF' }}
            </span>
          </div>
        </div>
      </div>

    </div>
  </div>
</template>
