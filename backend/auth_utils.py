import os
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import Callable, Optional

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy.orm import Session

from database import get_db
from models import Team, TeamMembership, User

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/login")

SECRET_KEY = os.getenv("JWT_SECRET", "change-me-in-env")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "480"))


@dataclass
class AuthContext:
    user: User
    team: Team
    role: str
    membership: TeamMembership



def hash_password(password: str) -> str:
    return pwd_context.hash(password)



def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)



def create_access_token(
    subject: str,
    team_id: Optional[int] = None,
    expires_delta: Optional[timedelta] = None,
) -> str:
    expire = datetime.now(timezone.utc) + (
        expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    payload = {"sub": subject, "exp": expire}
    if team_id is not None:
        payload["team_id"] = team_id
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)



def build_auth_user_payload(user: User, membership: TeamMembership) -> dict:
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "team_id": membership.team_id,
        "team_name": membership.team.name,
        "role": membership.role,
    }



def _resolve_membership(db: Session, user_id: int, preferred_team_id: Optional[int]) -> Optional[TeamMembership]:
    query = db.query(TeamMembership).filter(TeamMembership.user_id == user_id)

    if preferred_team_id is not None:
        preferred = query.filter(TeamMembership.team_id == preferred_team_id).first()
        if preferred:
            return preferred

    return query.order_by(TeamMembership.created_at.asc()).first()



def get_current_auth_context(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> AuthContext:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: Optional[str] = payload.get("sub")
        team_id: Optional[int] = payload.get("team_id")
        if not email:
            raise credentials_exception
    except JWTError as exc:
        raise credentials_exception from exc

    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise credentials_exception

    membership = _resolve_membership(db, user.id, team_id)
    if not membership:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="No workspace membership found for this user",
        )

    return AuthContext(
        user=user,
        team=membership.team,
        role=membership.role,
        membership=membership,
    )



def get_current_user(auth: AuthContext = Depends(get_current_auth_context)) -> User:
    return auth.user



def require_workspace_roles(*allowed_roles: str) -> Callable:
    def dependency(auth: AuthContext = Depends(get_current_auth_context)) -> AuthContext:
        if auth.role not in allowed_roles:
            allowed = ", ".join(allowed_roles)
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Workspace role '{auth.role}' is not allowed. Required: {allowed}.",
            )
        return auth

    return dependency
