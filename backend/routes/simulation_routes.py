from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ai_engine import AIDecisionEngine
from auth_utils import AuthContext, get_current_auth_context, require_workspace_roles
from database import get_db
from models import Simulation
from n8n_alerts import send_risk_alert_to_n8n
from rag_engine import RAGEngine
from schemas import (
    SimulationListItem,
    SimulationRequest,
    SimulationResponse,
    SimulationsListResponse,
)
from simulation_engine import MonteCarloSimulationEngine

router = APIRouter(prefix="/api", tags=["simulation"])

rag_engine = RAGEngine()
ai_engine = AIDecisionEngine()
monte_carlo_engine = MonteCarloSimulationEngine()


@router.post("/simulate", response_model=SimulationResponse)
def simulate_decision(
    payload: SimulationRequest,
    db: Session = Depends(get_db),
    auth: AuthContext = Depends(require_workspace_roles("owner", "admin", "analyst")),
):
    query = (
        f"Decision type: {payload.decision_type}. "
        f"Location: {payload.location}. "
        f"Horizon: {payload.time_horizon} months. "
        f"Description: {payload.decision_description}"
    )
    context = rag_engine.retrieve_relevant_context(query)

    payload_dict = payload.model_dump()
    analysis = ai_engine.analyze_decision(payload_dict, context)

    simulation_result = monte_carlo_engine.run(
        opportunity_score=analysis["opportunity_score"],
        base_risk_score=analysis["risk_score"],
        time_horizon_months=payload.time_horizon,
        iterations=2000,
    )

    scenarios = ai_engine.generate_scenarios(payload_dict, simulation_result)

    insights = {
        "summary": analysis["recommendation_summary"],
        "key_insights": analysis.get("key_insights", []),
        "confidence_signal": "High confidence" if simulation_result["confidence_level"] >= 75 else "Moderate confidence",
    }

    record = Simulation(
        user_id=auth.user.id,
        team_id=auth.team.id,
        decision_type=payload.decision_type,
        investment_amount=Decimal(payload.investment_amount),
        location=payload.location,
        time_horizon=payload.time_horizon,
        decision_description=payload.decision_description,
        analysis_json=analysis,
        rag_context_json=context,
        simulation_json=simulation_result,
        scenarios_json=scenarios,
        insights_json=insights,
    )

    db.add(record)
    db.commit()
    db.refresh(record)

    alert_state = send_risk_alert_to_n8n(record, auth.user, auth.team)
    record.insights_json = {**record.insights_json, "n8n_alert": alert_state}
    db.add(record)
    db.commit()
    db.refresh(record)

    return SimulationResponse(
        id=record.id,
        team_id=record.team_id,
        created_by=auth.user.name,
        decision_type=record.decision_type,
        location=record.location,
        time_horizon=record.time_horizon,
        created_at=record.created_at,
        analysis=record.analysis_json,
        simulation=record.simulation_json,
        scenarios=record.scenarios_json,
        insights=record.insights_json,
        rag_context=record.rag_context_json,
    )


@router.get("/simulations", response_model=SimulationsListResponse)
def list_simulations(
    db: Session = Depends(get_db),
    auth: AuthContext = Depends(get_current_auth_context),
):
    rows = (
        db.query(Simulation)
        .filter(Simulation.team_id == auth.team.id)
        .order_by(Simulation.created_at.desc())
        .limit(100)
        .all()
    )

    items = [
        SimulationListItem(
            id=row.id,
            team_id=row.team_id,
            created_by=row.user.name if row.user else "Unknown",
            decision_type=row.decision_type,
            location=row.location,
            created_at=row.created_at,
            success_probability=float(row.simulation_json.get("success_probability", 0)),
            risk_score=float(row.simulation_json.get("risk_score", 0)),
        )
        for row in rows
    ]

    return SimulationsListResponse(simulations=items)


@router.get("/simulation/{simulation_id}", response_model=SimulationResponse)
def get_simulation(
    simulation_id: int,
    db: Session = Depends(get_db),
    auth: AuthContext = Depends(get_current_auth_context),
):
    row = (
        db.query(Simulation)
        .filter(Simulation.id == simulation_id, Simulation.team_id == auth.team.id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Simulation not found")

    return SimulationResponse(
        id=row.id,
        team_id=row.team_id,
        created_by=row.user.name if row.user else "Unknown",
        decision_type=row.decision_type,
        location=row.location,
        time_horizon=row.time_horizon,
        created_at=row.created_at,
        analysis=row.analysis_json,
        simulation=row.simulation_json,
        scenarios=row.scenarios_json,
        insights=row.insights_json,
        rag_context=row.rag_context_json,
    )
