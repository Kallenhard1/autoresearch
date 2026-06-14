/**
 * Optional backend client. The playground runs entirely client-side using the
 * bundled model + engine, but if the FastAPI backend is running we surface a
 * "connected" badge and can fetch the canonical model from it.
 */
import type { BioModel } from './types'

const BASE = '/api'

export async function pingBackend(timeoutMs = 1500): Promise<boolean> {
  try {
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), timeoutMs)
    const res = await fetch(`${BASE}/health`, { signal: ctrl.signal })
    clearTimeout(t)
    return res.ok
  } catch {
    return false
  }
}

export async function fetchModel(): Promise<BioModel> {
  const res = await fetch(`${BASE}/model`)
  if (!res.ok) throw new Error(`model fetch failed: ${res.status}`)
  return res.json()
}
