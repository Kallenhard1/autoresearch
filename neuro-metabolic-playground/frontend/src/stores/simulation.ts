import { defineStore } from 'pinia'
import { computed, reactive, ref } from 'vue'
import rawModel from '@/data/model.json'
import type { BioModel, BioNode, SimulationResult } from '@/lib/types'
import { NEUTRAL, prepareModel, simulate } from '@/lib/engine'
import { fetchModel, pingBackend } from '@/lib/api'

export interface Scenario {
  id: string
  name: string
  description: string
  inputs?: Record<string, number>
  medications?: string[]
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'baseline',
    name: 'Balanced Baseline',
    description: 'Every input at its typical midpoint — the reference state.',
  },
  {
    id: 'slow-comt',
    name: 'Fast COMT + Low Folate',
    description:
      'Rapid dopamine breakdown with poor methylation support. Watch focus & motivation drop.',
    inputs: { COMT: 0.95, MTHFR: 0.2, Folate: 0.2, B12: 0.3 },
  },
  {
    id: 'oxidative',
    name: 'Oxidative / Low Energy',
    description:
      'Weak antioxidant defence and low iron drive oxidative stress and fatigue.',
    inputs: { SOD2: 0.15, Iron: 0.2, GSTP1: 0.25 },
  },
  {
    id: 'anxious',
    name: 'Anxious Wiring',
    description:
      'Low GABA production and high inflammation feed the anxiety/cortisol loop.',
    inputs: { GAD1: 0.15, DHA: 0.2 },
    medications: [],
  },
]

export const useSimulationStore = defineStore('simulation', () => {
  const model = ref<BioModel>(rawModel as BioModel)
  let prepared = prepareModel(model.value)

  // User-controlled state
  const inputs = reactive<Record<string, number>>({})
  const overrides = reactive<Record<string, number>>({}) // pinned derived nodes
  const medications = ref<string[]>([])
  const result = ref<SimulationResult>({
    values: {},
    status: {},
    passes: 0,
    converged: false,
    maxDelta: 0,
  })

  const backendConnected = ref(false)
  const activeScenario = ref<string>('baseline')

  function initInputs() {
    for (const n of model.value.nodes) {
      if (n.input) inputs[n.id] = n.default ?? NEUTRAL
    }
  }

  function recompute() {
    result.value = simulate(prepared, {
      values: { ...inputs, ...overrides },
      medications: medications.value,
    })
  }

  function setInput(id: string, value: number) {
    inputs[id] = value
    activeScenario.value = ''
    recompute()
  }

  function setOverride(id: string, value: number | null) {
    if (value === null) delete overrides[id]
    else overrides[id] = value
    recompute()
  }

  function toggleMedication(id: string) {
    const i = medications.value.indexOf(id)
    if (i >= 0) medications.value.splice(i, 1)
    else medications.value.push(id)
    activeScenario.value = ''
    recompute()
  }

  function isMedicationActive(id: string) {
    return medications.value.includes(id)
  }

  function applyScenario(scenario: Scenario) {
    initInputs()
    Object.keys(overrides).forEach((k) => delete overrides[k])
    if (scenario.inputs) {
      for (const [k, v] of Object.entries(scenario.inputs)) inputs[k] = v
    }
    medications.value = [...(scenario.medications ?? [])]
    activeScenario.value = scenario.id
    recompute()
  }

  function reset() {
    applyScenario(SCENARIOS[0])
  }

  // Node lookup helpers
  const nodeById = computed<Record<string, BioNode>>(() => {
    const m: Record<string, BioNode> = {}
    for (const n of model.value.nodes) m[n.id] = n
    return m
  })

  const nodesByType = computed(() => {
    const groups: Record<string, BioNode[]> = {}
    for (const n of model.value.nodes) {
      ;(groups[n.type] ??= []).push(n)
    }
    return groups
  })

  const outputs = computed(() => model.value.nodes.filter((n) => n.type === 'output'))

  function valueOf(id: string): number {
    return result.value.values[id] ?? NEUTRAL
  }

  async function tryBackend() {
    backendConnected.value = await pingBackend()
    if (backendConnected.value) {
      try {
        const fresh = await fetchModel()
        model.value = fresh
        prepared = prepareModel(fresh)
        initInputs()
        recompute()
      } catch {
        /* keep bundled model */
      }
    }
  }

  // Boot
  initInputs()
  recompute()

  return {
    model,
    inputs,
    overrides,
    medications,
    result,
    backendConnected,
    activeScenario,
    nodeById,
    nodesByType,
    outputs,
    setInput,
    setOverride,
    toggleMedication,
    isMedicationActive,
    applyScenario,
    reset,
    valueOf,
    tryBackend,
  }
})
