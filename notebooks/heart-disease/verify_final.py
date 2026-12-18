"""Reproduce the two four-centre series from the team notebook without overwriting results."""
from pathlib import Path
import argparse
import json
import os

ROOT = Path(__file__).resolve().parent
os.chdir(ROOT)
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
import numpy as np
import pandas as pd


def load_study():
    cells = json.loads((ROOT / "heart_disease_importance_baseline.ipynb").read_text(encoding="utf-8"))["cells"]
    scope = {"__name__": "study"}
    # Imports, data preparation, forest, estimation and the hand-calculated tree test.
    for index, prefix in [(1, "import os"), (2, "SITES"), (3, "SAMPLE_NAMES"), (5, "class Tree"), (17, "# Ручной контроль")]:
        cell = cells[index]
        source = "".join(cell["source"])
        if cell["cell_type"] != "code" or not source.lstrip().startswith(prefix):
            raise ValueError(f"Check notebook cell {index} before running")
        exec(compile(source, f"notebook cell {index}", "exec"), scope)
    return scope


def compare(name, actual):
    expected = pd.read_csv(ROOT / "results" / (name + ".csv"))
    expected = expected[expected.seed.isin(actual.seed.unique())].reset_index(drop=True)
    pd.testing.assert_frame_equal(actual.reset_index(drop=True), expected, atol=1e-8, rtol=1e-7, check_dtype=False)
    print(f"{name}: {len(actual)} rows match")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--first", action="store_true", help="Run the first split only")
    parser.add_argument("--control", action="store_true", help="Also verify the simulated outcome")
    args = parser.parse_args()
    study = load_study()
    if args.first:
        study["SEEDS"] = study["SEEDS"][:1]
    scores, design, baseline = study["run_benchmark"](real_outcome=True)
    compare("clinical_scores", scores)
    compare("clinical_design", design)
    compare("clinical_baseline", baseline)
    effects = study["estimate_effects"](scores, "thalach")
    compare("clinical_effects", effects)
    ranks = scores[(scores.method == "MDI") & (scores.K == "continuous")].pivot(
        index=["seed", "rho"], columns="feature", values="rank")
    over = (ranks.noise < ranks.trestbps).sum()
    high = design[design.rho == .95]
    factor = high.pi_group.mean() / high.pi_signal.mean()
    print(f"MDI, continuous noise ahead of pressure: {over}/{len(ranks)}")
    print(f"PI, pair / pulse at rho=0.95: {factor:.3f}")
    if not args.first:
        assert over == 14 and len(ranks) == 18
        assert (high.pi_group > high[["pi_signal", "pi_proxy"]].max(axis=1)).all()
        assert 3.97 < factor < 3.99
        for method, expected in [("Permutation", 5), ("MDI", 2), ("MDI-OOB", 3)]:
            e = effects[effects.method == method]
            assert ((e.dRho.abs() - e.dK.abs()) > 1e-12).sum() == expected
    if args.control:
        scores, design, _ = study["run_benchmark"]()
        compare("controlled_scores", scores)
        compare("controlled_design", design)
        compare("controlled_effects", study["estimate_effects"](scores))


if __name__ == "__main__":
    main()
