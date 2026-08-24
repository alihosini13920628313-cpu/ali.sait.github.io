"""
KAVOSH — offline recommendation trainer (scikit-learn).

The live TypeScript engine (src/lib/recommend.ts) serves requests in real time.
This module is the heavier, offline counterpart: it reads the same SQLite/Postgres
database, trains proper models, evaluates them against a temporal hold-out split,
and writes tuned weights back into the RecoSetting row so the online engine
immediately benefits.

Usage:
    python ml/train_recommender.py --db prisma/dev.db --evaluate --apply

Pipeline:
    1. Load interactions (views, reading depth, bookmarks, likes, downloads)
    2. Build an implicit-feedback user × item matrix with confidence weighting
    3. Content model  : TF-IDF over title+excerpt+tags+body → item-item cosine
    4. Collaborative  : truncated SVD (latent factors) over the interaction matrix
    5. Popularity     : time-decayed engagement score
    6. Hybrid         : grid-search blend weights on a temporal split (nDCG@10)
    7. Persist        : write best weights to RecoSetting, dump artifacts to ml/artifacts
"""
from __future__ import annotations

import argparse
import json
import math
import os
import sqlite3
import sys
from dataclasses import dataclass, asdict
from datetime import datetime, timedelta, timezone
from itertools import product
from pathlib import Path

import numpy as np

try:
    from sklearn.decomposition import TruncatedSVD
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.metrics.pairwise import cosine_similarity
except ImportError:  # pragma: no cover
    print("scikit-learn is required:  pip install -r ml/requirements.txt", file=sys.stderr)
    raise

ARTIFACTS = Path(__file__).parent / "artifacts"

# ─────────────────────────── Persian/English text normalization ───────────────────────────
# Mirrors src/lib/text.ts so offline and online representations stay consistent.

_TRANSLATE = str.maketrans({"ي": "ی", "ى": "ی", "ك": "ک", "\u200c": " "})
_FA_STOP = {
    "و", "در", "به", "از", "که", "این", "آن", "را", "با", "های", "برای", "یک", "است",
    "هم", "تا", "بر", "می", "شود", "شده", "ها", "یا", "اما", "اگر", "نیز", "بود", "باشد",
}


def normalize(text: str) -> str:
    text = (text or "").lower().translate(_TRANSLATE)
    out = []
    for ch in text:
        if ch.isalnum() or ch.isspace():
            out.append(ch)
        else:
            out.append(" ")
    return " ".join("".join(out).split())


def fa_tokenizer(text: str) -> list[str]:
    return [t for t in normalize(text).split() if len(t) > 1 and t not in _FA_STOP]


# ─────────────────────────── Data access ───────────────────────────

@dataclass
class Dataset:
    items: list[dict]
    interactions: list[dict]          # {user_id, item_id, weight, ts}
    item_index: dict[str, int]
    user_index: dict[str, int]

    @property
    def n_items(self) -> int:
        return len(self.item_index)

    @property
    def n_users(self) -> int:
        return len(self.user_index)


# Confidence weights for implicit feedback (higher = stronger signal of preference)
W_VIEW, W_READ, W_BOOKMARK, W_LIKE, W_DOWNLOAD = 1.0, 2.5, 5.0, 4.0, 3.5


def load_dataset(db_path: str) -> Dataset:
    con = sqlite3.connect(db_path)
    con.row_factory = sqlite3.Row

    items = [dict(r) for r in con.execute("""
        SELECT c.id, c.type, c.slug, c.title, c.excerpt, c.body, c.views, c.likeCount,
               c.bookmarkCount, c.downloadCount, c.totalReadSeconds, c.publishedAt,
               COALESCE(cat.name, '') AS category,
               COALESCE((SELECT GROUP_CONCAT(t.name, ' ')
                         FROM ContentTag ct JOIN Tag t ON t.id = ct.tagId
                         WHERE ct.contentId = c.id), '') AS tags
        FROM Content c
        LEFT JOIN Category cat ON cat.id = c.categoryId
        WHERE c.status = 'PUBLISHED'
    """)]

    interactions: list[dict] = []

    def add(rows, weight_fn):
        for r in rows:
            w = weight_fn(r)
            if w > 0:
                interactions.append({
                    "user_id": r["userId"], "item_id": r["contentId"],
                    "weight": w, "ts": r["ts"] or 0,
                })

    add(con.execute("SELECT userId, contentId, createdAt AS ts FROM View WHERE userId IS NOT NULL"),
        lambda r: W_VIEW)
    add(con.execute("SELECT userId, contentId, progress, lastReadAt AS ts FROM ReadingHistory"),
        lambda r: W_READ * float(r["progress"] or 0))
    add(con.execute("SELECT userId, contentId, createdAt AS ts FROM Bookmark"),
        lambda r: W_BOOKMARK)
    add(con.execute("SELECT userId, contentId, createdAt AS ts FROM 'Like'"),
        lambda r: W_LIKE)
    add(con.execute("""SELECT d.userId, f.contentId, d.createdAt AS ts
                       FROM DownloadEvent d JOIN FileAsset f ON f.id = d.fileId
                       WHERE d.userId IS NOT NULL AND f.contentId IS NOT NULL"""),
        lambda r: W_DOWNLOAD)
    con.close()

    item_index = {it["id"]: i for i, it in enumerate(items)}
    interactions = [x for x in interactions if x["item_id"] in item_index]
    user_index = {u: i for i, u in enumerate(sorted({x["user_id"] for x in interactions}))}

    return Dataset(items, interactions, item_index, user_index)


def build_matrix(ds: Dataset, interactions: list[dict] | None = None) -> np.ndarray:
    """User × item implicit-confidence matrix with log damping."""
    rows = interactions if interactions is not None else ds.interactions
    m = np.zeros((ds.n_users, ds.n_items), dtype=np.float32)
    for x in rows:
        u, i = ds.user_index.get(x["user_id"]), ds.item_index[x["item_id"]]
        if u is not None:
            m[u, i] += x["weight"]
    return np.log1p(m)


# ─────────────────────────── Models ───────────────────────────

class ContentModel:
    """TF-IDF over title + excerpt + category + tags + body → item-item similarity."""

    def __init__(self, ds: Dataset):
        corpus = [
            " ".join([it["title"], it["title"], it["excerpt"], it["category"],
                      it["tags"], it["tags"], (it["body"] or "")[:4000]])
            for it in ds.items
        ]
        self.vectorizer = TfidfVectorizer(
            tokenizer=fa_tokenizer, lowercase=False, max_features=20000,
            ngram_range=(1, 2), sublinear_tf=True, min_df=1,
        )
        self.matrix = self.vectorizer.fit_transform(corpus)
        self.similarity = cosine_similarity(self.matrix, dense_output=True).astype(np.float32)
        np.fill_diagonal(self.similarity, 0.0)

    def scores(self, profile: np.ndarray) -> np.ndarray:
        """profile: per-item interaction weights for one user."""
        if not profile.any():
            return np.zeros(self.similarity.shape[0], dtype=np.float32)
        return (self.similarity * profile[:, None]).sum(axis=0) / max(profile.sum(), 1e-6)


class CollaborativeModel:
    """Truncated SVD latent-factor model over implicit feedback."""

    def __init__(self, matrix: np.ndarray, n_components: int = 24):
        k = max(2, min(n_components, min(matrix.shape) - 1)) if min(matrix.shape) > 2 else 2
        self.svd = TruncatedSVD(n_components=k, random_state=42)
        self.user_factors = self.svd.fit_transform(matrix)
        self.item_factors = self.svd.components_.T
        self.explained = float(self.svd.explained_variance_ratio_.sum())

    def scores(self, user_row: int) -> np.ndarray:
        return self.item_factors @ self.user_factors[user_row]


def popularity_scores(ds: Dataset, half_life_hours: float = 72.0) -> np.ndarray:
    """Time-decayed engagement — identical formula to the online trend score."""
    now = datetime.now(timezone.utc)
    scores = np.zeros(ds.n_items, dtype=np.float32)
    for it in ds.items:
        engagement = (it["views"] + 4 * it["likeCount"] + 5 * it["bookmarkCount"]
                      + 3 * it["downloadCount"] + 0.02 * (it["totalReadSeconds"] or 0))
        published = it["publishedAt"]
        age_h = 24.0
        if published:
            try:
                ts = float(published) / 1000 if isinstance(published, (int, float)) else \
                    datetime.fromisoformat(str(published).replace("Z", "+00:00")).timestamp()
                age_h = max(0.0, (now.timestamp() - ts) / 3600)
            except Exception:
                pass
        scores[ds.item_index[it["id"]]] = engagement * (0.5 ** (age_h / half_life_hours))
    return scores


# ─────────────────────────── Evaluation ───────────────────────────

def ndcg_at_k(ranked: list[int], relevant: set[int], k: int = 10) -> float:
    dcg = sum(1.0 / math.log2(rank + 2) for rank, item in enumerate(ranked[:k]) if item in relevant)
    idcg = sum(1.0 / math.log2(r + 2) for r in range(min(len(relevant), k)))
    return dcg / idcg if idcg else 0.0


def recall_at_k(ranked: list[int], relevant: set[int], k: int = 10) -> float:
    return len(set(ranked[:k]) & relevant) / len(relevant) if relevant else 0.0


def temporal_split(ds: Dataset, holdout_ratio: float = 0.2):
    """Chronological split — the only honest way to evaluate a recommender."""
    ordered = sorted(ds.interactions, key=lambda x: x["ts"] or 0)
    cut = int(len(ordered) * (1 - holdout_ratio))
    return ordered[:cut], ordered[cut:]


def normalize01(v: np.ndarray) -> np.ndarray:
    lo, hi = float(v.min()), float(v.max())
    return (v - lo) / (hi - lo) if hi > lo else np.zeros_like(v)


def evaluate(ds: Dataset, weights: dict[str, float], train, test, content: ContentModel) -> dict:
    train_matrix = build_matrix(ds, train)
    collab = CollaborativeModel(train_matrix)
    pop = normalize01(popularity_scores(ds))

    truth: dict[str, set[int]] = {}
    for x in test:
        truth.setdefault(x["user_id"], set()).add(ds.item_index[x["item_id"]])

    ndcgs, recalls = [], []
    for user_id, relevant in truth.items():
        u = ds.user_index.get(user_id)
        if u is None:
            continue
        profile = train_matrix[u]
        blended = (weights["popularity"] * pop
                   + weights["content"] * normalize01(content.scores(profile))
                   + weights["collaborative"] * normalize01(collab.scores(u)))
        blended[profile > 0] *= 0.25          # de-prioritise already-consumed items
        ranked = list(np.argsort(-blended))
        ndcgs.append(ndcg_at_k(ranked, relevant))
        recalls.append(recall_at_k(ranked, relevant))

    return {
        "users_evaluated": len(ndcgs),
        "ndcg@10": round(float(np.mean(ndcgs)) if ndcgs else 0.0, 4),
        "recall@10": round(float(np.mean(recalls)) if recalls else 0.0, 4),
        "svd_explained_variance": round(collab.explained, 4),
    }


def grid_search(ds: Dataset, train, test, content: ContentModel) -> tuple[dict, dict]:
    grid = [0.1, 0.2, 0.3, 0.4, 0.5]
    best_w, best_metrics, best_score = None, None, -1.0
    for p, c, cf in product(grid, repeat=3):
        total = p + c + cf
        if not (0.85 <= total <= 1.15):
            continue
        w = {"popularity": p / total, "content": c / total, "collaborative": cf / total}
        m = evaluate(ds, w, train, test, content)
        if m["ndcg@10"] > best_score:
            best_score, best_w, best_metrics = m["ndcg@10"], w, m
    return best_w or {"popularity": .25, "content": .35, "collaborative": .25}, best_metrics or {}


# ─────────────────────────── Persistence ───────────────────────────

def apply_weights(db_path: str, w: dict[str, float], freshness: float = 0.15) -> None:
    """Write tuned weights into RecoSetting so the online engine picks them up."""
    scale = 1 - freshness
    con = sqlite3.connect(db_path)
    con.execute("""
        UPDATE RecoSetting
        SET wPopularity = ?, wContent = ?, wCollaborative = ?, wFreshness = ?, updatedAt = ?
        WHERE id = 'singleton'
    """, (round(w["popularity"] * scale, 4), round(w["content"] * scale, 4),
          round(w["collaborative"] * scale, 4), freshness, datetime.now(timezone.utc).isoformat()))
    con.commit()
    con.close()


def main() -> int:
    ap = argparse.ArgumentParser(description="KAVOSH offline recommender trainer")
    ap.add_argument("--db", default="prisma/dev.db", help="Path to the SQLite database")
    ap.add_argument("--evaluate", action="store_true", help="Run the temporal hold-out evaluation")
    ap.add_argument("--tune", action="store_true", help="Grid-search the blend weights")
    ap.add_argument("--apply", action="store_true", help="Write tuned weights back to RecoSetting")
    ap.add_argument("--top", type=int, default=5, help="Show top-N similar items per sample")
    args = ap.parse_args()

    if not os.path.exists(args.db):
        print(f"Database not found: {args.db}", file=sys.stderr)
        return 1

    print("→ loading dataset …")
    ds = load_dataset(args.db)
    print(f"  items={ds.n_items}  users={ds.n_users}  interactions={len(ds.interactions)}")
    if ds.n_items < 3 or ds.n_users < 2:
        print("Not enough data to train. Seed the database first (npm run db:seed).", file=sys.stderr)
        return 1

    print("→ fitting content model (TF-IDF) …")
    content = ContentModel(ds)
    print(f"  vocabulary={len(content.vectorizer.vocabulary_)}")

    print("→ fitting collaborative model (SVD) …")
    collab = CollaborativeModel(build_matrix(ds))
    print(f"  latent factors={collab.item_factors.shape[1]}  explained variance={collab.explained:.3f}")

    # Sample of item-item neighbours, useful as a sanity check
    print("\n→ nearest neighbours (content model):")
    for it in ds.items[:3]:
        i = ds.item_index[it["id"]]
        nn = np.argsort(-content.similarity[i])[: args.top]
        print(f"  {it['title'][:52]}")
        for j in nn:
            print(f"      {content.similarity[i][j]:.3f}  {ds.items[j]['title'][:48]}")

    weights = {"popularity": 0.25, "content": 0.35, "collaborative": 0.25}
    metrics: dict = {}

    if args.evaluate or args.tune:
        train, test = temporal_split(ds)
        print(f"\n→ temporal split: train={len(train)}  test={len(test)}")
        if args.tune:
            print("→ grid-searching blend weights …")
            weights, metrics = grid_search(ds, train, test, content)
        else:
            metrics = evaluate(ds, weights, train, test, content)
        print(f"  weights = {json.dumps(weights)}")
        print(f"  metrics = {json.dumps(metrics)}")

    ARTIFACTS.mkdir(parents=True, exist_ok=True)
    np.save(ARTIFACTS / "item_similarity.npy", content.similarity)
    np.save(ARTIFACTS / "item_factors.npy", collab.item_factors)
    (ARTIFACTS / "report.json").write_text(json.dumps({
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "items": ds.n_items, "users": ds.n_users, "interactions": len(ds.interactions),
        "weights": weights, "metrics": metrics,
        "item_ids": [it["id"] for it in ds.items],
    }, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\n→ artifacts written to {ARTIFACTS}")

    if args.apply:
        apply_weights(args.db, weights)
        print("→ weights applied to RecoSetting (the online engine will use them immediately)")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
