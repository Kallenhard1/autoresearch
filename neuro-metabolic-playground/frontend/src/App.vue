<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Activity, RotateCcw, Github } from 'lucide-vue-next'
import Dashboard from './components/Dashboard.vue'
import ControlPanel from './components/ControlPanel.vue'
import MedicationPanel from './components/MedicationPanel.vue'
import NetworkGraph from './components/NetworkGraph.vue'
import ScenarioBar from './components/ScenarioBar.vue'
import Button from './components/ui/Button.vue'
import Badge from './components/ui/Badge.vue'
import { useSimulationStore } from './stores/simulation'

const store = useSimulationStore()
const tab = ref<'network' | 'about'>('network')

onMounted(() => {
  store.tryBackend()
})
</script>

<template>
  <div class="lab-bg min-h-screen">
    <!-- Header -->
    <header class="border-b border-border/70 backdrop-blur">
      <div class="mx-auto flex max-w-[1500px] flex-wrap items-center gap-3 px-4 py-3">
        <div class="flex items-center gap-2">
          <div
            class="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/15 text-primary"
          >
            <Activity class="h-5 w-5" />
          </div>
          <div>
            <h1 class="text-lg font-semibold leading-tight">
              Neuro-Metabolic Playground
            </h1>
            <p class="text-xs text-muted-foreground">
              A systems-thinking sandbox · genes → pathways → mind
            </p>
          </div>
        </div>

        <div class="ml-auto flex items-center gap-2">
          <Badge
            variant="outline"
            :class="store.backendConnected ? 'text-healthy' : 'text-muted-foreground'"
          >
            <span
              class="mr-1.5 h-1.5 w-1.5 rounded-full"
              :class="store.backendConnected ? 'bg-healthy' : 'bg-muted-foreground'"
            />
            {{ store.backendConnected ? 'API connected' : 'local engine' }}
          </Badge>
          <Button size="sm" variant="outline" @click="store.reset()">
            <RotateCcw class="h-3.5 w-3.5" /> Reset
          </Button>
        </div>
      </div>
    </header>

    <!-- Disclaimer -->
    <div class="border-b border-amber-500/20 bg-amber-500/5">
      <div class="mx-auto max-w-[1500px] px-4 py-1.5 text-[11px] text-amber-300/80">
        ⚠️ Educational systems-thinking model only — illustrative, not clinically
        validated. Not medical advice, diagnosis, or treatment.
      </div>
    </div>

    <main class="mx-auto max-w-[1500px] space-y-5 px-4 py-5">
      <ScenarioBar />

      <Dashboard />

      <div class="grid gap-5 lg:grid-cols-[340px_1fr]">
        <!-- Controls -->
        <div class="space-y-5">
          <ControlPanel />
          <MedicationPanel />
        </div>

        <!-- Secondary view -->
        <div class="space-y-3">
          <div class="flex items-center gap-2">
            <Button
              size="sm"
              :variant="tab === 'network' ? 'default' : 'ghost'"
              @click="tab = 'network'"
            >
              Network
            </Button>
            <Button
              size="sm"
              :variant="tab === 'about' ? 'default' : 'ghost'"
              @click="tab = 'about'"
            >
              How it works
            </Button>
            <div class="ml-auto flex items-center gap-3 text-[11px] text-muted-foreground">
              <span class="flex items-center gap-1">
                <span class="h-2 w-2 rounded-full bg-healthy" /> healthy
              </span>
              <span class="flex items-center gap-1">
                <span class="h-2 w-2 rounded-full bg-warning" /> warning
              </span>
              <span class="flex items-center gap-1">
                <span class="h-2 w-2 rounded-full bg-danger" /> imbalanced
              </span>
            </div>
          </div>

          <NetworkGraph v-show="tab === 'network'" />

          <div
            v-if="tab === 'about'"
            class="space-y-4 rounded-lg border border-border bg-card p-5 text-sm leading-relaxed text-muted-foreground"
          >
            <p>
              This is a <strong class="text-foreground">weighted directed network</strong>.
              Each node holds a value from 0–100% where
              <strong class="text-foreground">50% is balanced</strong>. Genes and nutrients
              are inputs you control; everything else is computed.
            </p>
            <p>
              A derived node is the sum of its incoming influences, centered on the
              midpoint:
              <code class="rounded bg-secondary px-1 py-0.5 text-xs text-foreground">
                value = 0.5 + Σ weight × (source − 0.5) + meds
              </code>
            </p>
            <p>
              Positive edges (green) raise their target; negative edges (red) lower it.
              Because the graph has <strong class="text-foreground">feedback loops</strong>
              (anxiety → cortisol → inflammation → methylation → dopamine → focus), the
              engine recalculates in passes until values stabilise — currently
              <strong class="text-foreground">{{ store.result.passes }}</strong> passes.
            </p>
            <p>
              Try it: open <em>Fast COMT + Low Folate</em>, watch Focus &amp; Motivation
              fall, then toggle <em>Methylphenidate</em> or <em>L-Methylfolate</em> and see
              them recover. Click a network node to inspect or pin it.
            </p>
            <a
              href="https://claude.com/claude-code"
              class="inline-flex items-center gap-1.5 text-primary hover:underline"
            >
              <Github class="h-3.5 w-3.5" /> Built as an MVP systems sandbox
            </a>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>
