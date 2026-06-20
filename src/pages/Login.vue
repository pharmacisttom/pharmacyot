<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { auth } from '../lib/apiClient'
import { logActivity } from '../lib/logger'
import Swal from 'sweetalert2'

const router = useRouter()
const email = ref('')
const password = ref('')
const loading = ref(false)

const handleLogin = async () => {
  try {
    loading.value = true
    await auth.login(email.value, password.value)
    
    await logActivity('LOGIN', { method: 'password' })
    
    router.push('/')
  } catch (error) {
    Swal.fire({
      icon: 'error',
      title: 'เข้าสู่ระบบล้มเหลว',
      text: error.message,
      confirmButtonColor: '#009e8e'
    })
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="min-h-screen bg-navy-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
    <div class="sm:mx-auto sm:w-full sm:max-w-md">
      <div class="flex justify-center">
        <div class="w-16 h-16 bg-teal-500 rounded-xl flex items-center justify-center text-4xl font-bold text-navy-900 shadow-lg">
          P
        </div>
      </div>
      <h2 class="mt-6 text-center text-3xl font-extrabold text-navy-900">
        Pharmacy Smart Roster
      </h2>
      <p class="mt-2 text-center text-sm text-slate-600">
        เข้าสู่ระบบจัดการตารางปฏิบัติงาน
      </p>
    </div>

    <div class="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
      <div class="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10 border border-slate-100">
        <form class="space-y-6" @submit.prevent="handleLogin">
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">อีเมล</label>
            <input 
              v-model="email" 
              type="email" 
              required
              class="w-full px-4 py-3 bg-white/50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all"
              placeholder="your@email.com"
            ></div>

          <div>
            <label for="password" class="block text-sm font-medium text-slate-700">รหัสผ่าน (Password)</label>
            <div class="mt-1">
              <input id="password" v-model="password" type="password" required class="appearance-none block w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm placeholder-slate-400 focus:outline-none focus:ring-teal-500 focus:border-teal-500 sm:text-sm">
            </div>
          </div>

          <div>
            <button type="submit" :disabled="loading" class="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-teal-600 hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 transition-colors disabled:opacity-50">
              <span v-if="loading">กำลังเข้าสู่ระบบ...</span>
              <span v-else>เข้าสู่ระบบ</span>
            </button>
          </div>
          <div class="text-center mt-4 text-sm text-slate-500">
            ยังไม่มีบัญชีใช่หรือไม่? 
            <router-link to="/register" class="text-teal-600 font-bold hover:text-teal-800 transition-colors">
              สมัครสมาชิก
            </router-link>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
