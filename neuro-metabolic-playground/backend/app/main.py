"""FastAPI app exposing the neuro-metabolic model and simulation engine."""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .engine import load_model, simulate

app = FastAPI(
    title="Neuro-Metabolic Playground API",
    version="0.1.0",
    description=(
        "Educational systems-thinking sandbox. Not medical advice. "
        "Simulates how genes, nutrients, medications and pathways shape "
        "cognitive and emotional outputs."
    ),
)

# The frontend is served separately during development (Vite dev server).
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

MODEL = load_model()


class SimulationRequest(BaseModel):
    values: dict[str, float] = Field(
        default_factory=dict,
        description="Pinned node values in [0,1] (input sliders + overrides).",
    )
    medications: list[str] = Field(
        default_factory=list, description="Active medication ids."
    )
    max_passes: int = Field(default=50, ge=1, le=500)
    threshold: float = Field(default=1e-4, gt=0)


class SimulationResponse(BaseModel):
    values: dict[str, float]
    status: dict[str, str]
    passes: int
    converged: bool
    max_delta: float


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/model")
def get_model() -> dict:
    """Return the full biological model: nodes, edges, medications, meta."""
    return MODEL.raw


@app.post("/api/simulate", response_model=SimulationResponse)
def post_simulate(req: SimulationRequest) -> SimulationResponse:
    result = simulate(
        MODEL,
        values=req.values,
        medications=req.medications,
        max_passes=req.max_passes,
        threshold=req.threshold,
    )
    return SimulationResponse(
        values=result.values,
        status=result.status,
        passes=result.passes,
        converged=result.converged,
        max_delta=result.max_delta,
    )
