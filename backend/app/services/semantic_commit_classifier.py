import numpy as np
import warnings

try:
    from sentence_transformers import SentenceTransformer
except Exception:
    SentenceTransformer = None


class SemanticCommitClassifier:

    def __init__(self):
        # Load embedding model if available; fallback to rule-based mode otherwise.
        self.model = None
        if SentenceTransformer is not None:
            try:
                self.model = SentenceTransformer('all-MiniLM-L6-v2')
            except Exception:
                try:
                    warnings.warn("Network unavailable. Loading SentenceTransformer from local cache.")
                    self.model = SentenceTransformer('all-MiniLM-L6-v2', local_files_only=True)
                except Exception:
                    self.model = None

        # Categories with better coverage (IMPORTANT)
        self.categories = {
            "feature": [
                "add new feature",
                "implement functionality",
                "create API",
                "build component",
                "develop module",
                "add system",
                "introduce feature"
            ],
            "bugfix": [
                "fix bug",
                "resolve issue",
                "fix error",
                "handle exception",
                "correct behavior",
                "patch bug"
            ],
            "refactor": [
                "refactor code",
                "improve structure",
                "clean code",
                "reorganize project",
                "remove duplication"
            ],
            "docs": [
                "update documentation",
                "add README",
                "write docs",
                "improve comments",
                "documentation update"
            ],
            "test": [
                "add tests",
                "fix test",
                "increase coverage",
                "write unit tests"
            ],
            "optimization": [
                "improve performance",
                "optimize code",
                "reduce latency",
                "speed up execution"
            ],
            "chore": [   # 🔥 VERY IMPORTANT ADDITION
                "update dependencies",
                "setup config",
                "configure environment",
                "maintenance task",
                "project setup",
                "deployment config",
                "change settings"
            ]
        }

        # Precompute category embeddings only when embedding model is available.
        self.category_embeddings = self._encode_categories() if self.model else {}

    def _encode_categories(self):
        embeddings = {}

        for category, examples in self.categories.items():
            emb = self.model.encode(examples)
            embeddings[category] = np.mean(emb, axis=0)

        return embeddings

    def _rule_based_classify(self, message: str):
        scores = {}
        for category, examples in self.categories.items():
            # Score by count of exact phrase hits, with a tiny prior to avoid ties everywhere.
            hit_count = sum(1 for phrase in examples if phrase in message)
            scores[category] = 0.05 + hit_count
        return scores

    def _preprocess_message(self, message: str) -> str:
        """
        Extract meaningful part from commit message
        """
        if not message:
            return ""

        # Take only first line (important fix)
        message = message.split("\n")[0]

        # Lowercase
        message = message.lower()

        return message

    def classify(self, message):
        """
        Returns:
        primary_category (str)
        filtered_scores (dict)  -> multi-label output
        """

        message = self._preprocess_message(message)

        if not message:
            return "other", {}

        scores = {}
        if self.model:
            message_embedding = self.model.encode([message])[0]

            # Compute similarity with each category
            for category, cat_embedding in self.category_embeddings.items():
                numerator = float(np.dot(message_embedding, cat_embedding))
                denominator = float(np.linalg.norm(message_embedding) * np.linalg.norm(cat_embedding))
                score = numerator / denominator if denominator else 0.0
                scores[category] = score
        else:
            scores = self._rule_based_classify(message)

        # Sort by score
        sorted_scores = dict(
            sorted(scores.items(), key=lambda x: x[1], reverse=True)
        )

        # 🔥 Dynamic threshold (BEST FIX)
        max_score = max(sorted_scores.values())

        filtered_scores = {
            k: round(v, 3)
            for k, v in sorted_scores.items()
            if v >= max_score * 0.7   # relative filtering
        }

        # 🔥 Fallback (prevents empty {})
        if not filtered_scores:
            top_category = list(sorted_scores.keys())[0]
            filtered_scores = {
                top_category: round(sorted_scores[top_category], 3)
            }

        primary_category = list(filtered_scores.keys())[0]

        return primary_category, filtered_scores

    def classify_commits(self, commits):
        """
        Apply classification to list of commits
        """

        for commit in commits:
            message = commit.get("message", "")

            primary, scores = self.classify(message)

            commit["type"] = primary
            commit["type_distribution"] = scores

        return commits