from sqlalchemy import Column, String, Boolean, Integer, DateTime, ForeignKey
from sqlalchemy.orm import relationship as orm_relationship
from sqlalchemy.sql import func
from ..database import Base
import uuid


def generate_uuid():
    return str(uuid.uuid4())


class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=generate_uuid)
    email = Column(String, unique=True, nullable=False, index=True)
    password_hash = Column(String, nullable=False)
    name = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Check-in settings
    check_in_enabled = Column(Boolean, default=False)
    check_in_time = Column(String, default="09:00")  # HH:MM
    grace_period_mins = Column(Integer, default=60)
    check_in_days = Column(String, default="0,1,2,3,4,5,6")  # Comma-separated

    # Status
    last_check_in = Column(DateTime(timezone=True), nullable=True)
    alert_sent_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    contacts = orm_relationship("EmergencyContact", back_populates="user", cascade="all, delete-orphan")
    check_ins = orm_relationship("CheckIn", back_populates="user", cascade="all, delete-orphan")


class EmergencyContact(Base):
    __tablename__ = "emergency_contacts"

    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    name = Column(String, nullable=False)
    email = Column(String, nullable=False)
    phone = Column(String, nullable=True)
    relationship = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = orm_relationship("User", back_populates="contacts")


class CheckIn(Base):
    __tablename__ = "check_ins"

    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    timestamp = Column(DateTime(timezone=True), server_default=func.now())
    source = Column(String, default="app")  # app, api, panic

    user = orm_relationship("User", back_populates="check_ins")
