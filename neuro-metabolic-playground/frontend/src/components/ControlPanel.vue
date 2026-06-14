<script setup lang="ts">
import { computed } from 'vue'
import Card from './ui/Card.vue'
import NodeSlider from './NodeSlider.vue'
import { useSimulationStore } from '@/stores/simulation'
import { TYPE_ACCENT, TYPE_LABEL } from '@/lib/status'
import type { NodeType } from '@/lib/types'

const store = useSimulationStore()

// Only input groups get sliders here (genes, nutrients).
const inputGroups = computed<NodeType[]>(() => ['gene', 'nutrient'])
</script>

<template>
  <Card class="p-4">
    <h2 class="mb-1 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
      Inputs
    </h2>
    <p class="mb-4 text-xs text-muted-foreground">
      50% = typical. Slide to model higher or lower activity.
    </p>

    <div v-for="type in inputGroups" :key="type" class="mb-5 last:mb-0">
      <div class="mb-2 flex items-center gap-2">
        <span class="h-2 w-2 rounded-full" :style="{ background: TYPE_ACCENT[type] }" />
        <span class="text-xs font-semibold uppercase tracking-wide">
          {{ TYPE_LABEL[type] }}
        </span>
      </div>
      <div class="grid grid-cols-1 gap-3">
        <NodeSlider
          v-for="node in store.nodesByType[type]"
          :key="node.id"
          :node="node"
        />
      </div>
    </div>
  </Card>
</template>
