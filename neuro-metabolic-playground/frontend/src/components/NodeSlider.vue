<script setup lang="ts">
import { computed } from 'vue'
import type { BioNode } from '@/lib/types'
import { useSimulationStore } from '@/stores/simulation'
import { STATUS_BG } from '@/lib/status'
import { pct } from '@/lib/utils'

const props = defineProps<{ node: BioNode }>()
const store = useSimulationStore()

const value = computed(() => store.inputs[props.node.id] ?? 0.5)
const status = computed(() => store.result.status[props.node.id] ?? 'green')

function onInput(e: Event) {
  const v = Number((e.target as HTMLInputElement).value) / 100
  store.setInput(props.node.id, v)
}
</script>

<template>
  <div class="group" :title="node.description">
    <div class="mb-1 flex items-center justify-between">
      <div class="flex items-center gap-1.5">
        <span class="h-2 w-2 rounded-full" :class="STATUS_BG[status]" />
        <span class="text-sm font-medium">{{ node.label }}</span>
      </div>
      <span class="text-xs tabular-nums text-muted-foreground">{{ pct(value) }}</span>
    </div>
    <input
      type="range"
      min="0"
      max="100"
      :value="Math.round(value * 100)"
      class="w-full"
      @input="onInput"
    />
  </div>
</template>
