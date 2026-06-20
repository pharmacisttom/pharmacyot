<script setup>
import { ref, onMounted } from 'vue'
import { api, auth } from '../lib/apiClient'
import Swal from 'sweetalert2'
import { Store, ArrowRightLeft, HandCoins, User, CheckCircle } from 'lucide-vue-next'
import { format, parseISO } from 'date-fns'
import { th } from 'date-fns/locale'

const marketRequests = ref([])
const historyLogs = ref([])
const activeTab = ref('PENDING') // PENDING or HISTORY
const loading = ref(true)
const currentUserStaffId = ref(null)

const fetchData = async () => {
  try {
    loading.value = true
    const session = await auth.getSession()
    if (session && session.user) {
      currentUserStaffId.value = session.user.staff_id
    }
    
    if (activeTab.value === 'PENDING') {
      marketRequests.value = await api.get('/api/market')
    } else {
      const currentMonth = format(new Date(), 'yyyy-MM')
      historyLogs.value = await api.get(`/api/market/history/${currentMonth}`)
    }
  } catch (error) {
    console.error(error)
  } finally {
    loading.value = false
  }
}

const switchTab = (tab) => {
  activeTab.value = tab
  fetchData()
}

const claimShift = async (requestId) => {
  const result = await Swal.fire({
    title: 'ยืนยันรับเวร',
    text: "คุณต้องการรับเวรนี้แทนเพื่อนใช่หรือไม่?",
    icon: 'question',
    showCancelButton: true,
    confirmButtonText: 'ยืนยันรับเวร',
    cancelButtonText: 'ยกเลิก',
    confirmButtonColor: '#0d9488'
  })

  if (result.isConfirmed) {
    try {
      Swal.showLoading()
      await api.post('/api/market/claim', { request_id: requestId })
      await fetchData()
      Swal.fire('สำเร็จ', 'คุณได้รับเวรนี้เรียบร้อยแล้ว', 'success')
    } catch (err) {
      Swal.fire('ข้อผิดพลาด', err.message || 'ไม่สามารถรับเวรได้', 'error')
    }
  }
}

onMounted(() => {
  fetchData()
})

const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  return format(parseISO(dateStr), 'd MMMM yyyy', { locale: th })
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
      <div>
        <h1 class="text-2xl font-bold text-navy-900 flex items-center">
          <Store class="mr-3 text-teal-600" :size="28" />
          ตลาดแลกเปลี่ยนเวร (Shift Market)
        </h1>
        <p class="text-slate-500 mt-1">รับเวรแทนเพื่อน หรือเสนอแลกเวร</p>
      </div>
      <div class="bg-slate-100 p-1 rounded-xl flex">
        <button 
          @click="switchTab('PENDING')" 
          class="px-4 py-2 rounded-lg font-medium text-sm transition-all"
          :class="activeTab === 'PENDING' ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'"
        >ประกาศรอรับ</button>
        <button 
          @click="switchTab('HISTORY')" 
          class="px-4 py-2 rounded-lg font-medium text-sm transition-all"
          :class="activeTab === 'HISTORY' ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'"
        >ประวัติ (เดือนนี้)</button>
      </div>
    </div>

    <div v-if="loading" class="flex justify-center p-12">
      <div class="w-8 h-8 border-4 border-teal-500 border-t-transparent rounded-full animate-spin"></div>
    </div>

    <div v-else-if="activeTab === 'PENDING'">
      <div v-if="marketRequests.length === 0" class="bg-white rounded-2xl shadow-sm border border-slate-200 p-12 text-center">
        <Store class="mx-auto text-slate-300 mb-4" :size="48" />
        <h3 class="text-xl font-bold text-slate-700">ตลาดว่างเปล่า</h3>
        <p class="text-slate-500 mt-2">ขณะนี้ไม่มีใครประกาศขายหรือแลกเวร</p>
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <div 
        v-for="req in marketRequests" 
        :key="req.id" 
        class="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-md transition-shadow relative"
      >
        <div class="h-2 w-full" :class="req.offer_color"></div>
        <div class="p-6">
          <div class="flex justify-between items-start mb-4">
            <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold" :class="req.type === 'SELL' ? 'bg-indigo-100 text-indigo-800' : 'bg-emerald-100 text-emerald-800'">
              {{ req.type === 'SELL' ? 'ประกาศขายเวร/ยกเวร' : 'ขอแลกเวร' }}
            </span>
            <span class="text-xs text-slate-400">{{ format(parseISO(req.created_at), 'd MMM HH:mm') }}</span>
          </div>

          <div class="space-y-4">
            <!-- From Shift -->
            <div class="bg-slate-50 rounded-xl p-4 border border-slate-100">
              <div class="flex items-center text-sm text-slate-500 mb-2">
                <User :size="16" class="mr-2" />
                <span>ผู้ประกาศ: <strong class="text-slate-700">{{ req.from_first_name }} {{ req.from_last_name }}</strong></span>
              </div>
              <div class="font-bold text-navy-800 mb-1">{{ formatDate(req.offer_date) }}</div>
              <div class="inline-flex px-2 py-1 rounded text-xs font-bold" :class="req.offer_color">{{ req.offer_shift_name }}</div>
            </div>

            <!-- Target Shift (If Swap) -->
            <div v-if="req.type === 'SWAP'" class="flex justify-center text-slate-400">
              <ArrowRightLeft />
            </div>

            <div v-if="req.type === 'SWAP'" class="bg-slate-50 rounded-xl p-4 border border-slate-100">
               <div class="font-bold text-navy-800 mb-1">{{ formatDate(req.target_date) }}</div>
               <div class="inline-flex px-2 py-1 rounded text-xs font-bold" :class="req.target_color">{{ req.target_shift_name }}</div>
               <p class="text-xs text-slate-500 mt-2">ต้องการแลกกับเวรนี้</p>
            </div>
          </div>

          <div class="mt-6 pt-4 border-t border-slate-100">
            <button 
              v-if="req.type === 'SELL' && req.from_staff_id !== currentUserStaffId"
              @click="claimShift(req.id)" 
              class="w-full py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-medium transition-colors flex items-center justify-center"
            >
              <CheckCircle :size="18" class="mr-2" />
              รับเวรนี้
            </button>
            <button 
              v-else-if="req.from_staff_id === currentUserStaffId"
              disabled
              class="w-full py-2 bg-slate-100 text-slate-400 rounded-lg font-medium cursor-not-allowed text-center"
            >
              ประกาศของคุณเอง
            </button>
            <button 
              v-else
              class="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors flex items-center justify-center"
            >
              <ArrowRightLeft :size="18" class="mr-2" />
              เสนอแลกเวรของคุณ
            </button>
          </div>
        </div>
      </div>
    </div>
    </div>

    <div v-else-if="activeTab === 'HISTORY'">
      <div class="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-slate-50 border-b border-slate-200 text-slate-600 text-sm font-medium">
              <th class="p-4">เวลาทำรายการ</th>
              <th class="p-4">ประเภท</th>
              <th class="p-4">รายละเอียด</th>
              <th class="p-4">ผู้รับเวรใหม่</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="historyLogs.length === 0">
              <td colspan="4" class="p-8 text-center text-slate-500">ไม่มีประวัติในเดือนนี้</td>
            </tr>
            <tr v-for="log in historyLogs" :key="log.id" class="border-b border-slate-100 hover:bg-slate-50">
              <td class="p-4 text-sm text-slate-600">{{ format(parseISO(log.created_at), 'd MMM HH:mm') }}</td>
              <td class="p-4">
                <span class="inline-flex px-2 py-1 rounded text-xs font-bold" :class="log.type === 'SELL' ? 'bg-indigo-100 text-indigo-800' : 'bg-emerald-100 text-emerald-800'">
                  {{ log.type === 'SELL' ? 'ขาย/โอนเวร' : 'แลกเวร' }}
                </span>
              </td>
              <td class="p-4 text-sm text-slate-700">
                <div v-if="log.type === 'SELL'">
                  <strong>{{ log.from_first_name }}</strong> ยกเวร {{ formatDate(log.offer_date) }} ให้
                </div>
                <div v-else>
                  <strong>{{ log.from_first_name }}</strong> แลกกับ <strong>{{ log.to_first_name }}</strong>
                </div>
              </td>
              <td class="p-4 text-sm font-bold text-navy-800">
                {{ log.to_first_name }} {{ log.to_last_name }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

  </div>
</template>
