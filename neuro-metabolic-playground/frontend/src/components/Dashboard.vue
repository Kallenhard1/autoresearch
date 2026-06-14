<script setup lang="ts">
import { useSimulationStore } from '@/stores/simulation'
import OutputCard from './OutputCard.vue'

const store = useSimulationStore()
</script>

<template>
  <section>
    <div class="mb-3 flex items-center justify-between">
      <h2 class="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        Emergent Outcomes
      </h2>
      <span class="text-xs text-muted-foreground">
        {{ store.result.converged ? 'stabilised' : 'settling…' }}
        · {{ store.result.passes }} passes
      </span>
    </div>
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
      <OutputCard v-for="node in store.outputs" :key="node.id" :node="node" />
    </div>
  </section>
</template>
