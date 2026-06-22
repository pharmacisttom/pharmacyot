<script setup>
import { ref, onMounted } from 'vue'
import { api } from '../lib/apiClient'
import Swal from 'sweetalert2'
import { Plus, Edit, Trash2, Clock, X } from 'lucide-vue-next'

const shiftList = ref([])
const loading = ref(true)

const isModalOpen = ref(false)
const modalMode = ref('add') // 'add' or 'edit'

const formData = ref({
  id: '',
  code: '',
  name: '',
  start_time: '',
  end_time: '',
  duration_hours: 0,
  color_bg: 'bg-gray-100',
  color_text: 'text-gray-800'
})

// Tailwind color palettes for selection
const colorOptions = [
  { bg: 'bg-teal-100', text: 'text-teal-800', name: 'Teal' },
  { bg: 'bg-blue-100', text: 'text-blue-800', name: 'Blue' },
  { bg: 'bg-indigo-100', text: 'text-indigo-800', name: 'Indigo' },
  { bg: 'bg-rose-100', text: 'text-rose-800', name: 'Rose' },
  { bg: 'bg-orange-100', text: 'text-orange-800', name: 'Orange' },
  { bg: 'bg-amber-100', text: 'text-amber-800', name: 'Amber' },
  { bg: 'bg-emerald-100', text: 'text-emerald-800', name: 'Emerald' },
  { bg: 'bg-purple-100', text: 'text-purple-800', name: 'Purple' },
  { bg: 'bg-pink-100', text: 'text-pink-800', name: 'Pink' },
  { bg: 'bg-gray-100', text: 'text-gray-800', name: 'Gray' }
]

const fetchShifts = async () => {
  try {
    loading.value = true
    shiftList.value = await api.get('/api/shifts')
  } catch (error) {
    console.error(error)
    Swal.fire('ข้อผิดพลาด', 'ไม่สามารถดึงข้อมูลประเภทเวรได้', 'error')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchShifts()
})

const openAddModal = () => {
  modalMode.value = 'add'
  formData.value = {
    id: '',
    code: '',
    name: '',
    start_time: '',
    end_time: '',
    duration_hours: 8,
    color_bg: 'bg-teal-100',
    color_text: 'text-teal-800',
    is_active: true
  }
  isModalOpen.value = true
}

const openEditModal = (shift) => {
  modalMode.value = 'edit'
  formData.value = { ...shift }
  isModalOpen.value = true
}

const closeModal = () => {
  isModalOpen.value = false
}

const selectColor = (color) => {
  formData.value.color_bg = color.bg
  formData.value.color_text = color.text
}

const handleSubmit = async () => {
  try {
    if (modalMode.value === 'add') {
      await api.post('/api/shifts', formData.value)
      Swal.fire('สำเร็จ', 'เพิ่มประเภทเวรเรียบร้อย', 'success')
    } else {
      await api.put(`/api/shifts/${formData.value.id}`, formData.value)
      Swal.fire('สำเร็จ', 'แก้ไขประเภทเวรเรียบร้อย', 'success')
    }
    closeModal()
    fetchShifts()
  } catch (error) {
    console.error(error)
    Swal.fire('ข้อผิดพลาด', 'ไม่สามารถบันทึกข้อมูลได้', 'error')
  }
}

const confirmDelete = async (id) => {
  const result = await Swal.fire({
    title: 'ยืนยันการลบ?',
    text: "คุณต้องการลบประเภทเวรนี้ใช่หรือไม่?",
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#ef4444',
    cancelButtonColor: '#94a3b8',
    confirmButtonText: 'ลบข้อมูล',
    cancelButtonText: 'ยกเลิก'
  })

  if (result.isConfirmed) {
    try {
      await api.delete(`/api/shifts/${id}`)
      Swal.fire('ลบสำเร็จ!', 'ประเภทเวรถูกลบแล้ว', 'success')
      fetchShifts()
    } catch (error) {
      console.error(error)
      Swal.fire('ข้อผิดพลาด', 'ไม่สามารถลบข้อมูลได้ อาจมีการใช้งานเวรนี้ในตารางอยู่', 'error')
    }
  }
}
</script>

<template>
  <div class="h-full flex flex-col space-y-6">
    <!-- Header -->
    <div class="flex justify-between items-center">
      <div>
        <h2 class="text-2xl font-bold text-navy-900">จัดการประเภทเวร (Shift Management)</h2>
        <p class="text-slate-500 mt-1">เพิ่ม ลบ แก้ไข ประเภทเวร สีสัญลักษณ์ และเวลาปฏิบัติงาน</p>
      </div>
      <button @click="openAddModal" class="flex items-center space-x-2 bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-lg font-medium transition-colors shadow-sm">
        <Clock class="w-5 h-5" />
        <span>เพิ่มประเภทเวร</span>
      </button>
    </div>

    <!-- Data Table -->
    <div class="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex-1">
      <div v-if="loading" class="p-8 flex justify-center">
        <div class="animate-spin rounded-full h-10 w-10 border-b-2 border-teal-600"></div>
      </div>
      <div v-else class="overflow-x-auto">
        <table class="min-w-full divide-y divide-slate-200">
          <thead class="bg-slate-50">
            <tr>
              <th scope="col" class="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">ตัวย่อ (Code)</th>
              <th scope="col" class="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">ชื่อเต็ม</th>
              <th scope="col" class="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">เวลาเข้า-ออก</th>
              <th scope="col" class="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">ชั่วโมง</th>
              <th scope="col" class="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">สีสัญลักษณ์</th>
              <th scope="col" class="px-6 py-4 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">จัดการ</th>
            </tr>
          </thead>
          <tbody class="bg-white divide-y divide-slate-200">
            <tr v-for="shift in shiftList" :key="shift.id" class="hover:bg-slate-50 transition-colors">
              <td class="px-6 py-4 whitespace-nowrap text-sm font-bold text-navy-900">{{ shift.code }}</td>
              <td class="px-6 py-4 whitespace-nowrap text-sm text-slate-700">{{ shift.name }}</td>
              <td class="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                <span v-if="shift.start_time">{{ shift.start_time.substring(0,5) }} - {{ shift.end_time.substring(0,5) }}</span>
                <span v-else class="text-slate-400">N/A</span>
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm text-slate-600">{{ shift.duration_hours }} ชม.</td>
              <td class="px-6 py-4 whitespace-nowrap">
                <div :class="`w-8 h-8 rounded-md flex items-center justify-center font-bold text-xs ${shift.color_bg} ${shift.color_text}`">
                  {{ shift.code }}
                </div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                <button @click="openEditModal(shift)" class="text-indigo-600 hover:text-indigo-900 mx-2" title="แก้ไข">
                  <Edit class="w-4 h-4 inline" />
                </button>
                <button @click="confirmDelete(shift.id)" class="text-rose-600 hover:text-rose-900 mx-2" title="ลบ">
                  <Trash2 class="w-4 h-4 inline" />
                </button>
              </td>
            </tr>
            <tr v-if="shiftList.length === 0">
              <td colspan="6" class="px-6 py-8 text-center text-slate-500">
                ยังไม่มีข้อมูลเวร กรุณาคลิก "เพิ่มประเภทเวร"
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Modal -->
    <div v-if="isModalOpen" class="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
      <div class="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        <!-- Background overlay -->
        <div class="fixed inset-0 bg-slate-900 bg-opacity-50 transition-opacity" @click="closeModal" aria-hidden="true"></div>

        <span class="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>

        <!-- Modal panel -->
        <div class="inline-block align-bottom bg-white rounded-xl text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-2xl sm:w-full">
          <div class="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
            <div class="flex justify-between items-center mb-5">
              <h3 class="text-lg leading-6 font-bold text-navy-900" id="modal-title">
                {{ modalMode === 'add' ? 'เพิ่มประเภทเวรใหม่' : 'แก้ไขประเภทเวร' }}
              </h3>
              <button @click="closeModal" class="text-slate-400 hover:text-slate-500">
                <X class="w-5 h-5" />
              </button>
            </div>
            
            <form @submit.prevent="handleSubmit" class="space-y-4">
              <div class="grid grid-cols-1 gap-y-4 gap-x-4 sm:grid-cols-2">
                
                <div>
                  <label class="block text-sm font-medium text-slate-700 mb-1">ตัวย่อ (Code) <span class="text-rose-500">*</span></label>
                  <input v-model="formData.code" type="text" required placeholder="เช่น M, E, N" class="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500">
                </div>
                
                <div>
                  <label class="block text-sm font-medium text-slate-700 mb-1">ชื่อเต็ม (Name) <span class="text-rose-500">*</span></label>
                  <input v-model="formData.name" type="text" required placeholder="เช่น เวรเช้า" class="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500">
                </div>

                <div>
                  <label class="block text-sm font-medium text-slate-700 mb-1">เวลาเริ่ม (Start Time)</label>
                  <input v-model="formData.start_time" type="time" step="1" class="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500">
                </div>

                <div>
                  <label class="block text-sm font-medium text-slate-700 mb-1">เวลาสิ้นสุด (End Time)</label>
                  <input v-model="formData.end_time" type="time" step="1" class="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500">
                </div>

                <div>
                  <label class="block text-sm font-medium text-slate-700 mb-1">จำนวนชั่วโมง (Duration)</label>
                  <input v-model="formData.duration_hours" type="number" step="0.5" required class="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500">
                </div>

                <div class="sm:col-span-2">
                  <label class="block text-sm font-medium text-slate-700 mb-2">เลือกสีสัญลักษณ์</label>
                  <div class="flex flex-wrap gap-2">
                    <button 
                      v-for="color in colorOptions" 
                      :key="color.name"
                      type="button"
                      @click="selectColor(color)"
                      :class="[
                        'w-8 h-8 rounded-full border-2 transition-transform hover:scale-110', 
                        color.bg,
                        formData.color_bg === color.bg ? 'border-slate-800 ring-2 ring-offset-1 ring-slate-400' : 'border-transparent'
                      ]"
                      :title="color.name"
                    ></button>
                  </div>
                  <!-- Preview -->
                  <div class="mt-4 flex items-center space-x-3 p-3 border border-slate-200 rounded-lg bg-slate-50 w-max">
                    <span class="text-sm text-slate-500">ตัวอย่างในตาราง:</span>
                    <div :class="`w-10 h-10 rounded-md flex items-center justify-center font-bold shadow-sm ${formData.color_bg} ${formData.color_text}`">
                      {{ formData.code || '?' }}
                    </div>
                  </div>
                </div>

              </div>

              <div class="mt-6 sm:flex sm:flex-row-reverse border-t border-slate-200 pt-4">
                <button type="submit" class="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-teal-600 text-base font-medium text-white hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 sm:ml-3 sm:w-auto sm:text-sm">
                  บันทึกข้อมูล
                </button>
                <button type="button" @click="closeModal" class="mt-3 w-full inline-flex justify-center rounded-md border border-slate-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm">
                  ยกเลิก
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>

  </div>
</template>
