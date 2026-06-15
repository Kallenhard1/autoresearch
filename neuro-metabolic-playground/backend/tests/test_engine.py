"""Tests for the simulation engine.

Run with:  uv run pytest   (from the backend/ directory)
"""

import math

from app.engine import NEUTRAL, clamp01, load_model, simulate, status_for

MODEL = load_model()


def test_model_integrity():
    # Every edge endpoint references a real node (Model.from_dict enforces it).
    assert len(MODEL.nodes) == 32
    assert len(MODEL.edges) > 40
    assert len(MODEL.medications) == 7


def test_neutral_inputs_give_balanced_network():
    # With every input at the neutral midpoint, all derived nodes settle at 0.5.
    result = simulate(MODEL)
    assert result.converged
    for nid, val in result.values.items():
        assert math.isclose(val, NEUTRAL, abs_tol=1e-3), f"{nid} = {val}"


def test_high_comt_lowers_dopamine():
    # COMT degrades dopamine: a negative edge weight (-0.7) should pull it down.
    base = simulate(MODEL).values["Dopamine"]
    high = simulate(MODEL, values={"COMT": 1.0}).values["Dopamine"]
    assert high < base


def test_methylphenidate_raises_dopamine_and_focus():
    base = simulate(MODEL)
    med = simulate(MODEL, medications=["methylphenidate"])
    assert med.values["Dopamine"] > base.values["Dopamine"]
    assert med.values["Focus"] > base.values["Focus"]


def test_feedback_loop_converges():
    # Drive the anxiety/cortisol positive-feedback loop hard; it must still settle.
    result = simulate(MODEL, values={"Cortisol": 0.9}, max_passes=200)
    assert result.converged
    assert 0.0 <= result.values["Anxiety"] <= 1.0


def test_values_stay_in_range():
    result = simulate(
        MODEL,
        values={"COMT": 1.0, "MAOA": 1.0, "Inflammation": 1.0, "Cortisol": 1.0},
    )
    for val in result.values.values():
        assert 0.0 <= val <= 1.0


def test_status_thresholds():
    focus = {"type": "output", "goodDirection": "high"}
    anxiety = {"type": "output", "goodDirection": "low"}
    gene = {"type": "gene"}
    assert status_for(focus, 0.8) == "green"
    assert status_for(focus, 0.2) == "red"
    assert status_for(anxiety, 0.2) == "green"
    assert status_for(anxiety, 0.8) == "red"
    assert status_for(gene, 0.5) == "green"
    assert status_for(gene, 0.95) == "red"


def test_clamp():
    assert clamp01(-1) == 0.0
    assert clamp01(2) == 1.0
    assert clamp01(0.3) == 0.3
