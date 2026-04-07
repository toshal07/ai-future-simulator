import os
import sys
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

CURRENT_DIR = Path(__file__).resolve().parent
if str(CURRENT_DIR) not in sys.path:
    sys.path.append(str(CURRENT_DIR))

load_dotenv(CURRENT_DIR / ".env")

from database import Base, engine  # noqa: E402
from routes.auth_routes import router as auth_router  # noqa: E402
from routes.report_routes import router as report_router  # noqa: E402
from routes.simulation_routes import router as simulation_router  # noqa: E402
from routes.workspace_routes import router as workspace_router  # noqa: E402

app = FastAPI(title="AI Future Simulator API", version="1.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        os.getenv("FRONTEND_URL", "http://localhost:3000"),
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(workspace_router)
app.include_router(simulation_router)
app.include_router(report_router)


@app.on_event("startup")
def startup_event() -> None:
    # Keep local development simple while also supporting Alembic migrations.
    Base.metadata.create_all(bind=engine)


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
