<script setup lang="ts">
import { cn } from '@/lib/utils'

withDefaults(defineProps<{ class?: string; variant?: 'default' | 'outline' }>(), {
  variant: 'default',
})
</script>

<template>
  <span
    :class="
      cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors',
        variant === 'outline'
          ? 'border border-border text-muted-foreground'
          : 'bg-secondary text-secondary-foreground',
        $props.class,
      )
    "
  >
    <slot />
  </span>
</template>
