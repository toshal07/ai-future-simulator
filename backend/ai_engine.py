import json
import os
from typing import Dict, List

import numpy as np

try:
    from openai import OpenAI
except Exception:  # pragma: no cover - optional runtime dependency fallback
    OpenAI = None


class AIDecisionEngine:
    """Generates AI analysis and scenario narratives for a user decision."""

    def __init__(self) -> None:
        self.model = os.getenv("OPENAI_MODEL", "gpt-4.1-mini")
        api_key = os.getenv("OPENAI_API_KEY")
        self.client = OpenAI(api_key=api_key) if OpenAI and api_key else None

    def analyze_decision(self, payload: Dict, rag_context: List[str]) -> Dict:
        if self.client:
            try:
                return self._analyze_with_llm(payload, rag_context)
            except Exception:
                pass

        return self._fallback_analysis(payload, rag_context)

    def generate_scenarios(self, payload: Dict, simulation: Dict) -> Dict:
        if self.client:
            try:
                return self._generate_scenarios_with_llm(payload, simulation)
            except Exception:
                pass

        success_probability = simulation.get("success_probability", 50)
        return {
            "best_case": (
                f"{payload['decision_type']} gains early traction in {payload['location']}, "
                f"unlocking above-plan growth and strategic optionality with strong ROI."
            ),
            "most_likely": (
                f"Execution is steady over {payload['time_horizon']} months. "
                f"The decision reaches expected milestones with manageable adjustments."
            ),
            "worst_case": (
                "Macroeconomic shifts and execution delays compress returns, requiring capital discipline "
                f"and a pivot plan if probability drops below {max(success_probability - 20, 20):.0f}%."
            ),
        }

    def _analyze_with_llm(self, payload: Dict, rag_context: List[str]) -> Dict:
        prompt = f"""
You are a decision intelligence analyst. Analyze the decision and return strict JSON only.
Decision payload: {json.dumps(payload)}
Knowledge context: {json.dumps(rag_context)}

Return this JSON schema exactly:
{{
  "opportunity_score": number (0-100),
  "risk_score": number (0-100),
  "competition_analysis": string,
  "market_potential": string,
  "recommendation_summary": string,
  "key_insights": [string, string, string]
}}
""".strip()

        response = self.client.responses.create(
            model=self.model,
            input=[
                {"role": "system", "content": "You produce accurate structured business analysis."},
                {"role": "user", "content": prompt},
            ],
            temperature=0.2,
        )

        parsed = json.loads(response.output_text)
        return self._normalize_analysis(parsed, rag_context)

    def _generate_scenarios_with_llm(self, payload: Dict, simulation: Dict) -> Dict:
        prompt = f"""
Generate three concise future scenarios for this decision.
Decision: {json.dumps(payload)}
Simulation summary: {json.dumps(simulation)}

Return strict JSON:
{{
  "best_case": string,
  "most_likely": string,
  "worst_case": string
}}
""".strip()

        response = self.client.responses.create(
            model=self.model,
            input=[
                {"role": "system", "content": "You generate strategic scenarios in plain language."},
                {"role": "user", "content": prompt},
            ],
            temperature=0.3,
        )
        return json.loads(response.output_text)

    def _fallback_analysis(self, payload: Dict, rag_context: List[str]) -> Dict:
        seed_input = f"{payload['decision_type']}|{payload['location']}|{payload['time_horizon']}|{payload['investment_amount']}"
        seed = abs(hash(seed_input)) % (2**32)
        rng = np.random.default_rng(seed)

        investment = float(payload["investment_amount"])
        horizon = int(payload["time_horizon"])

        investment_factor = np.clip(np.log10(max(investment, 1)) / 7.5, 0.25, 1.0)
        horizon_factor = np.clip(horizon / 36.0, 0.2, 1.0)

        opportunity_score = float(np.clip(58 + (investment_factor * 18) + (horizon_factor * 16) + rng.normal(0, 5), 35, 96))
        risk_score = float(np.clip(62 - (investment_factor * 12) + (horizon_factor * 8) + rng.normal(0, 6), 18, 92))

        analysis = {
            "opportunity_score": round(opportunity_score, 2),
            "risk_score": round(risk_score, 2),
            "competition_analysis": "Competition intensity is moderate-high. Differentiation and execution speed are the main winning levers.",
            "market_potential": "Market potential is favorable if rollout is phased and customer acquisition efficiency remains controlled.",
            "recommendation_summary": "Proceed with milestone-based execution, active risk controls, and periodic re-simulation as new data arrives.",
            "key_insights": [
                "Early validation reduces downside variance in the first 6 months.",
                "Capital discipline and runway planning are critical in uncertain cycles.",
                "Localized partnerships materially improve adoption in new markets.",
            ],
            "knowledge_context_used": rag_context,
        }
        return analysis

    def _normalize_analysis(self, candidate: Dict, rag_context: List[str]) -> Dict:
        return {
            "opportunity_score": float(np.clip(candidate.get("opportunity_score", 60), 0, 100)),
            "risk_score": float(np.clip(candidate.get("risk_score", 40), 0, 100)),
            "competition_analysis": str(candidate.get("competition_analysis", "Competition analysis unavailable.")),
            "market_potential": str(candidate.get("market_potential", "Market potential unavailable.")),
            "recommendation_summary": str(candidate.get("recommendation_summary", "No recommendation generated.")),
            "key_insights": list(candidate.get("key_insights", []))[:5],
            "knowledge_context_used": rag_context,
        }
