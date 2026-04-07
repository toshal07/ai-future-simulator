from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from sqlalchemy.orm import Session

from auth_utils import AuthContext, get_current_auth_context
from database import get_db
from models import Simulation

router = APIRouter(prefix="/api", tags=["reports"])


@router.get("/report/{simulation_id}")
def generate_report(
    simulation_id: int,
    db: Session = Depends(get_db),
    auth: AuthContext = Depends(get_current_auth_context),
):
    simulation = (
        db.query(Simulation)
        .filter(Simulation.id == simulation_id, Simulation.team_id == auth.team.id)
        .first()
    )
    if not simulation:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Simulation not found")

    reports_dir = Path(__file__).resolve().parent.parent / "reports"
    reports_dir.mkdir(parents=True, exist_ok=True)
    output_path = reports_dir / f"decision_report_{simulation.id}.pdf"

    c = canvas.Canvas(str(output_path), pagesize=letter)
    _, height = letter

    cursor = height - 50
    lines = [
        "AI Future Simulator - Strategy Report",
        f"Workspace: {auth.team.name}",
        f"Simulation ID: {simulation.id}",
        f"Decision Type: {simulation.decision_type}",
        f"Location: {simulation.location}",
        f"Time Horizon: {simulation.time_horizon} months",
        f"Investment Amount: ${simulation.investment_amount}",
        "",
        "Decision Summary:",
        simulation.decision_description,
        "",
        "Risk Analysis:",
        f"Risk Score: {simulation.simulation_json.get('risk_score')}%",
        f"Failure Probability: {simulation.simulation_json.get('failure_probability')}%",
        "",
        "Market Insights:",
        simulation.analysis_json.get("market_potential", "N/A"),
        "",
        "Simulation Results:",
        f"Success Probability: {simulation.simulation_json.get('success_probability')}%",
        f"Confidence Level: {simulation.simulation_json.get('confidence_level')}%",
        "",
        "Strategy Recommendation:",
        simulation.analysis_json.get("recommendation_summary", "N/A"),
    ]

    c.setFont("Helvetica", 11)
    for raw_line in lines:
        if cursor < 50:
            c.showPage()
            c.setFont("Helvetica", 11)
            cursor = height - 50
        c.drawString(50, cursor, str(raw_line)[:110])
        cursor -= 18

    c.save()

    return FileResponse(
        path=str(output_path),
        media_type="application/pdf",
        filename=f"ai-future-simulator-report-{simulation.id}.pdf",
    )
