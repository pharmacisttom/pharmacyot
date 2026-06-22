<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '../lib/apiClient'
import Swal from 'sweetalert2'

const router = useRouter()
const email = ref('')
const password = ref('')
const confirmPassword = ref('')
const selectedStaffId = ref('')
const loading = ref(false)
const staffList = ref([])

onMounted(async () => {
  try {
    staffList.value = await api.get('/api/staff')
  } catch (error) {
    console.error('Failed to load staff list:', error)
  }
})

const handleRegister = async () => {
  if (password.value !== confirmPassword.value) {
    Swal.fire('ข้อผิดพลาด', 'รหัสผ่านไม่ตรงกัน', 'error')
    return
  }

  if (!selectedStaffId.value) {
    Swal.fire('ข้อผิดพลาด', 'กรุณาเลือกเจ้าหน้าที่เพื่อผูกบัญชี', 'warning')
    return
  }

  try {
    loading.value = true
    await api.post('/api/auth/register', {
      email: email.value,
      password: password.value,
      staff_id: selectedStaffId.value
    })
    
    await Swal.fire('สำเร็จ', 'สมัครสมาชิกเรียบร้อยแล้ว คุณสามารถเข้าสู่ระบบได้ทันที', 'success')
    router.push('/login')
  } catch (error) {
    console.error(error)
    Swal.fire('ข้อผิดพลาด', error.message || 'ไม่สามารถสมัครสมาชิกได้', 'error')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-slate-50 relative overflow-hidden">
    <!-- Background Decor -->
    <div class="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-teal-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
    <div class="absolute top-[20%] right-[-10%] w-[40%] h-[40%] bg-indigo-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>
    <div class="absolute bottom-[-20%] left-[20%] w-[40%] h-[40%] bg-sky-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-4000"></div>

    <div class="max-w-md w-full mx-4 relative z-10">
      <div class="bg-white/80 backdrop-blur-xl rounded-2xl shadow-xl p-8 border border-white/40">
        <div class="text-center mb-8">
          <div class="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-teal-500 to-indigo-500 mb-4 shadow-lg">
            <span class="text-3xl font-black text-white">P</span>
          </div>
          <h2 class="text-2xl font-bold text-navy-900 mb-2">สมัครสมาชิก</h2>
          <p class="text-slate-500">สร้างบัญชีเพื่อเข้าใช้งานระบบ</p>
        </div>

        <form @submit.prevent="handleRegister" class="space-y-6">
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">อีเมล</label>
            <input 
              v-model="email" 
              type="email" 
              required
              class="w-full px-4 py-3 bg-white/50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all"
              placeholder="your@email.com"
            >
          </div>

          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">รหัสผ่าน</label>
            <input 
              v-model="password" 
              type="password" 
              required
              class="w-full px-4 py-3 bg-white/50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all"
              placeholder="••••••••"
            >
          </div>

          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">ยืนยันรหัสผ่าน</label>
            <input 
              v-model="confirmPassword" 
              type="password" 
              required
              class="w-full px-4 py-3 bg-white/50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all"
              placeholder="••••••••"
            >
          </div>

          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">ผูกบัญชีกับเจ้าหน้าที่</label>
            <select 
              v-model="selectedStaffId" 
              required
              class="w-full px-4 py-3 bg-white/50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all"
            >
              <option value="" disabled>-- เลือกเจ้าหน้าที่ --</option>
              <option v-for="staff in staffList" :key="staff.id" :value="staff.id">
                {{ staff.first_name }} {{ staff.last_name }} ({{ staff.position_title || staff.role }})
              </option>
            </select>
          </div>

          <button 
            type="submit" 
            :disabled="loading"
            class="w-full py-3 px-4 bg-gradient-to-r from-teal-600 to-indigo-600 hover:from-teal-700 hover:to-indigo-700 text-white rounded-xl font-medium shadow-md shadow-teal-500/30 transition-all transform hover:-translate-y-0.5 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center"
          >
            <div v-if="loading" class="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
            {{ loading ? 'กำลังสมัครสมาชิก...' : 'สมัครสมาชิก' }}
          </button>

          <div class="text-center mt-4 text-sm text-slate-500">
            มีบัญชีอยู่แล้ว? 
            <router-link to="/login" class="text-teal-600 font-bold hover:text-teal-800 transition-colors">
              เข้าสู่ระบบ
            </router-link>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
