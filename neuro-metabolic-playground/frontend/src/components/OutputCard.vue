<script setup lang="ts">
import { computed } from 'vue'
import Card from './ui/Card.vue'
import type { BioNode } from '@/lib/types'
import { useSimulationStore } from '@/stores/simulation'
import { STATUS_BG, STATUS_TEXT } from '@/lib/status'
import { pct } from '@/lib/utils'

const props = defineProps<{ node: BioNode }>()
const store = useSimulationStore()

const value = computed(() => store.valueOf(props.node.id))
const status = computed(() => store.result.status[props.node.id] ?? 'yellow')
const goodLabel = computed(() =>
  props.node.goodDirection === 'low' ? 'lower is better' : 'higher is better',
)
</script>

<template>
  <Card class="relative overflow-hidden p-4">
    <div class="flex items-start justify-between">
      <div>
        <div class="text-xs uppercase tracking-wide text-muted-foreground">
          {{ node.label }}
        </div>
        <div class="mt-1 text-3xl font-semibold tabular-nums" :class="STATUS_TEXT[status]">
          {{ pct(value) }}
        </div>
      </div>
      <span
        class="mt-1 h-2.5 w-2.5 rounded-full"
        :class="STATUS_BG[status]"
        :title="status"
      />
    </div>

    <div class="mt-3 h-2 w-full overflow-hidden rounded-full bg-secondary">
      <div
        class="h-full rounded-full transition-all duration-300"
        :class="STATUS_BG[status]"
        :style="{ width: pct(value) }"
      />
    </div>
    <div class="mt-1.5 text-[11px] text-muted-foreground">{{ goodLabel }}</div>
  </Card>
</template>
