<script setup>
import { ref, onMounted, computed } from 'vue'
import { api } from '../lib/apiClient'
import Swal from 'sweetalert2'
import { Plus, Trash2, Calendar } from 'lucide-vue-next'

const holidays = ref([])
const loading = ref(true)

const newDate = ref('')
const newName = ref('')

const fetchHolidays = async () => {
  try {
    loading.value = true
    holidays.value = await api.get('/api/holidays')
  } catch (error) {
    console.error(error)
    Swal.fire('ข้อผิดพลาด', 'ไม่สามารถดึงข้อมูลวันหยุดได้', 'error')
  } finally {
    loading.value = false
  }
}

const isPastDate = (dateString) => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const d = new Date(dateString)
  return d < today
}

const addHoliday = async () => {
  if (!newDate.value || !newName.value) {
    Swal.fire('กรุณากรอกข้อมูล', 'กรุณาระบุวันที่และชื่อวันหยุด', 'warning')
    return
  }

  if (isPastDate(newDate.value)) {
    Swal.fire('ข้อผิดพลาด', 'ไม่สามารถเพิ่มวันหยุดย้อนหลังได้', 'error')
    return
  }

  try {
    const res = await api.post('/api/holidays', {
      holiday_date: newDate.value,
      name: newName.value
    })
    holidays.value.push(res)
    holidays.value.sort((a, b) => new Date(a.holiday_date) - new Date(b.holiday_date))
    newDate.value = ''
    newName.value = ''
    Swal.fire({
      icon: 'success',
      title: 'เพิ่มวันหยุดสำเร็จ',
      toast: true,
      position: 'top-end',
      showConfirmButton: false,
      timer: 3000
    })
  } catch (error) {
    console.error(error)
    Swal.fire('ข้อผิดพลาด', error.message || 'ไม่สามารถเพิ่มวันหยุดได้', 'error')
  }
}

const deleteHoliday = async (id, dateString) => {
  if (isPastDate(dateString)) {
    Swal.fire('ข้อผิดพลาด', 'ไม่สามารถลบวันหยุดที่ผ่านมาแล้วได้', 'error')
    return
  }

  const result = await Swal.fire({
    title: 'ยืนยันการลบ',
    text: "คุณต้องการลบวันหยุดนี้ใช่หรือไม่?",
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#ef4444',
    cancelButtonColor: '#94a3b8',
    confirmButtonText: 'ลบ',
    cancelButtonText: 'ยกเลิก'
  })

  if (result.isConfirmed) {
    try {
      await api.delete(`/api/holidays/${id}`)
      holidays.value = holidays.value.filter(h => h.id !== id)
      Swal.fire({
        icon: 'success',
        title: 'ลบข้อมูลสำเร็จ',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000
      })
    } catch (error) {
      console.error(error)
      Swal.fire('ข้อผิดพลาด', 'ไม่สามารถลบข้อมูลได้', 'error')
    }
  }
}

const formatDate = (dateStr) => {
  const d = new Date(dateStr)
  return d.toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric' })
}

onMounted(() => {
  fetchHolidays()
})
</script>

<template>
  <div class="space-y-6">
    <div class="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
      <div>
        <h1 class="text-2xl font-bold text-navy-900 flex items-center">
          <Calendar class="mr-3 text-teal-600" :size="28" />
          จัดการวันหยุดนักขัตฤกษ์
        </h1>
        <p class="text-slate-500 mt-1">กำหนดวันหยุดเพิ่มเติมเพื่อให้แสดงในตารางจัดเวร</p>
      </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div class="md:col-span-1">
        <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <h2 class="text-lg font-bold text-navy-800 mb-4 border-b pb-2">เพิ่มวันหยุดใหม่</h2>
          <form @submit.prevent="addHoliday" class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-slate-700 mb-1">วันที่</label>
              <input v-model="newDate" type="date" required class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500">
            </div>
            <div>
              <label class="block text-sm font-medium text-slate-700 mb-1">ชื่อวันหยุด</label>
              <input v-model="newName" type="text" required placeholder="เช่น วันสงกรานต์" class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500">
            </div>
            <button type="submit" class="w-full flex items-center justify-center py-2 px-4 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-medium transition-colors">
              <Plus :size="18" class="mr-2" />
              เพิ่มวันหยุด
            </button>
          </form>
          <div class="mt-4 p-4 bg-amber-50 rounded-lg border border-amber-200">
            <p class="text-sm text-amber-800 flex items-start">
              <span class="mr-2">⚠️</span>
              วันหยุดที่ผ่านมาแล้วจะไม่สามารถแก้ไขหรือลบได้
            </p>
          </div>
        </div>
      </div>

      <div class="md:col-span-2">
        <div class="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div v-if="loading" class="p-8 text-center text-slate-500">
            <div class="w-8 h-8 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            กำลังโหลดข้อมูล...
          </div>
          
          <table v-else class="min-w-full divide-y divide-slate-200">
            <thead class="bg-slate-50">
              <tr>
                <th scope="col" class="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">วันที่</th>
                <th scope="col" class="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">ชื่อวันหยุด</th>
                <th scope="col" class="px-6 py-4 text-center text-xs font-semibold text-slate-500 uppercase tracking-wider">จัดการ</th>
              </tr>
            </thead>
            <tbody class="bg-white divide-y divide-slate-200">
              <tr v-for="h in holidays" :key="h.id" class="hover:bg-slate-50 transition-colors" :class="{'opacity-60': isPastDate(h.holiday_date)}">
                <td class="px-6 py-4 whitespace-nowrap text-slate-800 font-medium">
                  {{ formatDate(h.holiday_date) }}
                  <span v-if="isPastDate(h.holiday_date)" class="ml-2 text-xs bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full">ผ่านมาแล้ว</span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-slate-600">
                  {{ h.name }}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-center">
                  <button 
                    @click="deleteHoliday(h.id, h.holiday_date)" 
                    class="text-rose-500 hover:text-rose-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    title="ลบ"
                    :disabled="isPastDate(h.holiday_date)"
                  >
                    <Trash2 :size="18" />
                  </button>
                </td>
              </tr>
              <tr v-if="holidays.length === 0">
                <td colspan="3" class="px-6 py-8 text-center text-slate-500">
                  ไม่มีข้อมูลวันหยุด
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>
