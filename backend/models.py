from sqlalchemy import (
    JSON,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import relationship

from database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    simulations = relationship("Simulation", back_populates="user", cascade="all, delete-orphan")
    owned_teams = relationship("Team", back_populates="owner", foreign_keys="Team.owner_id")
    memberships = relationship("TeamMembership", back_populates="user", cascade="all, delete-orphan")
    sent_invites = relationship(
        "TeamInvite",
        back_populates="invited_by",
        foreign_keys="TeamInvite.invited_by_user_id",
    )
    accepted_invites = relationship(
        "TeamInvite",
        back_populates="accepted_by",
        foreign_keys="TeamInvite.accepted_by_user_id",
    )


class Team(Base):
    __tablename__ = "teams"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(160), nullable=False)
    slug = Column(String(180), unique=True, index=True, nullable=False)
    owner_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    owner = relationship("User", back_populates="owned_teams", foreign_keys=[owner_id])
    memberships = relationship("TeamMembership", back_populates="team", cascade="all, delete-orphan")
    invites = relationship("TeamInvite", back_populates="team", cascade="all, delete-orphan")
    simulations = relationship("Simulation", back_populates="team", cascade="all, delete-orphan")


class TeamMembership(Base):
    __tablename__ = "team_memberships"

    id = Column(Integer, primary_key=True, index=True)
    team_id = Column(Integer, ForeignKey("teams.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    role = Column(String(24), nullable=False, default="viewer")
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    __table_args__ = (UniqueConstraint("team_id", "user_id", name="uq_team_membership"),)

    team = relationship("Team", back_populates="memberships")
    user = relationship("User", back_populates="memberships")


class TeamInvite(Base):
    __tablename__ = "team_invites"

    id = Column(Integer, primary_key=True, index=True)
    team_id = Column(Integer, ForeignKey("teams.id", ondelete="CASCADE"), nullable=False, index=True)
    email = Column(String(255), nullable=False, index=True)
    role = Column(String(24), nullable=False, default="viewer")
    token = Column(String(255), nullable=False, unique=True, index=True)
    invited_by_user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    accepted_by_user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    status = Column(String(24), nullable=False, default="pending")
    expires_at = Column(DateTime(timezone=True), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    accepted_at = Column(DateTime(timezone=True), nullable=True)

    team = relationship("Team", back_populates="invites")
    invited_by = relationship(
        "User",
        back_populates="sent_invites",
        foreign_keys=[invited_by_user_id],
    )
    accepted_by = relationship(
        "User",
        back_populates="accepted_invites",
        foreign_keys=[accepted_by_user_id],
    )


class Simulation(Base):
    __tablename__ = "simulations"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    team_id = Column(Integer, ForeignKey("teams.id", ondelete="CASCADE"), nullable=False, index=True)
    decision_type = Column(String(120), nullable=False)
    investment_amount = Column(Numeric(14, 2), nullable=False)
    location = Column(String(120), nullable=False)
    time_horizon = Column(Integer, nullable=False)
    decision_description = Column(Text, nullable=False)

    analysis_json = Column(JSON, nullable=False)
    rag_context_json = Column(JSON, nullable=False)
    simulation_json = Column(JSON, nullable=False)
    scenarios_json = Column(JSON, nullable=False)
    insights_json = Column(JSON, nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    user = relationship("User", back_populates="simulations")
    team = relationship("Team", back_populates="simulations")
