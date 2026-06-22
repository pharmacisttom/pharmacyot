<script setup>
import { ref, onMounted } from 'vue'
import { api } from '../lib/apiClient'
import Swal from 'sweetalert2'
import { Plus, Edit, Trash2, UserPlus, X } from 'lucide-vue-next'

const staffList = ref([])
const shiftTypes = ref([])
const loading = ref(true)

const isModalOpen = ref(false)
const modalMode = ref('add') // 'add' or 'edit'

const formData = ref({
  id: '',
  employee_code: '',
  first_name: '',
  last_name: '',
  nickname: '',
  role: 'Pharmacist',
  position_title: '',
  rate_8hr: 0,
  rate_4hr: 0,
  is_active: true,
  seniority_order: 999,
  is_roster_planner: false,
  allowed_shifts: [],
  do_not_schedule_months: [],
  weekend_only: false,
  skip_auto_roster: false
})

const newDnsMonth = ref('')

const addDnsMonth = () => {
  if (newDnsMonth.value && !formData.value.do_not_schedule_months.includes(newDnsMonth.value)) {
    formData.value.do_not_schedule_months.push(newDnsMonth.value)
    // sort chronological
    formData.value.do_not_schedule_months.sort()
    newDnsMonth.value = ''
  }
}

const removeDnsMonth = (m) => {
  formData.value.do_not_schedule_months = formData.value.do_not_schedule_months.filter(mth => mth !== m)
}

const positionsList = ref([])

const fetchPositions = async () => {
  try {
    positionsList.value = await api.get('/api/positions')
  } catch (error) {
    console.error('Failed to fetch positions:', error)
  }
}

const fetchShiftTypes = async () => {
  try {
    const data = await api.get('/api/shifts')
    shiftTypes.value = data.filter(s => s.is_active)
  } catch (error) {
    console.error('Failed to fetch shift types:', error)
  }
}

const fetchStaff = async () => {
  try {
    loading.value = true
    const data = await api.get('/api/staff')
    staffList.value = data.sort((a, b) => {
      const orderA = a.seniority_order ?? 999;
      const orderB = b.seniority_order ?? 999;
      return orderA - orderB;
    })
  } catch (error) {
    console.error(error)
    Swal.fire('ข้อผิดพลาด', 'ไม่สามารถดึงข้อมูลบุคลากรได้', 'error')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchShiftTypes()
  fetchPositions()
  fetchStaff()
})

const openAddModal = () => {
  modalMode.value = 'add'
  formData.value = {
    id: '',
    employee_code: '',
    first_name: '',
    last_name: '',
    nickname: '',
    role: 'Pharmacist',
    position_title: '',
    rate_8hr: 0,
    rate_4hr: 0,
    is_active: true,
    seniority_order: 999,
    is_roster_planner: false,
    allowed_shifts: shiftTypes.value.map(s => s.id),
    do_not_schedule_months: [],
    weekend_only: false,
    skip_auto_roster: false
  }
  newDnsMonth.value = ''
  isModalOpen.value = true
}

const openEditModal = (staff) => {
  modalMode.value = 'edit'
  formData.value = { ...staff }
  // Provide backward compatibility: if allowed_shifts doesn't exist, assume all active shifts are allowed
  if (!formData.value.allowed_shifts) {
    formData.value.allowed_shifts = shiftTypes.value.map(s => s.id)
  }
  if (!formData.value.do_not_schedule_months) {
    formData.value.do_not_schedule_months = []
  }
  if (formData.value.weekend_only === undefined) {
    formData.value.weekend_only = false
  }
  if (formData.value.skip_auto_roster === undefined) {
    formData.value.skip_auto_roster = false
  }
  newDnsMonth.value = ''
  isModalOpen.value = true
}

const closeModal = () => {
  isModalOpen.value = false
}

const handlePositionSelect = (e) => {
  const posId = e.target.value
  if (!posId) return
  const pos = positionsList.value.find(p => p.id === posId)
  if (pos) {
    formData.value.position_title = pos.title
    formData.value.rate_8hr = pos.rate_8hr
    formData.value.rate_4hr = pos.rate_4hr
  }
}

const handleSubmit = async () => {
  try {
    if (!formData.value.first_name || !formData.value.last_name) {
      Swal.fire('ข้อมูลไม่ครบถ้วน', 'กรุณาระบุชื่อและนามสกุลให้ครบถ้วน', 'warning')
      return
    }

    // Remove undefined values to prevent Firebase errors
    const dataToSave = {}
    for (const key in formData.value) {
      if (formData.value[key] !== undefined) {
        dataToSave[key] = formData.value[key]
      }
    }

    if (modalMode.value === 'add') {
      await api.post('/api/staff', dataToSave)
      Swal.fire('สำเร็จ', 'เพิ่มข้อมูลบุคลากรเรียบร้อย', 'success')
    } else {
      await api.put(`/api/staff/${dataToSave.id}`, dataToSave)
      Swal.fire('สำเร็จ', 'แก้ไขข้อมูลบุคลากรเรียบร้อย', 'success')
    }
    closeModal()
    fetchStaff()
  } catch (error) {
    console.error(error)
    Swal.fire('ข้อผิดพลาด', `รายละเอียด: ${error.message || error}`, 'error')
  }
}

const confirmDelete = async (id) => {
  const result = await Swal.fire({
    title: 'ยืนยันการลบ?',
    text: "คุณต้องการลบข้อมูลบุคลากรรายนี้ใช่หรือไม่? การกระทำนี้ไม่สามารถย้อนกลับได้",
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#ef4444',
    cancelButtonColor: '#94a3b8',
    confirmButtonText: 'ลบข้อมูล',
    cancelButtonText: 'ยกเลิก'
  })

  if (result.isConfirmed) {
    try {
      await api.delete(`/api/staff/${id}`)
      Swal.fire('ลบสำเร็จ!', 'ข้อมูลบุคลากรถูกลบแล้ว', 'success')
      fetchStaff()
    } catch (error) {
      console.error(error)
      Swal.fire('ข้อผิดพลาด', 'ไม่สามารถลบข้อมูลได้', 'error')
    }
  }
}

const updateStaffCode = async (staff) => {
  try {
    await api.put(`/api/staff/${staff.id}`, { employee_code: staff.employee_code })
  } catch (error) {
    console.error('Failed to update employee code', error)
  }
}

const promptEditCode = async (staff) => {
  const { value: newCode } = await Swal.fire({
    title: 'แก้ไขรหัสพนักงาน',
    input: 'text',
    inputLabel: 'กรุณาระบุรหัสพนักงานใหม่',
    inputValue: staff.employee_code || '',
    showCancelButton: true,
    confirmButtonText: 'บันทึก',
    cancelButtonText: 'ยกเลิก',
    inputValidator: (value) => {
      if (!value) {
        return 'รหัสพนักงานห้ามว่างเปล่า!'
      }
    }
  })

  if (newCode !== undefined && newCode !== staff.employee_code) {
    try {
      await api.put(`/api/staff/${staff.id}`, { employee_code: newCode })
      staff.employee_code = newCode
      Swal.fire({
        title: 'สำเร็จ',
        text: 'อัปเดตรหัสพนักงานเรียบร้อย',
        icon: 'success',
        timer: 1500,
        showConfirmButton: false
      })
      fetchStaff() // Refresh to resort
    } catch (err) {
      console.error(err)
      Swal.fire('ข้อผิดพลาด', `รายละเอียด: ${err.message || err}`, 'error')
    }
  }
}
</script>

<template>
  <div class="h-full flex flex-col space-y-6">
    <!-- Header -->
    <div class="flex justify-between items-center">
      <div>
        <h2 class="text-2xl font-bold text-navy-900">จัดการบุคลากร (Staff Management)</h2>
        <p class="text-slate-500 mt-1">เพิ่ม ลบ แก้ไข ข้อมูลเจ้าหน้าที่ในกลุ่มงานเภสัชกรรม</p>
      </div>
      <button @click="openAddModal" class="flex items-center space-x-2 bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-lg font-medium transition-colors shadow-sm">
        <UserPlus class="w-5 h-5" />
        <span>เพิ่มบุคลากร</span>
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
              <th scope="col" class="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">รหัสพนง.</th>
              <th scope="col" class="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">ชื่อ-นามสกุล</th>
              <th scope="col" class="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">ชื่อเล่น</th>
              <th scope="col" class="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">ตำแหน่ง (Role)</th>
              <th scope="col" class="px-6 py-4 text-center text-xs font-semibold text-slate-500 uppercase tracking-wider">ผู้จัดเวร</th>
              <th scope="col" class="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">สถานะ</th>
              <th scope="col" class="px-6 py-4 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">จัดการ</th>
            </tr>
          </thead>
          <tbody class="bg-white divide-y divide-slate-200">
            <tr v-for="staff in staffList" :key="staff.id" class="hover:bg-slate-50 transition-colors">
              <td class="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                <button 
                  @click="promptEditCode(staff)"
                  class="flex items-center justify-center space-x-2 px-3 py-1.5 border border-slate-200 rounded-md hover:bg-teal-50 hover:border-teal-200 transition-colors font-bold text-navy-800 bg-white shadow-sm w-32"
                  title="คลิกเพื่อแก้ไขรหัสพนักงาน"
                >
                  <span>{{ staff.employee_code || 'ไม่มีรหัส' }}</span>
                  <Edit class="w-3.5 h-3.5 text-teal-600" />
                </button>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="text-sm font-medium text-navy-900">{{ staff.first_name }} {{ staff.last_name }}</div>
                <div class="text-xs text-slate-500">{{ staff.position_title }}</div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm text-slate-600">{{ staff.nickname || '-' }}</td>
              <td class="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                <div class="font-medium text-teal-700">{{ staff.role }}</div>
                <div class="text-[10px] text-slate-400 mt-0.5">8ชม: {{ staff.rate_8hr || 0 }}บ. | 4ชม: {{ staff.rate_4hr || 0 }}บ.</div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm text-center">
                <span v-if="staff.is_roster_planner" class="text-amber-500 font-bold">⭐</span>
                <span v-else class="text-slate-300">-</span>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <span v-if="staff.is_active" class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-emerald-100 text-emerald-800">ปฏิบัติงาน</span>
                <span v-else class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-slate-100 text-slate-600">พ้นสภาพ</span>
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                <button @click="openEditModal(staff)" class="text-indigo-600 hover:text-indigo-900 mx-2" title="แก้ไข">
                  <Edit class="w-4 h-4 inline" />
                </button>
                <button @click="confirmDelete(staff.id)" class="text-rose-600 hover:text-rose-900 mx-2" title="ลบ">
                  <Trash2 class="w-4 h-4 inline" />
                </button>
              </td>
            </tr>
            <tr v-if="staffList.length === 0">
              <td colspan="6" class="px-6 py-8 text-center text-slate-500">
                ยังไม่มีข้อมูลบุคลากร กรุณาคลิก "เพิ่มบุคลากร"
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
                {{ modalMode === 'add' ? 'เพิ่มข้อมูลบุคลากรใหม่' : 'แก้ไขข้อมูลบุคลากร' }}
              </h3>
              <button @click="closeModal" class="text-slate-400 hover:text-slate-500">
                <X class="w-5 h-5" />
              </button>
            </div>
            
            <form @submit.prevent="handleSubmit" class="space-y-4">
              <div class="grid grid-cols-1 gap-y-4 gap-x-4 sm:grid-cols-2">
                
                <div>
                  <label class="block text-sm font-medium text-slate-700 mb-1">รหัสพนักงาน</label>
                  <input v-model="formData.employee_code" type="text" class="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500">
                </div>
                
                <div>
                  <label class="block text-sm font-medium text-slate-700 mb-1">ตำแหน่งในระบบ (Role)</label>
                  <select v-model="formData.role" class="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500">
                    <option value="Admin">หัวหน้า (Admin)</option>
                    <option value="Pharmacist">เภสัชกร (Pharmacist)</option>
                    <option value="Assistant">ผู้ช่วยเภสัชกร (Assistant)</option>
                  </select>
                </div>

                <div>
                  <label class="block text-sm font-medium text-slate-700 mb-1">ชื่อจริง <span class="text-rose-500">*</span></label>
                  <input v-model="formData.first_name" type="text" class="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500">
                </div>

                <div>
                  <label class="block text-sm font-medium text-slate-700 mb-1">นามสกุล <span class="text-rose-500">*</span></label>
                  <input v-model="formData.last_name" type="text" class="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500">
                </div>

                <div>
                  <label class="block text-sm font-medium text-slate-700 mb-1">ชื่อเล่น</label>
                  <input v-model="formData.nickname" type="text" class="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500">
                </div>

                <div class="sm:col-span-2 p-3 bg-slate-50 rounded-lg border border-slate-200 mb-2">
                  <label class="block text-sm font-medium text-slate-700 mb-1">เลือกตำแหน่งจากระบบ</label>
                  <select @change="handlePositionSelect" class="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500">
                    <option value="">-- เลือกเพื่อเติมข้อมูลอัตโนมัติ --</option>
                    <option v-for="pos in positionsList" :key="pos.id" :value="pos.id">
                      {{ pos.title }} (ปกติ {{ pos.rate_8hr }}บ. / เสริม {{ pos.rate_4hr }}บ.)
                    </option>
                  </select>
                </div>

                <div>
                  <label class="block text-sm font-medium text-slate-700 mb-1">ชื่อตำแหน่ง (สามารถแก้ได้)</label>
                  <input v-model="formData.position_title" type="text" class="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500" placeholder="เช่น เภสัชกรชำนาญการ">
                </div>

                <div>
                  <label class="block text-sm font-medium text-slate-700 mb-1">ค่าตอบแทน 8 ชม. (บาท)</label>
                  <input v-model="formData.rate_8hr" type="number" class="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500" placeholder="0">
                </div>

                <div>
                  <label class="block text-sm font-medium text-slate-700 mb-1">ค่าตอบแทน 4 ชม. (บาท)</label>
                  <input v-model="formData.rate_4hr" type="number" class="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500" placeholder="0">
                </div>

                <div>
                  <label class="block text-sm font-medium text-slate-700 mb-1">ลำดับอาวุโส (น้อยไปมาก)</label>
                  <input v-model="formData.seniority_order" type="number" class="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500" placeholder="เช่น 1, 2, 3">
                </div>

                <div class="sm:col-span-2 mt-4 p-4 border border-slate-200 rounded-lg bg-slate-50">
                  <label class="block text-sm font-bold text-slate-800 mb-2">ข้อกำหนดเวร (Shift Constraints)</label>
                  <p class="text-xs text-slate-500 mb-3">เลือกประเภทเวรที่พนักงานคนนี้ "สามารถ" ขึ้นปฏิบัติงานได้ (ถ้าเอาเครื่องหมายออก ระบบจัดเวรอัตโนมัติจะไม่จัดเวรนั้นให้)</p>
                  
                  <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    <div v-for="shift in shiftTypes" :key="shift.id" class="flex items-center">
                      <input 
                        :id="'shift_' + shift.id" 
                        type="checkbox" 
                        :value="shift.id" 
                        v-model="formData.allowed_shifts"
                        class="h-4 w-4 text-teal-600 focus:ring-teal-500 border-slate-300 rounded"
                      >
                      <label :for="'shift_' + shift.id" class="ml-2 block text-sm text-slate-700">
                        {{ shift.name }} ({{ shift.code }})
                      </label>
                    </div>
                  </div>
                  
                  <div class="mt-4 pt-4 border-t border-slate-200">
                    <div class="flex items-center">
                      <input 
                        id="weekend_only" 
                        type="checkbox" 
                        v-model="formData.weekend_only"
                        class="h-4 w-4 text-teal-600 focus:ring-teal-500 border-slate-300 rounded"
                      >
                      <label for="weekend_only" class="ml-2 block text-sm font-medium text-slate-700">
                        ⭐ ขึ้นปฏิบัติงานเฉพาะ เสาร์-อาทิตย์ (Weekend Only)
                      </label>
                    </div>
                  </div>
                  
                  <div class="mt-4 pt-4 border-t border-slate-200">
                    <div class="flex items-center">
                      <input 
                        id="skip_auto_roster" 
                        type="checkbox" 
                        v-model="formData.skip_auto_roster"
                        class="h-4 w-4 text-purple-600 focus:ring-purple-500 border-slate-300 rounded"
                      >
                      <label for="skip_auto_roster" class="ml-2 block text-sm font-medium text-slate-700">
                        🚫 ไม่ต้องจัดเวรอัตโนมัติ (ข้ามคนนี้เมื่อใช้ AI)
                      </label>
                    </div>
                    <p class="mt-1 text-xs text-slate-500 ml-6">
                      เหมาะสำหรับหัวหน้า หรือบุคลากรที่จะจัดเวรให้เฉพาะกรณีที่คนขาดเท่านั้น (ยังสามารถจัดเวรด้วยตัวเองได้ตามปกติ)
                    </p>
                  </div>
                </div>

                <div class="sm:col-span-2 mt-4 p-4 border border-rose-100 rounded-lg bg-rose-50">
                  <label class="block text-sm font-bold text-rose-800 mb-2">งดจัดเวร (Do Not Schedule)</label>
                  <p class="text-xs text-rose-600 mb-3">หากพนักงานมีการลาศึกษาต่อ หรือเหตุผลอื่นๆ ที่ไม่ต้องจัดเวรในเดือนนั้นๆ ให้เพิ่มเดือนไว้ที่นี่ ระบบและ AI จะข้ามพนักงานคนนี้ทันที</p>
                  
                  <div class="flex items-center space-x-2 mb-3">
                    <input 
                      type="month" 
                      v-model="newDnsMonth" 
                      class="px-3 py-1.5 border border-rose-300 rounded-md focus:outline-none focus:ring-2 focus:ring-rose-500 text-sm"
                    >
                    <button 
                      type="button" 
                      @click="addDnsMonth"
                      class="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium rounded-md transition-colors flex items-center"
                    >
                      <Plus class="w-4 h-4 mr-1" /> เพิ่มเดือน
                    </button>
                  </div>
                  
                  <div class="flex flex-wrap gap-2">
                    <div 
                      v-for="m in formData.do_not_schedule_months" 
                      :key="m" 
                      class="inline-flex items-center bg-white border border-rose-200 text-rose-700 text-xs px-2 py-1 rounded-full shadow-sm"
                    >
                      {{ m }}
                      <button type="button" @click="removeDnsMonth(m)" class="ml-1 text-rose-400 hover:text-rose-600 focus:outline-none">
                        <X class="w-3 h-3" />
                      </button>
                    </div>
                    <div v-if="formData.do_not_schedule_months.length === 0" class="text-xs text-rose-400 italic">
                      ยังไม่มีการกำหนดเดือนที่งดจัดเวร
                    </div>
                  </div>
                </div>

                <div class="sm:col-span-2 flex items-center mt-2 space-x-6">
                  <div class="flex items-center">
                    <input id="is_active" v-model="formData.is_active" type="checkbox" class="h-4 w-4 text-teal-600 focus:ring-teal-500 border-slate-300 rounded">
                    <label for="is_active" class="ml-2 block text-sm text-slate-900 font-medium">
                      กำลังปฏิบัติงาน (Active)
                    </label>
                  </div>
                  <div class="flex items-center">
                    <input id="is_roster_planner" v-model="formData.is_roster_planner" type="checkbox" class="h-4 w-4 text-amber-600 focus:ring-amber-500 border-slate-300 rounded">
                    <label for="is_roster_planner" class="ml-2 block text-sm text-amber-800 font-medium">
                      ⭐ มอบสิทธิ์เป็นผู้จัดเวร
                    </label>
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
