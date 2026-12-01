"""Парный пилот MDI на Cleveland."""
import argparse
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from urllib.error import URLError
from urllib.request import urlopen

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.model_selection import train_test_split

URL = "https://archive.ics.uci.edu/ml/machine-learning-databases/heart-disease/processed.cleveland.data"
MIRROR = "https://raw.githubusercontent.com/lanpa/tensorboardX/master/examples/processed.cleveland.data"
DIGEST = "a74b7efa387bc9d108d7d0115d831fe9b414b29ae7124f331b622b4efa0427c8"
FIELDS = "age sex cp trestbps chol fbs restecg thalach exang oldpeak slope ca thal num".split()


def load_data(path=Path("data/processed.cleveland.data")):
    if path.exists():
        raw = path.read_bytes()
    else:
        try:
            with urlopen(URL, timeout=10) as response:
                raw = response.read()
        except (URLError, TimeoutError):
            with urlopen(MIRROR, timeout=20) as response:
                raw = response.read()
    if sha256(raw).hexdigest() != DIGEST:
        raise ValueError("Контрольная сумма Cleveland отличается от ожидаемой")
    data = pd.read_csv(BytesIO(raw), header=None, names=FIELDS, na_values="?")
    if data.shape != (303, 14) or set(data.num) != set(range(5)):
        raise ValueError("Неожиданная схема Cleveland")
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(raw)
    return data


def run(data, seed=42):
    target = data.num.gt(0)
    train, test = train_test_split(np.arange(len(data)), stratify=target,
                                   test_size=0.3, random_state=seed)
    features = data.drop(columns="num")
    imputer = SimpleImputer(strategy="most_frequent").set_output(transform="pandas")
    imputer.fit(features.iloc[train])
    base = imputer.transform(features)
    rng = np.random.default_rng(seed)
    uniform = rng.random(len(base))
    # При целевой r=0 копия представляет независимый случайный компонент.
    base["copy"] = rng.normal(size=len(base))
    records = []
    for k in (2, 8):
        x = base.assign(noise=np.floor(k * uniform).astype(int))
        model = RandomForestClassifier(n_estimators=200, random_state=seed, n_jobs=1)
        model.fit(x.iloc[train], target.iloc[train])
        scores = pd.DataFrame({"feature": x.columns, "mdi": model.feature_importances_})
        scores["rank"] = scores.mdi.rank(ascending=False, method="average")
        records.append(scores.assign(seed=seed, k=k, r_target=0,
                                     k_train=x.noise.iloc[train].nunique(),
                                     k_test=x.noise.iloc[test].nunique(),
                                     r_train=x.thalach.iloc[train].corr(x["copy"].iloc[train]),
                                     r_test=x.thalach.iloc[test].corr(x["copy"].iloc[test])))
    return pd.concat(records, ignore_index=True)


def export(table, path):
    path.parent.mkdir(exist_ok=True, parents=True)
    table.to_csv(path, index=False)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--out", type=Path, default=Path("outputs/mdi.csv"))
    args = parser.parse_args()
    table = run(load_data(), args.seed)
    export(table, args.out)
    print(table.loc[table.feature == "thalach"].to_string(index=False))
