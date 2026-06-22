<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { auth } from '../lib/apiClient'
import { logActivity } from '../lib/logger'
import { LogOut, LayoutDashboard, CalendarDays, Users, Clock, FileText, Briefcase, Calendar, Store, UserCircle, Activity } from 'lucide-vue-next'

const router = useRouter()
const isDark = ref(false)

const handleLogout = async () => {
  await logActivity('LOGOUT')
  await auth.logout()
  router.push('/login')
}

const navItems = [
  { name: 'แดชบอร์ด (Dashboard)', path: '/', icon: LayoutDashboard },
  { name: 'ตารางเวร (Roster)', path: '/roster', icon: CalendarDays },
  { name: 'ตารางเวรของฉัน', path: '/myschedule', icon: UserCircle },
  { name: 'ตลาดเวร (Market)', path: '/market', icon: Store },
  { name: 'จัดการบุคลากร', path: '/staff', icon: Users },
  { name: 'จัดการตำแหน่ง', path: '/positions', icon: Briefcase },
  { name: 'จัดการประเภทเวร', path: '/shifts', icon: Clock },
  { name: 'จัดการวันหยุดนักขัตฤกษ์', path: '/holidays', icon: Calendar },
  { name: 'สรุปค่าตอบแทน (Summary)', path: '/report', icon: FileText },
  { name: 'ระบบ Logs', path: '/logs', icon: Activity },
]
</script>

<template>
  <div class="min-h-screen flex flex-col bg-slate-50" :class="{ 'dark': isDark }">
    <!-- Navbar -->
    <nav class="bg-navy-900 text-white shadow-md relative z-10">
      <div class="max-w-screen-2xl mx-auto px-4">
        <div class="flex justify-between h-16">
          <div class="flex items-center space-x-4">
            <div class="w-10 h-10 bg-teal-500 rounded-lg flex items-center justify-center text-xl font-bold text-navy-900 shadow-sm">
              P
            </div>
            <div>
              <h1 class="text-xl font-bold leading-none tracking-wide text-teal-50">Pharmacy Smart Roster</h1>
              <p class="text-xs text-navy-300 mt-1">ระบบจัดการตารางปฏิบัติงานกลุ่มงานเภสัชกรรมฯ</p>
            </div>
          </div>
          <div class="flex items-center space-x-4">
            <button @click="isDark = !isDark" class="p-2 rounded-full hover:bg-navy-800 transition-colors">
              <span v-if="!isDark">🌙</span>
              <span v-else>☀️</span>
            </button>
            <button @click="handleLogout" class="flex items-center space-x-2 px-3 py-2 rounded-md hover:bg-navy-800 text-sm font-medium transition-colors text-rose-200 hover:text-rose-100">
              <LogOut class="w-4 h-4" />
              <span>ออกจากระบบ</span>
            </button>
          </div>
        </div>
      </div>
    </nav>

    <!-- Sub Navigation Tabs (simulating the image) -->
    <div class="bg-white border-b border-slate-200">
      <div class="max-w-screen-2xl mx-auto px-4 flex space-x-8">
        <router-link 
          v-for="item in navItems" 
          :key="item.path" 
          :to="item.path"
          class="flex items-center space-x-2 py-3 px-1 border-b-2 font-medium text-sm transition-colors"
          :class="[
            $route.path === item.path 
              ? 'border-teal-600 text-teal-700' 
              : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
          ]"
        >
          <component :is="item.icon" class="w-4 h-4" />
          <span>{{ item.name }}</span>
        </router-link>
      </div>
    </div>

    <!-- Main Content Area -->
    <main class="flex-1 w-full max-w-screen-2xl mx-auto p-4 sm:p-6 overflow-x-auto">
      <router-view></router-view>
    </main>
  </div>
</template>
