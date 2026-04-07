import re

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from auth_utils import (
    build_auth_user_payload,
    create_access_token,
    get_current_auth_context,
    hash_password,
    verify_password,
)
from database import get_db
from models import Team, TeamMembership, User
from schemas import AuthResponse, LoginRequest, SignupRequest

router = APIRouter(prefix="/api", tags=["auth"])



def _slugify(value: str) -> str:
    slug = re.sub(r"[^a-zA-Z0-9]+", "-", value.strip().lower()).strip("-")
    return slug or "workspace"



def _generate_unique_team_slug(db: Session, base_slug: str) -> str:
    candidate = base_slug
    suffix = 1

    while db.query(Team).filter(Team.slug == candidate).first():
        suffix += 1
        candidate = f"{base_slug}-{suffix}"

    return candidate


@router.post("/signup", response_model=AuthResponse)
def signup(payload: SignupRequest, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email.lower()).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email is already registered")

    user = User(
        name=payload.name.strip(),
        email=payload.email.lower(),
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    db.flush()

    team_name = f"{user.name}'s Workspace"
    team_slug = _generate_unique_team_slug(db, _slugify(f"{user.name}-{user.id}"))

    team = Team(name=team_name, slug=team_slug, owner_id=user.id)
    db.add(team)
    db.flush()

    membership = TeamMembership(team_id=team.id, user_id=user.id, role="owner")
    db.add(membership)

    db.commit()
    db.refresh(user)
    db.refresh(membership)

    token = create_access_token(subject=user.email, team_id=team.id)

    return AuthResponse(
        access_token=token,
        user=build_auth_user_payload(user, membership),
    )


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")

    membership = (
        db.query(TeamMembership)
        .filter(TeamMembership.user_id == user.id)
        .order_by(TeamMembership.created_at.asc())
        .first()
    )
    if not membership:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="No workspace membership found")

    token = create_access_token(subject=user.email, team_id=membership.team_id)
    return AuthResponse(
        access_token=token,
        user=build_auth_user_payload(user, membership),
    )


@router.get("/me")
def me(auth=Depends(get_current_auth_context)):
    return {
        "user": build_auth_user_payload(auth.user, auth.membership),
    }
