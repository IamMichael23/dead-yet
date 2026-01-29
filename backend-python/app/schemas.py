from pydantic import BaseModel, EmailStr
from datetime import datetime
from typing import Optional, List


# Auth
class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: Optional[str] = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class Token(BaseModel):
    token: str
    user: "UserOut"


class UserOut(BaseModel):
    id: str
    email: str
    name: Optional[str] = None

    class Config:
        from_attributes = True


# User Settings
class UserSettings(BaseModel):
    id: str
    email: str
    name: Optional[str] = None
    check_in_enabled: bool
    check_in_time: str
    grace_period_mins: int
    check_in_days: str
    last_check_in: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True


class SettingsUpdate(BaseModel):
    name: Optional[str] = None
    check_in_enabled: Optional[bool] = None
    check_in_time: Optional[str] = None
    grace_period_mins: Optional[int] = None
    check_in_days: Optional[List[int]] = None


# Contacts
class ContactCreate(BaseModel):
    name: str
    email: EmailStr
    phone: Optional[str] = None
    relationship: Optional[str] = None


class ContactUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    relationship: Optional[str] = None


class ContactOut(BaseModel):
    id: str
    name: str
    email: str
    phone: Optional[str] = None
    relationship: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


# Check-ins
class CheckInCreate(BaseModel):
    source: str = "app"


class CheckInOut(BaseModel):
    id: str
    timestamp: datetime
    source: str

    class Config:
        from_attributes = True


class CheckInStatus(BaseModel):
    check_in_enabled: bool
    last_check_in: Optional[datetime] = None
    next_check_in: datetime
    grace_period_mins: int
    is_overdue: bool
    contact_count: int
    alert_sent_at: Optional[datetime] = None


# Update forward references
Token.model_rebuild()
