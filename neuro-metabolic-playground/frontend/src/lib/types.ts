export type NodeType =
  | 'gene'
  | 'nutrient'
  | 'process'
  | 'neurotransmitter'
  | 'hormone'
  | 'output'

export type Status = 'green' | 'yellow' | 'red'

export interface BioNode {
  id: string
  type: NodeType
  label: string
  description?: string
  input?: boolean
  default?: number
  goodDirection?: 'high' | 'low'
}

export interface Edge {
  source: string
  target: string
  weight: number
}

export interface MedEffect {
  target: string
  delta: number
}

export interface Medication {
  id: string
  label: string
  category: string
  description: string
  effects: MedEffect[]
}

export interface BioModel {
  meta: {
    name: string
    version: string
    valueSemantics: string
    disclaimer: string
  }
  nodes: BioNode[]
  edges: Edge[]
  medications: Medication[]
}

export interface SimulationResult {
  values: Record<string, number>
  status: Record<string, Status>
  passes: number
  converged: boolean
  maxDelta: number
}
