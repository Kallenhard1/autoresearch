# 🧠 Neuro-Metabolic Playground (MVP)

> **SimCity for Neurobiology · Factorio for Human Metabolism · a systems-thinking sandbox.**

An interactive sandbox for exploring how genetic variants, nutrients, medications
and biological pathways ripple through the body to shape cognitive and emotional
outcomes. Move a slider and watch the *whole system* react.

It deliberately inverts the traditional health model:

```
Traditional:   Input → Diagnosis → Treatment
This system:   Genes → Enzymes → Processes → Neurotransmitters → Emergent Symptoms
```

> ⚠️ **Educational only.** The numbers are illustrative, not clinically validated.
> This is **not** medical advice, diagnosis, or treatment. The goal of the MVP is to
> test whether people can *intuitively understand biological systems through causal
> simulation* — not scientific accuracy.

---

## What it does

- **Dashboard** of emergent outcomes — Focus, Anxiety, Mood, Energy, Sleep,
  Motivation, Impulsivity — each as a live %, colour-coded green/yellow/red.
- **Input sliders** for 10 genes and 5 nutrients (`50% = typical`).
- **Medications & supplements** as toggleable influence modifiers
  (Methylphenidate, SSRI, Bupropion, L-Methylfolate, B12, Magnesium, Omega-3).
- **Interactive network graph** — draggable, clickable, colour-coded nodes; click
  any node to inspect it or *pin* a "what-if" override and watch everything
  downstream react.
- **Scenarios** — one-click presets (e.g. *Fast COMT + Low Folate*) to see the
  model tell a story.
- **Feedback loops** — e.g. `Anxiety → Cortisol → Inflammation → Methylation →
  Dopamine → Focus`. The engine relaxes the network over multiple passes until it
  stabilises.

## The model

A **weighted directed network**. Every node value is in `[0, 1]` where `0.5` is
balanced/typical. Input nodes are set by the user; derived nodes are computed:

```
value(n) = clamp01( 0.5 + Σ weight(s, n) · (value(s) − 0.5) + medModifiers(n) )
```

- **Positive weight** raises the target, **negative weight** lowers it.
- 32 nodes (genes, nutrients, processes, neurotransmitters, a hormone, outputs),
  56 weighted edges, 7 medications.
- The single source of truth is
  [`backend/app/data/model.json`](backend/app/data/model.json) (mirrored to
  `frontend/src/data/model.json` so the UI runs standalone).

## Architecture

```
neuro-metabolic-playground/
├── backend/                 FastAPI + simulation engine (source of truth)
│   ├── app/
│   │   ├── engine.py        relaxation engine (Python)
│   │   ├── main.py          /api/health, /api/model, /api/simulate
│   │   └── data/model.json  canonical biological model
│   └── tests/test_engine.py
└── frontend/                Vue 3 + TypeScript + Pinia + Tailwind (shadcn-style)
    └── src/
        ├── lib/engine.ts    faithful TS port of the engine (instant, offline)
        ├── stores/simulation.ts
        └── components/       Dashboard, ControlPanel, MedicationPanel, NetworkGraph…
```

The frontend computes locally with the bundled engine for **zero-latency** slider
feedback and works fully offline. If the FastAPI backend is running, the UI detects
it (an "API connected" badge) and pulls the canonical model from it. The Python and
TypeScript engines implement the same algorithm; the Python tests pin its behaviour.

## Run it

### Frontend (works standalone)

```bash
cd frontend
npm install
npm run dev          # http://localhost:5173
```

### Backend (optional, for the API + canonical model)

```bash
cd backend
uv sync                                   # or: pip install -e .
uv run uvicorn app.main:app --port 8000   # http://localhost:8000/docs
uv run pytest                             # run engine tests
```

The Vite dev server proxies `/api` → `http://localhost:8000`, so running both
lights up the "API connected" badge automatically.

## Tech

- **Frontend:** Vue 3, TypeScript, Pinia, Tailwind CSS (shadcn-vue-style components), Vite
- **Backend:** Python, FastAPI, Pydantic
- **Storage:** JSON files. No graph DB, no AI, no agents, no vector DB.

## Roadmap

The MVP is **Phase 1 — Manual simulation**. Planned: genetic profiles → lab values
→ lifestyle factors → scenario comparison → research-backed parameter tuning.
