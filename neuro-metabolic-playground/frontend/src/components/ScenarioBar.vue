<script setup lang="ts">
import Button from './ui/Button.vue'
import { SCENARIOS, useSimulationStore } from '@/stores/simulation'

const store = useSimulationStore()
</script>

<template>
  <div class="flex flex-wrap items-center gap-2">
    <span class="text-xs font-medium uppercase text-muted-foreground">Scenarios</span>
    <Button
      v-for="s in SCENARIOS"
      :key="s.id"
      size="sm"
      :variant="store.activeScenario === s.id ? 'default' : 'outline'"
      :title="s.description"
      @click="store.applyScenario(s)"
    >
      {{ s.name }}
    </Button>
  </div>
</template>
