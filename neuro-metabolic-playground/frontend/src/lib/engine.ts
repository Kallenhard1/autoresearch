/**
 * Client-side simulation engine — a faithful port of the Python engine
 * (backend/app/engine.py). Running it locally gives instant slider feedback
 * with zero network latency, and lets the playground work fully offline.
 *
 * Every node value is in [0, 1] where 0.5 = balanced/typical.
 *   value(n) = clamp01( 0.5 + Σ weight(s,n) * (value(s) - 0.5) + medMod(n) )
 * The network is relaxed over multiple passes to resolve feedback loops.
 */
import type { BioModel, BioNode, SimulationResult, Status } from './types'

export const NEUTRAL = 0.5
const DEFAULT_MAX_PASSES = 50
const DEFAULT_THRESHOLD = 1e-4

export function clamp01(x: number): number {
  if (x < 0) return 0
  if (x > 1) return 1
  return x
}

export function statusFor(node: BioNode, value: number): Status {
  if (node.type === 'output') {
    const good = node.goodDirection ?? 'high'
    const v = good === 'high' ? value : 1 - value
    if (v >= 0.6) return 'green'
    if (v >= 0.4) return 'yellow'
    return 'red'
  }
  const deviation = Math.abs(value - NEUTRAL)
  if (deviation <= 0.15) return 'green'
  if (deviation <= 0.3) return 'yellow'
  return 'red'
}

interface PreparedModel {
  nodes: BioNode[]
  nodeIds: Set<string>
  incoming: Record<string, { source: string; weight: number }[]>
  inputIds: Set<string>
  defaults: Record<string, number>
  medById: Record<string, BioModel['medications'][number]>
  byId: Record<string, BioNode>
}

/** Pre-index a model once; reuse across many simulate() calls. */
export function prepareModel(model: BioModel): PreparedModel {
  const nodeIds = new Set(model.nodes.map((n) => n.id))
  const incoming: PreparedModel['incoming'] = {}
  const inputIds = new Set<string>()
  const defaults: Record<string, number> = {}
  const byId: Record<string, BioNode> = {}
  for (const n of model.nodes) {
    incoming[n.id] = []
    byId[n.id] = n
    if (n.input) inputIds.add(n.id)
    defaults[n.id] = n.default ?? NEUTRAL
  }
  for (const e of model.edges) {
    incoming[e.target].push({ source: e.source, weight: e.weight })
  }
  const medById: PreparedModel['medById'] = {}
  for (const m of model.medications) medById[m.id] = m
  return { nodes: model.nodes, nodeIds, incoming, inputIds, defaults, medById, byId }
}

export interface SimulateOptions {
  values?: Record<string, number>
  medications?: string[]
  maxPasses?: number
  threshold?: number
}

export function simulate(prepared: PreparedModel, opts: SimulateOptions = {}): SimulationResult {
  const values = opts.values ?? {}
  const medications = opts.medications ?? []
  const maxPasses = opts.maxPasses ?? DEFAULT_MAX_PASSES
  const threshold = opts.threshold ?? DEFAULT_THRESHOLD

  // Aggregate medication modifiers per target.
  const mods: Record<string, number> = {}
  for (const medId of medications) {
    const med = prepared.medById[medId]
    if (!med) continue
    for (const eff of med.effects) {
      mods[eff.target] = (mods[eff.target] ?? 0) + eff.delta
    }
  }

  // Fixed (pinned) nodes: inputs default + any user-supplied values/overrides.
  const fixed: Record<string, number> = {}
  for (const id of prepared.inputIds) fixed[id] = prepared.defaults[id]
  for (const [id, v] of Object.entries(values)) {
    if (prepared.nodeIds.has(id)) fixed[id] = v
  }

  const current: Record<string, number> = {}
  for (const n of prepared.nodes) {
    current[n.id] = n.id in fixed ? clamp01(fixed[n.id] + (mods[n.id] ?? 0)) : NEUTRAL
  }

  const derived = prepared.nodes.filter((n) => !(n.id in fixed)).map((n) => n.id)

  let passes = 0
  let maxDelta = 0
  let converged = false
  for (passes = 1; passes <= maxPasses; passes++) {
    maxDelta = 0
    const next = { ...current }
    for (const id of derived) {
      let incoming = 0
      for (const e of prepared.incoming[id]) {
        incoming += e.weight * (current[e.source] - NEUTRAL)
      }
      const newVal = clamp01(NEUTRAL + incoming + (mods[id] ?? 0))
      maxDelta = Math.max(maxDelta, Math.abs(newVal - current[id]))
      next[id] = newVal
    }
    Object.assign(current, next)
    if (maxDelta < threshold) {
      converged = true
      break
    }
  }

  const status: Record<string, Status> = {}
  for (const [id, val] of Object.entries(current)) {
    status[id] = statusFor(prepared.byId[id], val)
  }

  return { values: current, status, passes, converged, maxDelta }
}
