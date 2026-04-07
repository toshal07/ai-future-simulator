import os
from datetime import datetime, timezone
from typing import Dict

import requests

from models import Simulation, Team, User



def _risk_threshold() -> float:
    raw = os.getenv("ALERT_RISK_THRESHOLD", "70")
    try:
        return float(raw)
    except ValueError:
        return 70.0



def send_risk_alert_to_n8n(simulation: Simulation, user: User, team: Team) -> Dict:
    webhook_url = os.getenv("N8N_WEBHOOK_URL", "").strip()
    threshold = _risk_threshold()
    risk_score = float(simulation.simulation_json.get("risk_score", 0))

    if not webhook_url:
        return {
            "attempted": False,
            "sent": False,
            "reason": "N8N_WEBHOOK_URL not configured",
            "threshold": threshold,
            "risk_score": risk_score,
        }

    if risk_score < threshold:
        return {
            "attempted": False,
            "sent": False,
            "reason": "Risk score below threshold",
            "threshold": threshold,
            "risk_score": risk_score,
        }

    payload = {
        "event": "high_risk_simulation",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "simulation": {
            "id": simulation.id,
            "decision_type": simulation.decision_type,
            "location": simulation.location,
            "time_horizon": simulation.time_horizon,
            "success_probability": simulation.simulation_json.get("success_probability"),
            "failure_probability": simulation.simulation_json.get("failure_probability"),
            "risk_score": risk_score,
            "confidence_level": simulation.simulation_json.get("confidence_level"),
        },
        "workspace": {
            "id": team.id,
            "name": team.name,
            "slug": team.slug,
        },
        "triggered_by": {
            "id": user.id,
            "name": user.name,
            "email": user.email,
        },
    }

    try:
        response = requests.post(webhook_url, json=payload, timeout=6)
        response.raise_for_status()
        return {
            "attempted": True,
            "sent": True,
            "reason": "Alert delivered to n8n",
            "status_code": response.status_code,
            "threshold": threshold,
            "risk_score": risk_score,
        }
    except Exception as exc:  # pragma: no cover
        return {
            "attempted": True,
            "sent": False,
            "reason": f"Alert delivery failed: {exc}",
            "threshold": threshold,
            "risk_score": risk_score,
        }
