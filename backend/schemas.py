from datetime import datetime
from decimal import Decimal
from typing import List, Optional

from pydantic import BaseModel, EmailStr, Field


class SignupRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class AuthUser(BaseModel):
    id: int
    name: str
    email: EmailStr
    team_id: int
    team_name: str
    role: str


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: AuthUser


class SimulationRequest(BaseModel):
    decision_type: str
    investment_amount: Decimal
    location: str
    time_horizon: int = Field(ge=1, le=120)
    decision_description: str = Field(min_length=10, max_length=4000)


class SimulationResponse(BaseModel):
    id: int
    team_id: int
    created_by: str
    decision_type: str
    location: str
    time_horizon: int
    created_at: datetime
    analysis: dict
    simulation: dict
    scenarios: dict
    insights: dict
    rag_context: List[str]


class SimulationListItem(BaseModel):
    id: int
    team_id: int
    created_by: str
    decision_type: str
    location: str
    created_at: datetime
    success_probability: float
    risk_score: float


class SimulationsListResponse(BaseModel):
    simulations: List[SimulationListItem]


class WorkspaceSummary(BaseModel):
    id: int
    name: str
    slug: str
    role: str


class WorkspaceMember(BaseModel):
    id: int
    user_id: int
    name: str
    email: EmailStr
    role: str
    created_at: datetime


class WorkspaceInvite(BaseModel):
    id: int
    email: EmailStr
    role: str
    status: str
    token: str
    created_at: datetime
    expires_at: datetime
    invite_url: Optional[str] = None


class WorkspaceResponse(BaseModel):
    current_workspace: WorkspaceSummary
    workspaces: List[WorkspaceSummary]
    members: List[WorkspaceMember]
    pending_invites: List[WorkspaceInvite]


class WorkspaceSwitchRequest(BaseModel):
    team_id: int


class WorkspaceCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=160)


class InviteMemberRequest(BaseModel):
    email: EmailStr
    role: str = Field(pattern="^(admin|analyst|viewer)$")


class InviteAcceptRequest(BaseModel):
    token: str = Field(min_length=10, max_length=255)


class MemberRoleUpdateRequest(BaseModel):
    role: str = Field(pattern="^(admin|analyst|viewer)$")
