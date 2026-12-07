from fastapi import APIRouter, Depends, HTTPException, status, Request
from pydantic import BaseModel, EmailStr, field_validator
from typing import Optional
from app.core.database import get_db
from app.security.auth import (
    hash_password, verify_password, create_access_token,
    create_refresh_token, decode_token, get_current_user
)
from app.core.utils import now_utc, serialize_doc, generate_id, audit_log_entry
from bson import ObjectId
import logging

logger = logging.getLogger(__name__)
router = APIRouter()

VALID_ROLES = {"farmer", "laboratory", "admin", "staff", "shopkeeper"}


class LoginRequest(BaseModel):
    email: Optional[str] = None
    phone: Optional[str] = None
    password: str
    role: str

    @field_validator("role")
    @classmethod
    def validate_role(cls, v):
        if v not in VALID_ROLES:
            raise ValueError(f"Invalid role. Must be one of: {', '.join(VALID_ROLES)}")
        return v


class RefreshRequest(BaseModel):
    refresh_token: str


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str


@router.post("/login/{role}")
async def login(role: str, request: LoginRequest, db=Depends(get_db)):
    if role not in VALID_ROLES:
        raise HTTPException(status_code=400, detail="Invalid role")

    # Find user by email or phone
    query = {"role": role, "account_status": {"$ne": "deleted"}}
    if request.email:
        query["email"] = request.email.lower()
    elif request.phone:
        query["phone"] = request.phone
    else:
        raise HTTPException(status_code=400, detail="Email or phone required")

    user = await db.users.find_one(query)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")

    if not verify_password(request.password, user["password_hash"]):
        await db.audit_logs.insert_one(audit_log_entry(
            actor_user_id=str(user["_id"]),
            actor_role=role,
            action="login_failed",
            entity_type="user",
            entity_id=str(user["_id"]),
        ))
        raise HTTPException(status_code=401, detail="Invalid credentials")

    if user.get("account_status") != "active":
        raise HTTPException(
            status_code=403,
            detail=f"Account is {user.get('account_status', 'inactive')}. Please contact support."
        )

    # Create tokens
    token_data = {"sub": str(user["_id"]), "role": user["role"]}
    access_token = create_access_token(token_data)
    refresh_token = create_refresh_token(token_data)

    # Update last login
    await db.users.update_one(
        {"_id": user["_id"]},
        {"$set": {"last_login_at": now_utc()}}
    )

    await db.audit_logs.insert_one(audit_log_entry(
        actor_user_id=str(user["_id"]),
        actor_role=role,
        action="login_success",
        entity_type="user",
        entity_id=str(user["_id"]),
    ))

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "role": user["role"],
        "user_id": str(user["_id"]),
    }


@router.post("/refresh")
async def refresh_token(request: RefreshRequest, db=Depends(get_db)):
    payload = decode_token(request.refresh_token)
    if payload.get("type") != "refresh":
        raise HTTPException(status_code=401, detail="Invalid token type")

    user_id = payload.get("sub")
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    if not user or user.get("account_status") != "active":
        raise HTTPException(status_code=401, detail="User not found or inactive")

    token_data = {"sub": str(user["_id"]), "role": user["role"]}
    new_access_token = create_access_token(token_data)
    new_refresh_token = create_refresh_token(token_data)

    return {
        "access_token": new_access_token,
        "refresh_token": new_refresh_token,
        "token_type": "bearer",
    }


@router.get("/me")
async def get_me(current_user=Depends(get_current_user)):
    user = serialize_doc(current_user)
    user.pop("password_hash", None)
    return user


@router.post("/logout")
async def logout(current_user=Depends(get_current_user), db=Depends(get_db)):
    await db.audit_logs.insert_one(audit_log_entry(
        actor_user_id=str(current_user["_id"]),
        actor_role=current_user.get("role", ""),
        action="logout",
        entity_type="user",
        entity_id=str(current_user["_id"]),
    ))
    return {"message": "Logged out successfully"}


@router.post("/change-password")
async def change_password(
    request: ChangePasswordRequest,
    current_user=Depends(get_current_user),
    db=Depends(get_db),
):
    if not verify_password(request.current_password, current_user["password_hash"]):
        raise HTTPException(status_code=400, detail="Current password is incorrect")

    if len(request.new_password) < 8:
        raise HTTPException(status_code=400, detail="New password must be at least 8 characters")

    new_hash = hash_password(request.new_password)
    await db.users.update_one(
        {"_id": current_user["_id"]},
        {"$set": {"password_hash": new_hash, "updated_at": now_utc()}}
    )

    await db.audit_logs.insert_one(audit_log_entry(
        actor_user_id=str(current_user["_id"]),
        actor_role=current_user.get("role", ""),
        action="password_changed",
        entity_type="user",
        entity_id=str(current_user["_id"]),
    ))
    return {"message": "Password changed successfully"}

