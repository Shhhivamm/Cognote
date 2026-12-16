import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserRegister(BaseModel):
    """Input required to create a new user account."""
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    full_name: str | None = Field(default=None, max_length=120)


class UserLogin(BaseModel):
    """Credentials supplied when a user signs in."""
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    """Safe user representation that never exposes the password hash."""
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: EmailStr
    full_name: str | None
    created_at: datetime


class TokenResponse(BaseModel):
    """Authentication response containing a bearer token and user profile."""
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

"""Validated request and response schemas for authentication endpoints."""

