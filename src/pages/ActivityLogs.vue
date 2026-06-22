<script setup>
import { ref, onMounted } from 'vue'
import { api } from '../lib/apiClient'

const logs = ref([])
const loading = ref(true)

const fetchLogs = async () => {
  try {
    loading.value = true
    logs.value = await api.get('/api/logs')
  } catch (error) {
    console.error('Failed to fetch logs:', error)
  } finally {
    loading.value = false
  }
}

const formatDate = (isoString) => {
  const date = new Date(isoString)
  return new Intl.DateTimeFormat('th-TH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  }).format(date)
}

onMounted(() => {
  fetchLogs()
})
</script>

<template>
  <div class="space-y-6">
    <div class="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
      <div>
        <h1 class="text-2xl font-bold text-navy-900 flex items-center gap-2">
          <span class="text-teal-600">📹</span> 
          ระบบบันทึกการใช้งาน (Activity Logs)
        </h1>
        <p class="text-slate-500 mt-1">ประวัติการเข้าใช้งานระบบและการกระทำต่างๆ ของผู้ใช้</p>
      </div>
      <button @click="fetchLogs" class="btn btn-secondary">
        <span class="mr-2">🔄</span> รีเฟรชข้อมูล
      </button>
    </div>

    <div class="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
      <div v-if="loading" class="p-12 flex justify-center items-center">
        <div class="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
      
      <div v-else-if="logs.length === 0" class="p-12 text-center text-slate-500">
        <span class="text-4xl mb-4 block">📭</span>
        <p>ยังไม่มีประวัติการใช้งาน</p>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="min-w-full divide-y divide-slate-200">
          <thead class="bg-slate-50">
            <tr>
              <th scope="col" class="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">วัน/เวลา</th>
              <th scope="col" class="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">ผู้ใช้งาน (User ID)</th>
              <th scope="col" class="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">การกระทำ (Action)</th>
              <th scope="col" class="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">รายละเอียด</th>
            </tr>
          </thead>
          <tbody class="bg-white divide-y divide-slate-100">
            <tr v-for="log in logs" :key="log.id" class="hover:bg-slate-50 transition-colors">
              <td class="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                {{ formatDate(log.created_at) }}
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-navy-800">
                <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-800">
                  {{ log.user_id }}
                </span>
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm text-slate-800">
                <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium" 
                  :class="{
                    'bg-emerald-100 text-emerald-800': log.action === 'LOGIN',
                    'bg-blue-100 text-blue-800': log.action !== 'LOGIN'
                  }">
                  {{ log.action }}
                </span>
              </td>
              <td class="px-6 py-4 text-sm text-slate-500 font-mono text-xs">
                {{ log.details ? JSON.stringify(log.details) : '-' }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
