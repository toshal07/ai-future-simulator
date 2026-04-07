from typing import Dict

import numpy as np


class MonteCarloSimulationEngine:
    """Runs Monte Carlo simulations for decision success forecasting."""

    def run(
        self,
        opportunity_score: float,
        base_risk_score: float,
        time_horizon_months: int,
        iterations: int = 2000,
    ) -> Dict:
        iterations = max(iterations, 1000)

        opportunity_factor = np.clip(opportunity_score / 100.0, 0.0, 1.0)
        risk_factor = np.clip(base_risk_score / 100.0, 0.0, 1.0)
        horizon_factor = np.clip(time_horizon_months / 24.0, 0.35, 2.5)

        mean_return = (opportunity_factor * 0.42 - risk_factor * 0.24) * horizon_factor
        volatility = np.clip(0.12 + (risk_factor * 0.35), 0.1, 0.5)

        distribution = np.random.normal(loc=mean_return, scale=volatility, size=iterations)

        success_threshold = 0.12
        success_probability = float(np.mean(distribution > success_threshold))
        failure_probability = float(1.0 - success_probability)

        blended_risk = float(np.clip((base_risk_score * 0.65) + (failure_probability * 100 * 0.35), 0, 100))
        confidence_level = float(np.clip(100 - (np.std(distribution) * 100), 55, 95))

        counts, bins = np.histogram(distribution, bins=24)

        return {
            "iterations": int(iterations),
            "success_probability": round(success_probability * 100, 2),
            "failure_probability": round(failure_probability * 100, 2),
            "risk_score": round(blended_risk, 2),
            "confidence_level": round(confidence_level, 2),
            "distribution": {
                "bins": [round(float(x), 4) for x in bins.tolist()],
                "counts": [int(x) for x in counts.tolist()],
            },
        }
