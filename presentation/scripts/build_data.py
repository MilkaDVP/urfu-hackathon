"""Собирает src/data/*.json ТОЛЬКО из сохранённых результатов репозитория
MilkaDVP/urfu-hackathon (notebooks/heart-disease/results, datasets).
Запуск: python3 scripts/build_data.py /path/to/urfu-hackathon
Никаких демонстрационных чисел: каждое значение берётся из CSV.
"""
import json, sys
from pathlib import Path
import numpy as np
import pandas as pd

repo = Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/repo')
hd = repo / 'notebooks/heart-disease'
out = Path(__file__).resolve().parent.parent / 'src/data'
out.mkdir(parents=True, exist_ok=True)

# ---------- Cleveland (основной эксперимент) ----------
scores = pd.read_csv(hd / 'results/cleveland/scores.csv.gz')
paired = pd.read_csv(hd / 'results/cleveland/paired.csv')
raw = pd.read_csv(hd / 'datasets/original_by_center/cleveland.csv', na_values='?')
assert raw.shape == (303, 14)

FEATURES = ['age', 'sex', 'cp', 'trestbps', 'chol', 'fbs', 'restecg', 'thalach',
            'exang', 'oldpeak', 'slope', 'ca', 'thal', 'copy', 'noise']
OUTCOMES = ['diagnosis', 'simulated']
KS, RHOS, METHODS = [2, 8, 64], [0.0, 0.5, 0.9], ['MDI', 'PI', 'MDI-OOB']
REPEATS = 30
assert len(scores) == 2 * 30 * 9 * 3 * 15

scores['f'] = scores.feature.map({f: i for i, f in enumerate(FEATURES)})
scores = scores.sort_values(['outcome', 'repeat', 'K', 'rho', 'method', 'f'])
S, R, PAIR, AUC, RT = [], [], [], [], []
for o in OUTCOMES:
    so, ro, po, ao, rto = [], [], [], [], []
    for rep in range(REPEATS):
        sk, rk, pk, ak, rtk = [], [], [], [], []
        for k in KS:
            sr, rr, pr, ar, rtr = [], [], [], [], []
            for rho in RHOS:
                sm, rm = [], []
                for m in METHODS:
                    c = scores[(scores.outcome == o) & (scores.repeat == rep) & (scores.K == k)
                               & (np.isclose(scores.rho, rho)) & (scores.method == m)]
                    assert len(c) == 15
                    sm.append([round(float(v), 6) for v in c.score])
                    rm.append([float(v) for v in c['rank']])
                sr.append(sm); rr.append(rm)
                c0 = c.iloc[0]
                pr.append(round(float(c0.pi_pair), 6)); ar.append(round(float(c0.auc), 4))
                rtr.append(round(float(c0.rho_test), 3))
            sk.append(sr); rk.append(rr); pk.append(pr); ak.append(ar); rtk.append(rtr)
        so.append(sk); ro.append(rk); po.append(pk); ao.append(ak); rto.append(rtk)
    S.append(so); R.append(ro); PAIR.append(po); AUC.append(ao); RT.append(rto)

base = scores.drop_duplicates(['outcome', 'repeat'])
D = [[round(float(v), 6) for v in paired[paired.outcome == o].sort_values('repeat').D] for o in OUTCOMES]
cleveland = dict(
    features=FEATURES, outcomes=OUTCOMES, K=KS, rho=RHOS, methods=METHODS, repeats=REPEATS,
    scores=S, ranks=R, piPair=PAIR, auc=AUC, rhoTest=RT, D=D,
    baselineAuc={o: round(float(base[base.outcome == o].baseline_auc.median()), 3) for o in OUTCOMES},
    nullAuc={o: round(float(base[base.outcome == o].null_auc.median()), 3) for o in OUTCOMES},
    thalach=[int(v) for v in raw.thalach],
    labels=[int(v) for v in raw.num.gt(0)],
    firstRow=dict((k, (None if pd.isna(v) else float(v))) for k, v in raw.iloc[0].items()),
)
(out / 'cleveland.json').write_text(json.dumps(cleveland, separators=(',', ':')))

# ---------- 4 центра (дополнительный опыт) ----------
cs = pd.read_csv(hd / 'results/controlled_scores.csv')
cd = pd.read_csv(hd / 'results/controlled_design.csv')
ce = pd.read_csv(hd / 'results/effect_comparison.csv')
cb = pd.read_csv(hd / 'results/clinical_baseline.csv')
K4 = ['2', '16', 'continuous']
RHO4 = [0.0, 0.5, 0.95]
M4 = ['MDI', 'Permutation', 'MDI-OOB']
cs['K'] = cs.K.astype(str)
cd['K'] = cd.K.astype(str)
noise = cs[cs.feature == 'noise']
sig = cs[cs.feature == 'signal']
four = dict(
    K=K4, rho=RHO4, methods=M4, seeds=[int(s) for s in sorted(cs.seed.unique())],
    noiseShareMDI={k: [round(float(v), 6) for v in noise[(noise.method == 'MDI') & (noise.K == k)].score] for k in K4},
    noiseRank={m: {k: round(float(noise[(noise.method == m) & (noise.K == k)]['rank'].mean()), 2) for k in K4} for m in M4},
    noiseScoreMean={m: {k: round(float(noise[(noise.method == m) & (noise.K == k)].score.mean()), 5) for k in K4} for m in M4},
    signalRank={m: {k: [round(float(sig[(sig.method == m) & (sig.K == k) & np.isclose(sig.rho, r)]['rank'].mean()), 2) for r in RHO4] for k in K4} for m in M4},
    pi={str(r): dict(signal=round(float(cd[np.isclose(cd.rho, r)].pi_signal.mean()), 4),
                     proxy=round(float(cd[np.isclose(cd.rho, r)].pi_proxy.mean()), 4),
                     group=round(float(cd[np.isclose(cd.rho, r)].pi_group.mean()), 4)) for r in RHO4},
    clinicalAuc=[round(float(v), 4) for v in cb.auc],
    effects=ce.to_dict(orient='records'),
    n=920, trees=36,
)
(out / 'fourCenters.json').write_text(json.dumps(four, ensure_ascii=False, separators=(',', ':')))

# ---------- контрольная печать ключевых чисел ----------
def med(a): return float(np.median(a))
for oi, o in enumerate(OUTCOMES):
    print('==', o)
    for ki, k in enumerate(KS):
        shares = [S[oi][rep][ki][r][0][14] for rep in range(30) for r in range(3)]
        print(f'  noise MDI share K={k}: median {100*med(shares):.2f}%  mean {100*np.mean(shares):.2f}%')
        for mi, m in enumerate(METHODS):
            ns = [S[oi][rep][ki][r][mi][14] for rep in range(30) for r in range(3)]
            nr = [R[oi][rep][ki][r][mi][14] for rep in range(30) for r in range(3)]
            print(f'    {m}: noise score median {med(ns):.4f}, noise rank median {med(nr)}')
    print('  thalach median rank [method][K][rho]')
    for mi, m in enumerate(METHODS):
        print('   ', m, [[med([R[oi][rep][ki][r][mi][7] for rep in range(30)]) for r in range(3)] for ki in range(3)])
    print('  PI thalach / copy / pair median at K=64:',
          [(med([S[oi][rep][2][r][1][7] for rep in range(30)]), med([S[oi][rep][2][r][1][13] for rep in range(30)]),
            med([PAIR[oi][rep][2][r] for rep in range(30)])) for r in range(3)])
    d = np.array(D[oi]); print('  D: median', med(d), 'pos', int((d > 0).sum()), 'neg', int((d < 0).sum()), 'ties', int((d == 0).sum()))
print('four-centre MDI noise share', {k: round(100 * np.mean(v), 2) for k, v in four['noiseShareMDI'].items()})
print('baseline auc', cleveland['baselineAuc'], cleveland['nullAuc'])
