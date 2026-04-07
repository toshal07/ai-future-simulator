import os
import re
from typing import List

try:
    from langchain_community.vectorstores import FAISS
    from langchain_openai import OpenAIEmbeddings
except Exception:  # pragma: no cover - optional dependency fallback
    FAISS = None
    OpenAIEmbeddings = None


class RAGEngine:
    """Retrieves domain knowledge and returns relevant context snippets."""

    def __init__(self) -> None:
        self.knowledge_base = self._seed_knowledge()
        self.vector_store = None
        self._initialize_vector_store()

    def _seed_knowledge(self) -> List[str]:
        return [
            "Global startup survival rate is roughly 10% long-term, but founders with focused go-to-market execution improve outcomes significantly.",
            "SaaS markets with annual growth above 15% typically reward rapid iteration and category differentiation.",
            "Career transitions are more successful when skill adjacency is high and learning investment is sustained over 12-24 months.",
            "Early-stage investments have high variance; portfolio-style risk management often outperforms all-in bets.",
            "Product launches in crowded categories need defensible positioning and faster customer feedback loops.",
            "Economic slowdowns can increase customer acquisition costs, while strong retention metrics can offset margin pressure.",
            "Geographic expansion succeeds more often with local partnerships, compliance readiness, and staged market entry.",
            "Teams with strong execution cadence and clear milestones tend to reduce strategic uncertainty in the first year.",
            "Macroeconomic indicators such as inflation, interest rates, and employment influence capital availability and demand.",
            "Risk planning is most reliable when downside scenarios include explicit burn-rate and runway assumptions.",
        ]

    def _initialize_vector_store(self) -> None:
        api_key = os.getenv("OPENAI_API_KEY")
        if not api_key or not FAISS or not OpenAIEmbeddings:
            return

        try:
            embeddings = OpenAIEmbeddings(
                model=os.getenv("OPENAI_EMBEDDING_MODEL", "text-embedding-3-small")
            )
            self.vector_store = FAISS.from_texts(self.knowledge_base, embedding=embeddings)
        except Exception:
            self.vector_store = None

    def retrieve_relevant_context(self, query: str, top_k: int = 3) -> List[str]:
        if self.vector_store:
            docs = self.vector_store.similarity_search(query, k=top_k)
            return [doc.page_content for doc in docs]

        # Fallback lexical retriever when embeddings are unavailable.
        query_terms = set(re.findall(r"[a-zA-Z]{3,}", query.lower()))
        scored = []
        for snippet in self.knowledge_base:
            snippet_terms = set(re.findall(r"[a-zA-Z]{3,}", snippet.lower()))
            score = len(query_terms.intersection(snippet_terms))
            scored.append((score, snippet))

        scored.sort(key=lambda item: item[0], reverse=True)
        top_matches = [snippet for _, snippet in scored[:top_k]]
        return top_matches if any(score > 0 for score, _ in scored[:top_k]) else self.knowledge_base[:top_k]
