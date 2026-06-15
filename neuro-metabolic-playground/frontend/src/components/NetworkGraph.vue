<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useSimulationStore } from '@/stores/simulation'
import type { BioNode, NodeType } from '@/lib/types'
import { STATUS_HSL, TYPE_ACCENT, TYPE_LABEL } from '@/lib/status'
import { pct } from '@/lib/utils'

const store = useSimulationStore()

const WIDTH = 1040
const HEIGHT = 660
const R = 23

// Causal columns, left → right.
const COLUMNS: NodeType[][] = [
  ['gene'],
  ['nutrient'],
  ['process'],
  ['neurotransmitter', 'hormone'],
  ['output'],
]

interface Pos {
  x: number
  y: number
}
const positions = reactive<Record<string, Pos>>({})

function layout() {
  const colCount = COLUMNS.length
  const colGap = WIDTH / colCount
  COLUMNS.forEach((types, ci) => {
    const nodes = store.model.nodes.filter((n) => types.includes(n.type))
    const rowGap = HEIGHT / (nodes.length + 1)
    nodes.forEach((n, ri) => {
      if (!positions[n.id]) {
        positions[n.id] = {
          x: colGap * (ci + 0.5),
          y: rowGap * (ri + 1),
        }
      }
    })
  })
}
layout()

const nodes = computed(() => store.model.nodes)
const edges = computed(() => store.model.edges)

function edgePath(sourceId: string, targetId: string) {
  const s = positions[sourceId]
  const t = positions[targetId]
  if (!s || !t) return ''
  const mx = (s.x + t.x) / 2
  return `M ${s.x} ${s.y} C ${mx} ${s.y}, ${mx} ${t.y}, ${t.x} ${t.y}`
}

function edgeColor(weight: number) {
  return weight >= 0 ? 'hsl(142 60% 50%)' : 'hsl(0 70% 58%)'
}

// ---- Dragging ----------------------------------------------------------
const svgRef = ref<SVGSVGElement | null>(null)
let dragId: string | null = null
let moved = false

function toSvg(e: PointerEvent): Pos {
  const svg = svgRef.value!
  const rect = svg.getBoundingClientRect()
  return {
    x: ((e.clientX - rect.left) / rect.width) * WIDTH,
    y: ((e.clientY - rect.top) / rect.height) * HEIGHT,
  }
}

function onDown(id: string, e: PointerEvent) {
  dragId = id
  moved = false
  ;(e.target as Element).setPointerCapture?.(e.pointerId)
}
function onMove(e: PointerEvent) {
  if (!dragId) return
  moved = true
  const p = toSvg(e)
  positions[dragId] = {
    x: Math.max(R, Math.min(WIDTH - R, p.x)),
    y: Math.max(R, Math.min(HEIGHT - R, p.y)),
  }
}
function onUp(id: string) {
  if (dragId === id && !moved) selectNode(id)
  dragId = null
}

// ---- Selection / override ---------------------------------------------
const selectedId = ref<string | null>(null)
const selected = computed<BioNode | null>(() =>
  selectedId.value ? store.nodeById[selectedId.value] : null,
)
function selectNode(id: string) {
  selectedId.value = selectedId.value === id ? null : id
}

const isPinned = computed(
  () => selectedId.value != null && selectedId.value in store.overrides,
)
function overrideValue(): number {
  if (!selectedId.value) return 0.5
  return store.overrides[selectedId.value] ?? store.valueOf(selectedId.value)
}
function onOverride(e: Event) {
  if (!selectedId.value) return
  store.setOverride(selectedId.value, Number((e.target as HTMLInputElement).value) / 100)
}
function togglePin() {
  if (!selectedId.value) return
  if (isPinned.value) store.setOverride(selectedId.value, null)
  else store.setOverride(selectedId.value, store.valueOf(selectedId.value))
}

function nodeFill(id: string) {
  const status = store.result.status[id] ?? 'yellow'
  return STATUS_HSL[status]
}
</script>

<template>
  <div class="grid gap-4 lg:grid-cols-[1fr_280px]">
    <div class="rounded-lg border border-border bg-card p-2">
      <svg
        ref="svgRef"
        :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
        class="h-auto w-full touch-none select-none"
        @pointermove="onMove"
        @pointerup="onUp('')"
        @pointerleave="dragId = null"
      >
        <!-- column headers -->
        <text
          v-for="(types, ci) in COLUMNS"
          :key="'h' + ci"
          :x="(WIDTH / COLUMNS.length) * (ci + 0.5)"
          y="18"
          text-anchor="middle"
          class="fill-muted-foreground text-[13px] uppercase"
          style="font-size: 13px; letter-spacing: 0.05em"
        >
          {{ TYPE_LABEL[types[0]] }}
        </text>

        <!-- edges -->
        <g>
          <path
            v-for="(e, i) in edges"
            :key="'e' + i"
            :d="edgePath(e.source, e.target)"
            fill="none"
            :stroke="edgeColor(e.weight)"
            :stroke-width="0.8 + Math.abs(e.weight) * 3"
            :opacity="
              selectedId &&
              e.source !== selectedId &&
              e.target !== selectedId
                ? 0.06
                : 0.12 + Math.abs(e.weight) * 0.5
            "
          />
        </g>

        <!-- nodes -->
        <g
          v-for="n in nodes"
          :key="n.id"
          :transform="`translate(${positions[n.id]?.x ?? 0}, ${positions[n.id]?.y ?? 0})`"
          class="cursor-pointer"
          @pointerdown="onDown(n.id, $event)"
          @pointerup="onUp(n.id)"
        >
          <circle
            :r="R"
            :fill="nodeFill(n.id)"
            :fill-opacity="0.22"
            :stroke="n.id === selectedId ? '#fff' : TYPE_ACCENT[n.type]"
            :stroke-width="n.id === selectedId ? 3 : 1.5"
          />
          <circle
            v-if="n.id in store.overrides"
            :r="R + 4"
            fill="none"
            stroke="#fff"
            stroke-width="1"
            stroke-dasharray="3 3"
            opacity="0.7"
          />
          <text
            text-anchor="middle"
            dy="-2"
            class="fill-foreground"
            style="font-size: 11px; font-weight: 600"
          >
            {{ n.label.length > 9 ? n.label.slice(0, 8) + '…' : n.label }}
          </text>
          <text
            text-anchor="middle"
            dy="11"
            :fill="nodeFill(n.id)"
            style="font-size: 11px; font-weight: 700"
          >
            {{ pct(store.valueOf(n.id)) }}
          </text>
        </g>
      </svg>
    </div>

    <!-- detail / override panel -->
    <div class="rounded-lg border border-border bg-card p-4">
      <template v-if="selected">
        <div class="flex items-center gap-2">
          <span
            class="h-2.5 w-2.5 rounded-full"
            :style="{ background: nodeFill(selected.id) }"
          />
          <h3 class="text-base font-semibold">{{ selected.label }}</h3>
        </div>
        <div class="mt-0.5 text-xs capitalize text-muted-foreground">
          {{ selected.type }}
        </div>
        <p class="mt-3 text-sm text-muted-foreground">{{ selected.description }}</p>

        <div class="mt-4 flex items-baseline justify-between">
          <span class="text-xs uppercase text-muted-foreground">Current</span>
          <span
            class="text-2xl font-semibold tabular-nums"
            :style="{ color: nodeFill(selected.id) }"
          >
            {{ pct(store.valueOf(selected.id)) }}
          </span>
        </div>

        <div class="mt-4 border-t border-border pt-3">
          <div class="mb-2 flex items-center justify-between">
            <span class="text-xs font-medium">Pin (what-if override)</span>
            <button
              class="text-xs text-primary hover:underline"
              @click="togglePin"
            >
              {{ isPinned ? 'Release' : 'Pin' }}
            </button>
          </div>
          <input
            v-if="isPinned"
            type="range"
            min="0"
            max="100"
            :value="Math.round(overrideValue() * 100)"
            class="w-full"
            @input="onOverride"
          />
          <p v-else class="text-[11px] text-muted-foreground">
            Pin this node to force a value and watch everything downstream react.
          </p>
        </div>
      </template>
      <div v-else class="flex h-full flex-col items-center justify-center text-center">
        <p class="text-sm text-muted-foreground">
          Click any node to inspect it.<br />Drag to rearrange.
        </p>
      </div>
    </div>
  </div>
</template>
