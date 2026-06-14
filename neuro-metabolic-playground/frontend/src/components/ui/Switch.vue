<script setup lang="ts">
import { cn } from '@/lib/utils'

const props = defineProps<{ modelValue: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [boolean] }>()
</script>

<template>
  <button
    type="button"
    role="switch"
    :aria-checked="props.modelValue"
    :class="
      cn(
        'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        props.modelValue ? 'bg-primary' : 'bg-secondary',
      )
    "
    @click="emit('update:modelValue', !props.modelValue)"
  >
    <span
      :class="
        cn(
          'inline-block h-4 w-4 transform rounded-full bg-white transition-transform',
          props.modelValue ? 'translate-x-4' : 'translate-x-0.5',
        )
      "
    />
  </button>
</template>
