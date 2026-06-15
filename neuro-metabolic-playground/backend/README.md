# Neuro-Metabolic Playground — Backend

FastAPI service that owns the canonical biological model and runs the
simulation engine.

## Run

```bash
cd backend
uv sync                 # or: pip install -e . then pip install pytest httpx
uv run uvicorn app.main:app --reload --port 8000
```

- `GET  /api/health`   — liveness probe
- `GET  /api/model`    — full model (nodes, edges, medications, meta)
- `POST /api/simulate` — `{ values, medications, max_passes?, threshold? }`
- Interactive docs at `http://localhost:8000/docs`

## Test

```bash
cd backend
uv run pytest
```

## How the engine works

Every node value is in `[0, 1]`, with `0.5` = balanced/typical. Input nodes
(genes, nutrients) are set by the user; derived nodes are computed from their
incoming edges, centered on the midpoint:

```
value(n) = clamp01( 0.5 + Σ weight(s, n) * (value(s) - 0.5) + medMod(n) )
```

The graph contains feedback loops, so the engine relaxes over multiple passes
until the largest change drops below `threshold` (or `max_passes` is reached).

> Educational systems-thinking sandbox only. Not medical advice.
