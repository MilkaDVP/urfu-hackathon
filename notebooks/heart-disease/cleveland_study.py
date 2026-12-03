"""Парный факторный опыт на Cleveland. Запуск из каталога ноутбука."""
from argparse import ArgumentParser
from pathlib import Path
from concurrent.futures import ProcessPoolExecutor

import numpy as np
import pandas as pd
from scipy.stats import rankdata
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split

DATA = Path(__file__).parent / 'datasets/original_by_center/cleveland.csv'
LEVELS = (2, 8, 64)
CORRELATIONS = (0., .5, .9)
CATEGORICAL = {'sex', 'cp', 'fbs', 'restecg', 'exang', 'slope', 'thal'}
METHODS = ('MDI', 'PI', 'MDI-OOB')


def auc(y, predictions):
    ranks = rankdata(predictions, axis=-1)
    positives = int(y.sum())
    return (ranks[..., y == 1].sum(axis=-1) - positives * (positives + 1) / 2) / (positives * (len(y) - positives))


def path_scores(tree, x, y):
    """Eq. 14: changes in the true class probability along each OOB path."""
    s = tree.tree_
    p = s.value[:, 0, 1] / s.value[:, 0].sum(axis=1)
    parents = np.zeros(len(p), dtype=int)
    branches = s.children_left >= 0
    parents[s.children_left[branches]] = parents[s.children_right[branches]] = np.flatnonzero(branches)
    signed_visits = np.asarray(tree.decision_path(x).T @ (2 * y.astype(float) - 1))
    increments = (p[1:] - p[parents[1:]]) * signed_visits[1:] / len(y)
    return np.bincount(s.feature[parents[1:]], weights=increments, minlength=x.shape[1])


def check_oob():
    from sklearn.tree import DecisionTreeClassifier
    x = np.column_stack(([0] * 4 + [1] * 4, np.zeros(8)))
    y = np.array([1, 1, 1, 0, 1, 0, 0, 0])
    tree = DecisionTreeClassifier(max_depth=1, random_state=1).fit(x, y)
    for label, expected in [(1, .25), (0, -.25)]:
        np.testing.assert_allclose(path_scores(tree, x[:1], np.array([label])), [expected, 0])


def prepare(frame, train):
    arrays, groups = [], {}
    for name in frame:
        series = frame[name]
        ref = series.iloc[train]
        if name in CATEGORICAL:
            values = series.fillna(ref.mode().iloc[0]).to_numpy()
            block = (values[:, None] == np.unique(values[train])).astype(float)
        else:
            block = series.fillna(ref.median()).to_numpy()[:, None]
        start = sum(a.shape[1] for a in arrays)
        groups[name] = np.arange(start, start + block.shape[1])
        arrays.append(block)
    return np.column_stack(arrays), groups


def one_repeat(task):
    outcome, repeat = task
    raw = pd.read_csv(DATA, na_values='?')
    assert raw.shape == (303, 14) and not raw.duplicated().any()
    num = raw.pop('num')
    assert set(num) == set(range(5)) and raw.thalach.notna().all()
    z = (raw.thalach.to_numpy() - 150) / 25
    simulated = np.random.default_rng(20261205).random(len(raw)) < 1 / (1 + np.exp(1.2 * z))
    y = (num.gt(0).to_numpy() if outcome == 'diagnosis' else simulated).astype(int)
    seeds = np.random.SeedSequence([1205, repeat]).generate_state(5)
    train, test = train_test_split(np.arange(len(y)), test_size=.30, stratify=y, random_state=int(seeds[0]))
    base, groups = prepare(raw, train)
    model = RandomForestClassifier(n_estimators=300, random_state=int(seeds[3]), n_jobs=1)
    model.fit(base[train], y[train])
    baseline_auc = auc(y[test], model.predict_proba(base[test])[:, 1])
    # Null control uses an independently shuffled label and a new fit.
    null_y = np.random.default_rng([1206, repeat]).permutation(y)
    model.fit(base[train], null_y[train])
    null_auc = auc(null_y[test], model.predict_proba(base[test])[:, 1])
    noise_u = np.random.default_rng(seeds[1]).random(len(y))
    proxy_error = np.random.default_rng(seeds[2]).normal(size=len(y))
    rng = np.random.default_rng(seeds[4])
    orders = np.array([rng.permutation(len(test)) for _ in range(20)])
    anchor = raw.thalach.to_numpy()
    standardized = (anchor - anchor[train].mean()) / anchor[train].std()
    p = base.shape[1]
    groups.update(copy=np.array([p]), noise=np.array([p + 1]))
    perm_groups = dict(groups, pair=np.r_[groups['thalach'], groups['copy']])
    rows = []
    for k in LEVELS:
        bounds = np.quantile(noise_u[train], np.arange(1, k) / k)
        noise = np.searchsorted(bounds, noise_u)
        assert np.unique(noise[train]).size == k
        for rho in CORRELATIONS:
            copy = rho * standardized + np.sqrt(1 - rho**2) * proxy_error
            x = np.column_stack([base, copy, noise])
            xt, xv = x[train], x[test]
            model.fit(xt, y[train])
            prediction_auc = auc(y[test], model.predict_proba(xv)[:, 1])
            oob = []
            for tree, bag in zip(model.estimators_, model.estimators_samples_):
                outside = np.flatnonzero(np.bincount(bag, minlength=len(train)) == 0)
                oob.append(path_scores(tree, xt[outside], y[train][outside]))
            importances = {'MDI': model.feature_importances_, 'MDI-OOB': np.mean(oob, axis=0)}
            pi = {}
            for name, columns in perm_groups.items():
                batch = np.broadcast_to(xv, (len(orders), *xv.shape)).copy()
                batch[:, :, columns] = xv[:, columns][orders]
                pred = model.predict_proba(batch.reshape(-1, x.shape[1]))[:, 1].reshape(orders.shape)
                pi[name] = prediction_auc - auc(y[test], pred).mean()
            for method in METHODS:
                scores = np.array([pi[name] if method == 'PI' else importances[method][cols].sum()
                                   for name, cols in groups.items()])
                for name, score, rank in zip(groups, scores, rankdata(-scores)):
                    rows.append((outcome, repeat, k, rho, method, name, score, rank, prediction_auc,
                                 np.unique(noise[test]).size, np.corrcoef(anchor[train], copy[train])[0, 1],
                                 np.corrcoef(anchor[test], copy[test])[0, 1], np.corrcoef(noise[train], y[train])[0, 1],
                                 baseline_auc, null_auc, pi['pair']))
    return pd.DataFrame(rows, columns='outcome repeat K rho method feature score rank auc K_test rho_train rho_test noise_y_train baseline_auc null_auc pi_pair'.split())


def contrasts(scores):
    anchor = scores[scores.feature == 'thalach']
    ranks = anchor.pivot(index=['outcome', 'repeat', 'method'], columns=['K', 'rho'], values='rank')
    effects = pd.DataFrame(index=ranks.index)
    effects['dK'] = sum(ranks[64, r] - ranks[2, r] for r in CORRELATIONS) / 3
    effects['dRho'] = sum(ranks[k, .9] - ranks[k, 0.] for k in LEVELS) / 3
    effects['interaction'] = ranks[64, .9] - ranks[2, .9] - ranks[64, 0.] + ranks[2, 0.]
    d = (effects.dK.xs('MDI', level='method') - effects.dRho.xs('PI', level='method')).round(10)
    return effects, d.rename('D')


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('--repeats', type=int, default=30)
    parser.add_argument('--jobs', type=int, default=4)
    parser.add_argument('--out', type=Path, default=Path('results/cleveland'))
    args = parser.parse_args()
    check_oob()
    tasks = [(outcome, i) for i in range(args.repeats) for outcome in ('diagnosis', 'simulated')]
    with ProcessPoolExecutor(max_workers=args.jobs) as pool:
        scores = pd.concat(pool.map(one_repeat, tasks), ignore_index=True)
    assert len(scores) == len(tasks) * 9 * 3 * 15 and np.isfinite(scores.score).all()
    args.out.mkdir(parents=True, exist_ok=True)
    scores.to_csv(args.out / 'scores.csv.gz', index=False)
    effects, d = contrasts(scores)
    effects.to_csv(args.out / 'effects.csv')
    d.to_csv(args.out / 'paired.csv')
