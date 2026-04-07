import os
import re
import secrets
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from auth_utils import (
    AuthContext,
    build_auth_user_payload,
    create_access_token,
    get_current_auth_context,
    require_workspace_roles,
)
from database import get_db
from models import Team, TeamInvite, TeamMembership, User
from schemas import (
    AuthResponse,
    InviteAcceptRequest,
    InviteMemberRequest,
    MemberRoleUpdateRequest,
    WorkspaceCreateRequest,
    WorkspaceInvite,
    WorkspaceMember,
    WorkspaceResponse,
    WorkspaceSummary,
    WorkspaceSwitchRequest,
)

router = APIRouter(prefix="/api", tags=["workspace"])

INVITE_EXPIRY_DAYS = int(os.getenv("INVITE_EXPIRY_DAYS", "7"))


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


def _workspace_summary(membership: TeamMembership) -> WorkspaceSummary:
    return WorkspaceSummary(
        id=membership.team.id,
        name=membership.team.name,
        slug=membership.team.slug,
        role=membership.role,
    )


def _workspace_member(member: TeamMembership) -> WorkspaceMember:
    return WorkspaceMember(
        id=member.id,
        user_id=member.user_id,
        name=member.user.name,
        email=member.user.email,
        role=member.role,
        created_at=member.created_at,
    )


def _invite_base_url() -> str:
    frontend_url = os.getenv("FRONTEND_URL", "http://localhost:3000").rstrip("/")
    return f"{frontend_url}/invite"


def _workspace_invite(invite: TeamInvite) -> WorkspaceInvite:
    return WorkspaceInvite(
        id=invite.id,
        email=invite.email,
        role=invite.role,
        status=invite.status,
        token=invite.token,
        created_at=invite.created_at,
        expires_at=invite.expires_at,
        invite_url=f"{_invite_base_url()}?token={invite.token}",
    )


@router.get("/workspace", response_model=WorkspaceResponse)
def get_workspace(
    db: Session = Depends(get_db),
    auth: AuthContext = Depends(get_current_auth_context),
):
    memberships = (
        db.query(TeamMembership)
        .filter(TeamMembership.user_id == auth.user.id)
        .order_by(TeamMembership.created_at.asc())
        .all()
    )

    members = (
        db.query(TeamMembership)
        .filter(TeamMembership.team_id == auth.team.id)
        .order_by(TeamMembership.created_at.asc())
        .all()
    )

    now = datetime.now(timezone.utc)
    pending_invites = (
        db.query(TeamInvite)
        .filter(
            TeamInvite.team_id == auth.team.id,
            TeamInvite.status == "pending",
            TeamInvite.expires_at >= now,
        )
        .order_by(TeamInvite.created_at.desc())
        .all()
    )

    return WorkspaceResponse(
        current_workspace=_workspace_summary(auth.membership),
        workspaces=[_workspace_summary(membership) for membership in memberships],
        members=[_workspace_member(member) for member in members],
        pending_invites=[_workspace_invite(invite) for invite in pending_invites],
    )


@router.post("/workspace/switch", response_model=AuthResponse)
def switch_workspace(
    payload: WorkspaceSwitchRequest,
    db: Session = Depends(get_db),
    auth: AuthContext = Depends(get_current_auth_context),
):
    membership = (
        db.query(TeamMembership)
        .filter(
            TeamMembership.user_id == auth.user.id,
            TeamMembership.team_id == payload.team_id,
        )
        .first()
    )

    if not membership:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workspace membership not found")

    token = create_access_token(subject=auth.user.email, team_id=membership.team_id)
    return AuthResponse(
        access_token=token,
        user=build_auth_user_payload(auth.user, membership),
    )


@router.post("/workspace/create", response_model=AuthResponse)
def create_workspace(
    payload: WorkspaceCreateRequest,
    db: Session = Depends(get_db),
    auth: AuthContext = Depends(get_current_auth_context),
):
    normalized_name = payload.name.strip()
    if len(normalized_name) < 2:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Workspace name is too short")

    team = Team(
        name=normalized_name,
        slug=_generate_unique_team_slug(db, _slugify(f"{normalized_name}-{auth.user.id}")),
        owner_id=auth.user.id,
    )
    db.add(team)
    db.flush()

    membership = TeamMembership(team_id=team.id, user_id=auth.user.id, role="owner")
    db.add(membership)

    db.commit()
    db.refresh(membership)

    token = create_access_token(subject=auth.user.email, team_id=team.id)
    return AuthResponse(
        access_token=token,
        user=build_auth_user_payload(auth.user, membership),
    )


@router.post("/workspace/invite", response_model=WorkspaceInvite)
def invite_member(
    payload: InviteMemberRequest,
    db: Session = Depends(get_db),
    auth: AuthContext = Depends(require_workspace_roles("owner", "admin")),
):
    if payload.role == "owner":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot invite with owner role")

    normalized_email = payload.email.lower()

    existing_membership = (
        db.query(TeamMembership)
        .join(User, TeamMembership.user_id == User.id)
        .filter(
            TeamMembership.team_id == auth.team.id,
            User.email == normalized_email,
        )
        .first()
    )
    if existing_membership:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="User is already a workspace member. Update their role instead.",
        )

    existing_invites = (
        db.query(TeamInvite)
        .filter(
            TeamInvite.team_id == auth.team.id,
            TeamInvite.email == normalized_email,
            TeamInvite.status == "pending",
        )
        .all()
    )
    for existing in existing_invites:
        existing.status = "revoked"

    invite = TeamInvite(
        team_id=auth.team.id,
        email=normalized_email,
        role=payload.role,
        token=secrets.token_urlsafe(32),
        invited_by_user_id=auth.user.id,
        status="pending",
        expires_at=datetime.now(timezone.utc) + timedelta(days=INVITE_EXPIRY_DAYS),
    )
    db.add(invite)

    db.commit()
    db.refresh(invite)

    return _workspace_invite(invite)


@router.get("/workspace/invite/{token}", response_model=WorkspaceInvite)
def get_invite_by_token(
    token: str,
    db: Session = Depends(get_db),
):
    invite = db.query(TeamInvite).filter(TeamInvite.token == token).first()
    if not invite:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invite not found")

    now = datetime.now(timezone.utc)
    if invite.status != "pending":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invite is no longer active")

    if invite.expires_at < now:
        invite.status = "expired"
        db.add(invite)
        db.commit()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invite has expired")

    return _workspace_invite(invite)


@router.post("/workspace/invite/accept", response_model=AuthResponse)
def accept_invite(
    payload: InviteAcceptRequest,
    db: Session = Depends(get_db),
    auth: AuthContext = Depends(get_current_auth_context),
):
    invite = db.query(TeamInvite).filter(TeamInvite.token == payload.token).first()
    if not invite:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invite not found")

    if invite.status != "pending":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invite is no longer active")

    now = datetime.now(timezone.utc)
    if invite.expires_at < now:
        invite.status = "expired"
        db.add(invite)
        db.commit()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invite has expired")

    if auth.user.email.lower() != invite.email.lower():
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This invite is tied to a different email address",
        )

    membership = (
        db.query(TeamMembership)
        .filter(
            TeamMembership.team_id == invite.team_id,
            TeamMembership.user_id == auth.user.id,
        )
        .first()
    )

    if membership:
        if membership.role != "owner":
            membership.role = invite.role
    else:
        membership = TeamMembership(
            team_id=invite.team_id,
            user_id=auth.user.id,
            role=invite.role,
        )
        db.add(membership)

    invite.status = "accepted"
    invite.accepted_by_user_id = auth.user.id
    invite.accepted_at = now
    db.add(invite)

    db.commit()
    db.refresh(membership)

    token = create_access_token(subject=auth.user.email, team_id=invite.team_id)
    return AuthResponse(
        access_token=token,
        user=build_auth_user_payload(auth.user, membership),
    )


@router.patch("/workspace/member/{membership_id}", response_model=WorkspaceMember)
def update_workspace_member_role(
    membership_id: int,
    payload: MemberRoleUpdateRequest,
    db: Session = Depends(get_db),
    auth: AuthContext = Depends(require_workspace_roles("owner", "admin")),
):
    membership = (
        db.query(TeamMembership)
        .filter(
            TeamMembership.id == membership_id,
            TeamMembership.team_id == auth.team.id,
        )
        .first()
    )
    if not membership:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Member not found")

    if membership.role == "owner":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Owner role cannot be changed from this endpoint",
        )

    if auth.role != "owner" and membership.role == "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only owners can change admin roles",
        )

    membership.role = payload.role
    db.add(membership)
    db.commit()
    db.refresh(membership)

    return _workspace_member(membership)


@router.delete("/workspace/member/{membership_id}")
def remove_workspace_member(
    membership_id: int,
    db: Session = Depends(get_db),
    auth: AuthContext = Depends(require_workspace_roles("owner", "admin")),
):
    membership = (
        db.query(TeamMembership)
        .filter(
            TeamMembership.id == membership_id,
            TeamMembership.team_id == auth.team.id,
        )
        .first()
    )
    if not membership:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Member not found")

    if membership.role == "owner":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Owner cannot be removed from workspace",
        )

    if membership.user_id == auth.user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Use role switching instead of removing yourself",
        )

    if auth.role != "owner" and membership.role == "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only owners can remove admins",
        )

    db.delete(membership)
    db.commit()

    return {"detail": "Member removed"}
