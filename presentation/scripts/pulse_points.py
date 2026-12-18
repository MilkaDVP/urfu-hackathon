"""Export the first test split for the correlation illustration from the actual notebook."""
import json
from pathlib import Path
import sys

here = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(here.parent / 'notebooks/heart-disease'))
from verify_final import load_study, compare
import numpy as np


def main():
    code = load_study()
    code['SEEDS'] = code['SEEDS'][:1]
    observed = []
    original = code['permutation_scores']

    def capture(forest, x, y, groups, orders):
        if len(observed) < 3:
            pulse = x[:, groups['thalach'][0]]
            copy = x[:, groups['proxy'][0]]
            observed.append((pulse.copy(), copy.copy()))
        return original(forest, x, y, groups, orders)

    code['permutation_scores'] = capture
    scores, design, _ = code['run_benchmark'](real_outcome=True)
    compare('clinical_scores', scores)
    compare('clinical_design', design)
    x = observed[0][0]
    for i, (pulse, copy) in enumerate(observed):
        np.testing.assert_array_equal(x, pulse)
        np.testing.assert_allclose(np.corrcoef(pulse, copy)[0, 1], design.observed_rho_test.iloc[i])
    # Keep only paired coordinates. No identifiers, other measurements or outcomes.
    points = np.column_stack([x]+[pair[1] for pair in observed])
    points = points[points[:,0].argsort()].round(6)
    (here/'src/data/pulsePoints.json').write_text(json.dumps(points.tolist(), separators=(',', ':'))+'\n')
    print(points.shape, points.min(axis=0), points.max(axis=0))


if __name__ == '__main__':
    main()
