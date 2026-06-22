<script setup>
import { defineProps, defineEmits } from 'vue'
import { Check } from 'lucide-vue-next'

const props = defineProps({
  shiftTypes: {
    type: Array,
    required: true
  },
  selectedShift: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['select-shift'])

const getBorderColor = (shift) => {
  // Extract border color from the background color class if possible, or fallback to a standard border
  if (shift.color_bg) {
    return shift.color_bg.replace('bg-', 'border-')
  }
  return 'border-gray-200'
}

const getTextColor = (shift) => {
  return shift.color_text || 'text-gray-600'
}
</script>

<template>
  <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
    <div class="flex items-center justify-between mb-4">
      <div class="flex items-center space-x-2 text-navy-800 font-bold">
        <span class="text-xl">🎨</span>
        <h3>พาเลทเครื่องมือเวร</h3>
      </div>
      <router-link to="/shifts" class="text-xs flex items-center text-teal-600 hover:text-teal-800 bg-teal-50 px-2 py-1 rounded border border-teal-100 transition-colors">
        <span class="mr-1">⚙️</span> จัดการ
      </router-link>
    </div>
    
    <div class="space-y-3">
      <div 
        v-for="shift in shiftTypes" 
        :key="shift.code"
        @click="emit('select-shift', shift)"
        class="relative flex items-center p-3 rounded-lg border-2 cursor-pointer transition-all hover:shadow-md"
        :class="[
          selectedShift?.code === shift.code 
            ? 'border-teal-500 bg-teal-50/50' 
            : getBorderColor(shift) + ' hover:border-teal-300'
        ]"
      >
        <div class="flex items-center justify-center w-10 h-10 rounded font-bold text-lg shadow-sm border border-slate-100" :class="[shift.color_bg || 'bg-white', getTextColor(shift)]">
          {{ shift.code === 'OFF' ? 'Off' : shift.code }}
        </div>
        <div class="ml-3 flex-1">
          <p class="font-bold text-sm text-navy-800">{{ shift.name }}</p>
          <p class="text-xs text-slate-500" v-if="shift.start_time">
            {{ shift.start_time.substring(0,5) }} - {{ shift.end_time.substring(0,5) }} น.
          </p>
          <p class="text-xs text-slate-500" v-else>
            พักผ่อน
          </p>
        </div>
        
        <div v-if="selectedShift?.code === shift.code" class="absolute right-3 text-teal-600">
          <Check class="w-5 h-5" />
        </div>
      </div>
    </div>
  </div>
</template>
