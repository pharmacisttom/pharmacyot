<script setup>
import { ref, onMounted } from 'vue'
import { api } from '../lib/apiClient'
import Swal from 'sweetalert2'
import { Plus, Edit, Trash2, X, Briefcase } from 'lucide-vue-next'

const positionList = ref([])
const loading = ref(true)

const isModalOpen = ref(false)
const modalMode = ref('add') // 'add' or 'edit'

const formData = ref({
  id: '',
  title: '',
  rate_8hr: 0,
  rate_4hr: 0
})

const fetchPositions = async () => {
  try {
    loading.value = true
    positionList.value = await api.get('/api/positions')
  } catch (error) {
    console.error(error)
    Swal.fire('ข้อผิดพลาด', 'ไม่สามารถดึงข้อมูลตำแหน่งได้', 'error')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchPositions()
})

const openAddModal = () => {
  modalMode.value = 'add'
  formData.value = {
    id: '',
    title: '',
    rate_8hr: 0,
    rate_4hr: 0
  }
  isModalOpen.value = true
}

const openEditModal = (pos) => {
  modalMode.value = 'edit'
  formData.value = { ...pos }
  isModalOpen.value = true
}

const closeModal = () => {
  isModalOpen.value = false
}

const handleSubmit = async () => {
  try {
    if (modalMode.value === 'add') {
      await api.post('/api/positions', formData.value)
      Swal.fire('สำเร็จ', 'เพิ่มตำแหน่งเรียบร้อย', 'success')
    } else {
      await api.put(`/api/positions/${formData.value.id}`, formData.value)
      Swal.fire('สำเร็จ', 'แก้ไขตำแหน่งเรียบร้อย', 'success')
    }
    closeModal()
    fetchPositions()
  } catch (error) {
    console.error(error)
    Swal.fire('ข้อผิดพลาด', error.message || 'ไม่สามารถบันทึกข้อมูลได้', 'error')
  }
}

const confirmDelete = async (id) => {
  const result = await Swal.fire({
    title: 'ยืนยันการลบ?',
    text: "คุณต้องการลบตำแหน่งนี้ใช่หรือไม่? การลบตำแหน่งอาจมีผลกับพนักงานที่ผูกกับตำแหน่งนี้",
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#ef4444',
    cancelButtonColor: '#94a3b8',
    confirmButtonText: 'ลบข้อมูล',
    cancelButtonText: 'ยกเลิก'
  })

  if (result.isConfirmed) {
    try {
      await api.delete(`/api/positions/${id}`)
      Swal.fire('ลบสำเร็จ!', 'ลบตำแหน่งแล้ว', 'success')
      fetchPositions()
    } catch (error) {
      console.error(error)
      Swal.fire('ข้อผิดพลาด', 'ไม่สามารถลบข้อมูลได้', 'error')
    }
  }
}
</script>

<template>
  <div class="h-full flex flex-col space-y-6">
    <!-- Header -->
    <div class="flex justify-between items-center">
      <div>
        <h2 class="text-2xl font-bold text-navy-900">จัดการตำแหน่งและค่าตอบแทน</h2>
        <p class="text-slate-500 mt-1">ตั้งค่าชื่อตำแหน่งและอัตราค่าเวรรายชั่วโมง (Hourly Rate)</p>
      </div>
      <button @click="openAddModal" class="flex items-center space-x-2 bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-lg font-medium transition-colors shadow-sm">
        <Plus class="w-5 h-5" />
        <span>เพิ่มตำแหน่ง</span>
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
              <th scope="col" class="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">ชื่อตำแหน่ง</th>
              <th scope="col" class="px-6 py-4 text-center text-xs font-semibold text-slate-500 uppercase tracking-wider">เรทเวรปกติ (8 ชม.)</th>
              <th scope="col" class="px-6 py-4 text-center text-xs font-semibold text-slate-500 uppercase tracking-wider">เรทเวรเสริม (4 ชม.)</th>
              <th scope="col" class="px-6 py-4 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">จัดการ</th>
            </tr>
          </thead>
          <tbody class="bg-white divide-y divide-slate-200">
            <tr v-for="pos in positionList" :key="pos.id" class="hover:bg-slate-50 transition-colors">
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="flex items-center">
                  <div class="flex-shrink-0 h-10 w-10 bg-indigo-50 rounded-lg flex items-center justify-center text-indigo-600">
                    <Briefcase class="h-5 w-5" />
                  </div>
                  <div class="ml-4">
                    <div class="text-sm font-bold text-navy-900">{{ pos.title }}</div>
                  </div>
                </div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-center">
                <span class="px-3 py-1 inline-flex text-sm leading-5 font-bold rounded-full bg-emerald-100 text-emerald-800">
                  {{ pos.rate_8hr }} บาท
                </span>
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-center">
                <span class="px-3 py-1 inline-flex text-sm leading-5 font-bold rounded-full bg-amber-100 text-amber-800">
                  {{ pos.rate_4hr }} บาท
                </span>
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                <button @click="openEditModal(pos)" class="text-indigo-600 hover:text-indigo-900 mx-2" title="แก้ไข">
                  <Edit class="w-4 h-4 inline" />
                </button>
                <button @click="confirmDelete(pos.id)" class="text-rose-600 hover:text-rose-900 mx-2" title="ลบ">
                  <Trash2 class="w-4 h-4 inline" />
                </button>
              </td>
            </tr>
            <tr v-if="positionList.length === 0">
              <td colspan="3" class="px-6 py-8 text-center text-slate-500">
                ยังไม่มีข้อมูลตำแหน่ง กรุณาคลิก "เพิ่มตำแหน่ง"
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
        <div class="inline-block align-bottom bg-white rounded-xl text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-md sm:w-full">
          <div class="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
            <div class="flex justify-between items-center mb-5">
              <h3 class="text-lg leading-6 font-bold text-navy-900" id="modal-title">
                {{ modalMode === 'add' ? 'เพิ่มตำแหน่งใหม่' : 'แก้ไขตำแหน่ง' }}
              </h3>
              <button @click="closeModal" class="text-slate-400 hover:text-slate-500">
                <X class="w-5 h-5" />
              </button>
            </div>
            
            <form @submit.prevent="handleSubmit" class="space-y-4">
              <div>
                <label class="block text-sm font-medium text-slate-700 mb-1">ชื่อตำแหน่ง <span class="text-rose-500">*</span></label>
                <input v-model="formData.title" type="text" required class="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500" placeholder="เช่น เภสัชกร, จพง.">
              </div>

              <div>
                <label class="block text-sm font-medium text-slate-700 mb-1">เรทค่าเวรปกติ 8 ชั่วโมง (บาท/ผลัด) <span class="text-rose-500">*</span></label>
                <input v-model="formData.rate_8hr" type="number" step="1" required class="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500" placeholder="เช่น 720">
              </div>

              <div>
                <label class="block text-sm font-medium text-slate-700 mb-1">เรทค่าเวรเสริม 4 ชั่วโมง (บาท/ผลัด) <span class="text-rose-500">*</span></label>
                <input v-model="formData.rate_4hr" type="number" step="1" required class="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500" placeholder="เช่น 360">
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
