import type { NodeType, Status } from './types'

export const STATUS_TEXT: Record<Status, string> = {
  green: 'text-healthy',
  yellow: 'text-warning',
  red: 'text-danger',
}

export const STATUS_BG: Record<Status, string> = {
  green: 'bg-healthy',
  yellow: 'bg-warning',
  red: 'bg-danger',
}

export const STATUS_RING: Record<Status, string> = {
  green: 'ring-healthy/40',
  yellow: 'ring-warning/40',
  red: 'ring-danger/40',
}

/** Raw HSL strings for SVG fills (where Tailwind classes don't apply). */
export const STATUS_HSL: Record<Status, string> = {
  green: 'hsl(142 70% 45%)',
  yellow: 'hsl(38 92% 55%)',
  red: 'hsl(0 84% 60%)',
}

export const TYPE_LABEL: Record<NodeType, string> = {
  gene: 'Genes',
  nutrient: 'Nutrients',
  process: 'Processes',
  neurotransmitter: 'Neurotransmitters',
  hormone: 'Hormones',
  output: 'Outcomes',
}

export const TYPE_ACCENT: Record<NodeType, string> = {
  gene: 'hsl(199 89% 60%)',
  nutrient: 'hsl(142 70% 50%)',
  process: 'hsl(38 92% 60%)',
  neurotransmitter: 'hsl(280 80% 65%)',
  hormone: 'hsl(330 80% 62%)',
  output: 'hsl(210 40% 80%)',
}
