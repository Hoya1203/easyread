#!/usr/bin/env python3
"""Train the bilingual plain-language difficulty classifier (logistic regression).

Reads tools/features.json (written by tools/extract_features.mjs, so the feature
code is the same JS the browser runs), runs 5-fold grouped cross-validation, fits
the final model on all 120 labelled sentences, and writes:

    public/src/model.js   ES module exporting MODEL (used by the app + tests)
    public/model.json     same payload for the Model card page
    docs/model-card.json  training report

Run:  node tools/extract_features.mjs && python3 tools/train_model.py
"""
from __future__ import annotations

import json
import math
from datetime import date
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
FEATURES = ROOT / "tools" / "features.json"
L2 = 0.05
STEPS = 6000
LR = 0.25
SEED = 1207


def sigmoid(z):
    return 1.0 / (1.0 + np.exp(-np.clip(z, -40, 40)))


def fit(X, y, l2=L2, steps=STEPS, lr=LR):
    n, d = X.shape
    w = np.zeros(d)
    b = 0.0
    for _ in range(steps):
        p = sigmoid(X @ w + b)
        err = p - y
        gw = (X.T @ err) / n + l2 * w
        gb = float(err.mean())
        w -= lr * gw
        b -= lr * gb
    return w, b


def auc(y, s):
    pairs = sorted(zip(s, y))
    pos = sum(1 for v in y if v == 1)
    neg = len(y) - pos
    if pos == 0 or neg == 0:
        return float("nan")
    rank_sum = 0.0
    i = 0
    while i < len(pairs):
        j = i
        while j < len(pairs) and pairs[j][0] == pairs[i][0]:
            j += 1
        avg_rank = (i + 1 + j) / 2.0
        for k in range(i, j):
            if pairs[k][1] == 1:
                rank_sum += avg_rank
        i = j
    return (rank_sum - pos * (pos + 1) / 2.0) / (pos * neg)


def metrics(y, p):
    yhat = [1 if v >= 0.5 else 0 for v in p]
    tp = sum(1 for a, b in zip(y, yhat) if a == 1 and b == 1)
    fp = sum(1 for a, b in zip(y, yhat) if a == 0 and b == 1)
    fn = sum(1 for a, b in zip(y, yhat) if a == 1 and b == 0)
    tn = sum(1 for a, b in zip(y, yhat) if a == 0 and b == 0)
    acc = (tp + tn) / len(y)
    prec = tp / (tp + fp) if tp + fp else 0.0
    rec = tp / (tp + fn) if tp + fn else 0.0
    f1 = 2 * prec * rec / (prec + rec) if prec + rec else 0.0
    return {
        "n": len(y),
        "accuracy": round(acc, 4),
        "precision": round(prec, 4),
        "recall": round(rec, 4),
        "f1": round(f1, 4),
        "auc": round(auc(y, p), 4),
        "tp": tp, "fp": fp, "fn": fn, "tn": tn,
    }


def pair_accuracy(rows, probs_by_id):
    by_pair = {}
    for r, p in zip(rows, probs_by_id):
        by_pair.setdefault(r["pair"], {})[r["label"]] = p
    ok = tot = 0
    for pr in by_pair.values():
        if 0 in pr and 1 in pr:
            tot += 1
            ok += 1 if pr[1] > pr[0] else 0
    return {"pairs": tot, "correct": ok, "accuracy": round(ok / tot, 4) if tot else None}


def folds_for(rows):
    """Group by pair; assign whole pairs to 5 stratified folds (by language)."""
    rng = np.random.default_rng(SEED)
    fold_of_pair = {}
    for lang in ("en", "ko"):
        pairs = sorted({r["pair"] for r in rows if r["lang"] == lang})
        rng.shuffle(pairs)
        for i, pr in enumerate(pairs):
            fold_of_pair[pr] = i % 5
    return np.array([fold_of_pair[r["pair"]] for r in rows])


def standardise(X, mean=None, std=None):
    if mean is None:
        mean = X.mean(axis=0)
        std = X.std(axis=0)
        std = np.where(std < 1e-9, 1.0, std)
    return (X - mean) / std, mean, std


def main():
    data = json.loads(FEATURES.read_text())
    rows = data["train"]
    ids = data["featureIds"]
    X_raw = np.array([r["values"] for r in rows], dtype=float)
    y = np.array([r["label"] for r in rows], dtype=float)
    lang = np.array([r["lang"] for r in rows])
    folds = folds_for(rows)

    # ── 5-fold grouped cross-validation (scaler fit inside each fold) ──
    oof = np.zeros(len(rows))
    for k in range(5):
        te = folds == k
        tr = ~te
        Xtr, mean, std = standardise(X_raw[tr])
        Xte, _, _ = standardise(X_raw[te], mean, std)
        w, b = fit(Xtr, y[tr])
        oof[te] = sigmoid(Xte @ w + b)

    cv_all = metrics(y, oof)
    cv_en = metrics(y[lang == "en"], oof[lang == "en"])
    cv_ko = metrics(y[lang == "ko"], oof[lang == "ko"])
    cv_pairs = pair_accuracy(rows, oof)

    # ── final model on all rows ──
    Xz, mean, std = standardise(X_raw)
    w, b = fit(Xz, y)
    train_p = sigmoid(Xz @ w + b)
    train_m = metrics(y, train_p)

    # ── external probe set (never trained on) ──
    probe_rows = data.get("probe", [])
    probe_report = None
    if probe_rows:
        Xp = np.array([r["values"] for r in probe_rows], dtype=float)
        Xpz, _, _ = standardise(Xp, mean, std)
        pp = sigmoid(Xpz @ w + b)
        yp = np.array([r["label"] for r in probe_rows], dtype=float)
        probe_report = metrics(yp, pp)
        probe_report["pairwise"] = pair_accuracy(probe_rows, list(pp))
        probe_report["wrong_ids"] = [r["id"] for r, p, t in zip(probe_rows, pp, yp) if (p >= 0.5) != (t == 1)]
        probe_report["by_language"] = {
            lg: metrics(yp[np.array([r["lang"] for r in probe_rows]) == lg],
                        pp[np.array([r["lang"] for r in probe_rows]) == lg])
            for lg in ("en", "ko")
        }

    model = {
        "version": "1.0.0",
        "type": "logistic_regression",
        "language": "en+ko",
        "features": ids,
        "bias": round(float(b), 6),
        "weights": [round(float(v), 6) for v in w],
        "scaler": {"mean": [round(float(v), 6) for v in mean], "std": [round(float(v), 6) for v in std]},
        "trainedOn": {"sentences": len(rows), "pairs": len({r["pair"] for r in rows}), "en": int((lang == "en").sum()), "ko": int((lang == "ko").sum())},
        "metrics": {
            "cv5": cv_all, "cv5_en": cv_en, "cv5_ko": cv_ko, "cv5_pairwise": cv_pairs,
            "train_fit": train_m,
            "probe": probe_report,
        },
        "trainedAt": date.today().isoformat(),
        "l2": L2,
    }

    (ROOT / "public" / "model.json").write_text(json.dumps(model, ensure_ascii=False, indent=2))
    js = "// GENERATED by tools/train_model.py — do not edit by hand.\n// Re-run: node tools/extract_features.mjs && python3 tools/train_model.py\nexport const MODEL = " + json.dumps(model, ensure_ascii=False, indent=2) + ";\n\nexport default MODEL;\n"
    (ROOT / "public" / "src" / "model.js").write_text(js)
    (ROOT / "docs" / "model-card.json").write_text(json.dumps(model, ensure_ascii=False, indent=2))

    print("weights:")
    for fid, wv in zip(ids, w):
        print(f"  {fid:10s} {wv:+.4f}")
    print(f"  bias       {b:+.4f}")
    print("cv5:", json.dumps(cv_all))
    print("cv5_en:", json.dumps(cv_en))
    print("cv5_ko:", json.dumps(cv_ko))
    print("cv5_pairwise:", json.dumps(cv_pairs))
    print("train_fit:", json.dumps(train_m))
    if probe_report:
        print("probe:", json.dumps({k: v for k, v in probe_report.items() if k != "by_language"}))
        print("probe_en:", json.dumps(probe_report["by_language"]["en"]))
        print("probe_ko:", json.dumps(probe_report["by_language"]["ko"]))


if __name__ == "__main__":
    main()
