"""Neuro-metabolic simulation engine.

The model is a weighted directed network. Every node holds a value in [0, 1]
where 0.5 means "typical / balanced". Input nodes (genes, nutrients) are driven
directly by the user. Derived nodes (processes, neurotransmitters, hormones,
outputs) are computed from their incoming edges, centered on 0.5:

    value(n) = clamp01( 0.5 + Σ weight(s, n) * (value(s) - 0.5) + medMod(n) )

Because the graph contains feedback loops (e.g. Anxiety -> Cortisol ->
Inflammation -> Methylation -> Dopamine -> Focus), the engine relaxes the
network over multiple passes until the largest change between passes drops
below a threshold (or a pass cap is hit).
"""

from __future__ import annotations

import json
from dataclasses import dataclass, field
from pathlib import Path
from typing import Iterable

DATA_PATH = Path(__file__).parent / "data" / "model.json"

DEFAULT_MAX_PASSES = 50
DEFAULT_THRESHOLD = 1e-4
NEUTRAL = 0.5


def clamp01(x: float) -> float:
    if x < 0.0:
        return 0.0
    if x > 1.0:
        return 1.0
    return x


@dataclass
class Model:
    raw: dict
    nodes: list[dict]
    edges: list[dict]
    medications: list[dict]
    node_ids: set[str] = field(default_factory=set)
    incoming: dict[str, list[dict]] = field(default_factory=dict)
    input_ids: set[str] = field(default_factory=set)
    defaults: dict[str, float] = field(default_factory=dict)
    med_by_id: dict[str, dict] = field(default_factory=dict)

    @classmethod
    def from_dict(cls, raw: dict) -> "Model":
        nodes = raw["nodes"]
        edges = raw["edges"]
        meds = raw.get("medications", [])
        m = cls(raw=raw, nodes=nodes, edges=edges, medications=meds)
        m.node_ids = {n["id"] for n in nodes}
        m.incoming = {n["id"]: [] for n in nodes}
        for e in edges:
            if e["target"] not in m.incoming:
                raise ValueError(f"edge target {e['target']!r} is not a node")
            if e["source"] not in m.node_ids:
                raise ValueError(f"edge source {e['source']!r} is not a node")
            m.incoming[e["target"]].append(e)
        for n in nodes:
            if n.get("input"):
                m.input_ids.add(n["id"])
            m.defaults[n["id"]] = float(n.get("default", NEUTRAL))
        m.med_by_id = {med["id"]: med for med in meds}
        return m


def load_model(path: Path | str = DATA_PATH) -> Model:
    with open(path, "r", encoding="utf-8") as fh:
        return Model.from_dict(json.load(fh))


@dataclass
class SimulationResult:
    values: dict[str, float]
    status: dict[str, str]
    passes: int
    converged: bool
    max_delta: float


def _med_modifiers(model: Model, medications: Iterable[str]) -> dict[str, float]:
    mods: dict[str, float] = {}
    for med_id in medications:
        med = model.med_by_id.get(med_id)
        if med is None:
            continue
        for effect in med["effects"]:
            mods[effect["target"]] = mods.get(effect["target"], 0.0) + float(effect["delta"])
    return mods


def status_for(node: dict, value: float) -> str:
    """Map a node value to a traffic-light health status.

    Outputs are judged by whether they move in their "good direction".
    Everything else is judged by closeness to the balanced midpoint (0.5),
    since both deficiency and excess are problematic for biology.
    """
    if node.get("type") == "output":
        good = node.get("goodDirection", "high")
        v = value if good == "high" else 1.0 - value
        if v >= 0.6:
            return "green"
        if v >= 0.4:
            return "yellow"
        return "red"
    deviation = abs(value - NEUTRAL)
    if deviation <= 0.15:
        return "green"
    if deviation <= 0.30:
        return "yellow"
    return "red"


def simulate(
    model: Model,
    values: dict[str, float] | None = None,
    medications: Iterable[str] | None = None,
    max_passes: int = DEFAULT_MAX_PASSES,
    threshold: float = DEFAULT_THRESHOLD,
) -> SimulationResult:
    """Relax the network to a steady state.

    ``values`` pins nodes to a fixed level (input sliders and any user
    overrides). Genes/nutrients fall back to their model default when not
    supplied. ``medications`` is a list of active medication ids whose effects
    are added on top of every affected node each pass.
    """
    values = values or {}
    medications = list(medications or [])
    mods = _med_modifiers(model, medications)

    # Nodes the user (or model defaults) fix in place.
    fixed: dict[str, float] = {}
    for nid in model.input_ids:
        fixed[nid] = model.defaults[nid]
    for nid, v in values.items():
        if nid in model.node_ids:
            fixed[nid] = float(v)

    current: dict[str, float] = {}
    for n in model.nodes:
        nid = n["id"]
        if nid in fixed:
            current[nid] = clamp01(fixed[nid] + mods.get(nid, 0.0))
        else:
            current[nid] = NEUTRAL

    derived = [n["id"] for n in model.nodes if n["id"] not in fixed]

    passes = 0
    max_delta = 0.0
    converged = False
    for passes in range(1, max_passes + 1):
        max_delta = 0.0
        nxt = dict(current)
        for nid in derived:
            incoming = 0.0
            for e in model.incoming[nid]:
                incoming += e["weight"] * (current[e["source"]] - NEUTRAL)
            new_val = clamp01(NEUTRAL + incoming + mods.get(nid, 0.0))
            max_delta = max(max_delta, abs(new_val - current[nid]))
            nxt[nid] = new_val
        current = nxt
        if max_delta < threshold:
            converged = True
            break

    by_id = {n["id"]: n for n in model.nodes}
    statuses = {nid: status_for(by_id[nid], val) for nid, val in current.items()}
    return SimulationResult(
        values=current,
        status=statuses,
        passes=passes,
        converged=converged,
        max_delta=max_delta,
    )
