<script setup lang="ts">
import Card from './ui/Card.vue'
import Switch from './ui/Switch.vue'
import Badge from './ui/Badge.vue'
import { useSimulationStore } from '@/stores/simulation'

const store = useSimulationStore()

function effectLabel(target: string, delta: number) {
  const node = store.nodeById[target]
  const name = node?.label ?? target
  const sign = delta >= 0 ? '+' : '−'
  return `${name} ${sign}${Math.abs(Math.round(delta * 100))}%`
}
</script>

<template>
  <Card class="p-4">
    <h2 class="mb-1 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
      Medications &amp; Supplements
    </h2>
    <p class="mb-4 text-xs text-muted-foreground">
      Toggle to apply influence modifiers (no pharmacokinetics).
    </p>

    <div class="space-y-2">
      <label
        v-for="med in store.model.medications"
        :key="med.id"
        class="flex cursor-pointer items-start justify-between gap-3 rounded-md border border-border/60 p-2.5 transition-colors hover:bg-accent/40"
      >
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <span class="text-sm font-medium">{{ med.label }}</span>
            <Badge variant="outline" class="capitalize">{{ med.category }}</Badge>
          </div>
          <p class="mt-0.5 text-xs text-muted-foreground">{{ med.description }}</p>
          <div class="mt-1.5 flex flex-wrap gap-1">
            <span
              v-for="eff in med.effects"
              :key="eff.target"
              class="rounded bg-secondary px-1.5 py-0.5 text-[11px] tabular-nums"
              :class="eff.delta >= 0 ? 'text-healthy' : 'text-danger'"
            >
              {{ effectLabel(eff.target, eff.delta) }}
            </span>
          </div>
        </div>
        <Switch
          :model-value="store.isMedicationActive(med.id)"
          @update:model-value="store.toggleMedication(med.id)"
        />
      </label>
    </div>
  </Card>
</template>
