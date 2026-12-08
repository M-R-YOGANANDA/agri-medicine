"""
FastAPI Mobile Router for AgriBot Android Companion App
Mount inside backend/app/main.py under prefix="/internal/mobile".
Compatible with existing auth.py, farmers.py, database.py, and utils.py.
"""

from datetime import datetime, timezone
import os
from typing import Dict, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field, field_validator
from bson import ObjectId

from app.core.database import get_db
from app.core.utils import audit_log_entry, generate_id, now_utc
from app.security.auth import (
    create_access_token,
    create_refresh_token,
    require_roles,
    verify_password,
)

router = APIRouter()

VALID_LANGUAGES = {"kn", "en", "hi", "te"}


class MobileLoginRequest(BaseModel):
    username: str
    password: str
    preferred_language: str = "en"
    device_id: Optional[str] = None
    fcm_token: Optional[str] = None

    @field_validator("preferred_language")
    @classmethod
    def validate_language(cls, value: str) -> str:
        lang = value.strip().lower()
        return lang if lang in VALID_LANGUAGES else "en"


class DeviceRegisterRequest(BaseModel):
    device_id: str = Field(..., min_length=4, max_length=128)
    fcm_token: str = Field(..., min_length=8, max_length=4096)
    platform: str = "android"
    app_version: str = "1.0.0"
    device_model: str = ""
    preferred_language: str = "en"


class TokenUpdateRequest(BaseModel):
    device_id: str = Field(..., min_length=4, max_length=128)
    fcm_token: str = Field(..., min_length=8, max_length=4096)


class LanguageUpdateRequest(BaseModel):
    device_id: Optional[str] = None
    preferred_language: str

    @field_validator("preferred_language")
    @classmethod
    def validate_language(cls, value: str) -> str:
        lang = value.strip().lower()
        if lang not in VALID_LANGUAGES:
            raise ValueError(f"Unsupported language: {value}. Must be one of {VALID_LANGUAGES}")
        return lang


class AcknowledgeAlertRequest(BaseModel):
    acknowledged_at: Optional[str] = None
    language_code: str = "en"
    device_id: Optional[str] = None
    source: str = "android_dashboard"


class DeliveryAckRequest(BaseModel):
    delivered_at: Optional[str] = None
    device_id: Optional[str] = None
    channel: str = "fcm"


async def _resolve_farmer_record(db, user_id: str) -> Dict:
    farmer = await db.farmers.find_one({"user_id": user_id})
    if not farmer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Farmer profile not found for this account",
        )
    return farmer


def _extract_farmer_id(farmer: Dict) -> str:
    return farmer.get("farmer_id") or str(farmer["_id"])


def _serialize_mobile_alert(doc: Dict) -> Dict:
    created_at = doc.get("created_at")
    expires_at = doc.get("expires_at")
    ack_at = doc.get("acknowledged_at")
    return {
        "alert_id": doc["alert_id"],
        "farmer_id": doc["farmer_id"],
        "field_id": doc.get("field_id"),
        "field_name": doc.get("field_name"),
        "crop_name": doc.get("crop_name"),
        "alert_type": doc["alert_type"],
        "priority": doc.get("priority", "INFO"),
        "status": doc.get("status", "ACTIVE"),
        "title": doc.get("title", {}),
        "message": doc.get("message", {}),
        "voice_text": doc.get("voice_text", {}),
        "created_at": created_at.isoformat() if isinstance(created_at, datetime) else str(created_at),
        "expires_at": expires_at.isoformat() if isinstance(expires_at, datetime) else expires_at,
        "requires_acknowledgment": bool(doc.get("requires_acknowledgment", True)),
        "acknowledged": bool(doc.get("acknowledged", False)),
        "acknowledged_at": ack_at.isoformat() if isinstance(ack_at, datetime) else ack_at,
        "repeat_interval_minutes": doc.get("repeat_interval_minutes"),
    }


@router.post("/login")
async def mobile_login(request: MobileLoginRequest, db=Depends(get_db)):
    identifier = request.username.strip()
    if not identifier or not request.password:
        raise HTTPException(status_code=400, detail="Username and password are required")

    query = {
        "role": "farmer",
        "account_status": {"$ne": "deleted"},
        "$or": [
            {"email": identifier.lower()},
            {"phone": identifier},
        ],
    }
    user = await db.users.find_one(query)
    if not user or not verify_password(request.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    if user.get("account_status") != "active":
        raise HTTPException(
            status_code=403,
            detail=f"Account is {user.get('account_status', 'inactive')}. Please contact support.",
        )

    user_id = str(user["_id"])
    farmer = await _resolve_farmer_record(db, user_id)
    farmer_id = _extract_farmer_id(farmer)

    await db.users.update_one(
        {"_id": user["_id"]},
        {"$set": {"last_login_at": now_utc()}},
    )
    await db.farmers.update_one(
        {"_id": farmer["_id"]},
        {"$set": {"preferred_language": request.preferred_language, "updated_at": now_utc()}},
    )

    if request.device_id and request.fcm_token:
        await db.mobile_devices.update_one(
            {"user_id": user_id, "device_id": request.device_id},
            {
                "$set": {
                    "user_id": user_id,
                    "farmer_id": farmer_id,
                    "device_id": request.device_id,
                    "fcm_token": request.fcm_token,
                    "platform": "android",
                    "preferred_language": request.preferred_language,
                    "active": True,
                    "updated_at": now_utc(),
                },
                "$setOnInsert": {"created_at": now_utc()},
            },
            upsert=True,
        )

    token_data = {"sub": user_id, "role": "farmer"}
    access_token = create_access_token(token_data)
    refresh_token = create_refresh_token(token_data)

    await db.audit_logs.insert_one(
        audit_log_entry(
            actor_user_id=user_id,
            actor_role="farmer",
            action="mobile_login_success",
            entity_type="user",
            entity_id=user_id,
        )
    )

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "user_id": user_id,
        "farmer_id": farmer_id,
        "full_name": user.get("full_name") or farmer.get("full_name") or "",
        "preferred_language": request.preferred_language,
        "role": "farmer",
    }


@router.get("/profile")
async def get_mobile_profile(
    current_user=Depends(require_roles("farmer")),
    db=Depends(get_db),
):
    user_id = str(current_user["_id"])
    farmer = await _resolve_farmer_record(db, user_id)
    return {
        "user_id": user_id,
        "farmer_id": _extract_farmer_id(farmer),
        "full_name": current_user.get("full_name") or farmer.get("full_name") or "",
        "phone": current_user.get("phone"),
        "email": current_user.get("email"),
        "preferred_language": farmer.get("preferred_language", "en"),
        "verification_status": farmer.get("verification_status", "pending"),
    }


@router.post("/device/register")
async def register_device(
    request: DeviceRegisterRequest,
    current_user=Depends(require_roles("farmer")),
    db=Depends(get_db),
):
    user_id = str(current_user["_id"])
    farmer = await _resolve_farmer_record(db, user_id)
    farmer_id = _extract_farmer_id(farmer)
    lang = request.preferred_language if request.preferred_language in VALID_LANGUAGES else "en"

    await db.mobile_devices.update_one(
        {"user_id": user_id, "device_id": request.device_id},
        {
            "$set": {
                "user_id": user_id,
                "farmer_id": farmer_id,
                "device_id": request.device_id,
                "fcm_token": request.fcm_token,
                "platform": request.platform,
                "app_version": request.app_version,
                "device_model": request.device_model,
                "preferred_language": lang,
                "active": True,
                "updated_at": now_utc(),
            },
            "$setOnInsert": {"created_at": now_utc()},
        },
        upsert=True,
    )
    return {"status": "ok", "message": "Device registered for AgriBot alerts"}


@router.post("/device/update-token")
async def update_device_token(
    request: TokenUpdateRequest,
    current_user=Depends(require_roles("farmer")),
    db=Depends(get_db),
):
    user_id = str(current_user["_id"])
    farmer = await _resolve_farmer_record(db, user_id)
    farmer_id = _extract_farmer_id(farmer)

    await db.mobile_devices.update_one(
        {"user_id": user_id, "device_id": request.device_id},
        {
            "$set": {
                "user_id": user_id,
                "farmer_id": farmer_id,
                "device_id": request.device_id,
                "fcm_token": request.fcm_token,
                "active": True,
                "updated_at": now_utc(),
            },
            "$setOnInsert": {"created_at": now_utc()},
        },
        upsert=True,
    )
    return {"status": "ok", "message": "FCM token updated"}


@router.post("/device/update-language")
async def update_device_language(
    request: LanguageUpdateRequest,
    current_user=Depends(require_roles("farmer")),
    db=Depends(get_db),
):
    user_id = str(current_user["_id"])
    farmer = await _resolve_farmer_record(db, user_id)

    await db.farmers.update_one(
        {"_id": farmer["_id"]},
        {"$set": {"preferred_language": request.preferred_language, "updated_at": now_utc()}},
    )
    device_filter = {"user_id": user_id}
    if request.device_id:
        device_filter["device_id"] = request.device_id
    await db.mobile_devices.update_many(
        device_filter,
        {"$set": {"preferred_language": request.preferred_language, "updated_at": now_utc()}},
    )
    return {"status": "ok", "message": "Preferred language updated"}


@router.get("/alerts")
async def get_mobile_alerts(
    current_user=Depends(require_roles("farmer")),
    db=Depends(get_db),
):
    user_id = str(current_user["_id"])
    farmer = await _resolve_farmer_record(db, user_id)
    farmer_id = _extract_farmer_id(farmer)

    docs = await db.mobile_alerts.find(
        {"farmer_id": farmer_id, "status": {"$ne": "CANCELLED"}}
    ).sort("created_at", -1).limit(100).to_list(100)

    alerts = [_serialize_mobile_alert(doc) for doc in docs]
    active_count = sum(1 for item in alerts if item["status"] == "ACTIVE" and not item["acknowledged"])
    return {"alerts": alerts, "total": len(alerts), "active_count": active_count}


@router.get("/alerts/active")
async def get_active_mobile_alerts(
    current_user=Depends(require_roles("farmer")),
    db=Depends(get_db),
):
    user_id = str(current_user["_id"])
    farmer = await _resolve_farmer_record(db, user_id)
    farmer_id = _extract_farmer_id(farmer)
    now = now_utc()

    docs = await db.mobile_alerts.find(
        {
            "farmer_id": farmer_id,
            "status": "ACTIVE",
            "acknowledged": False,
            "$or": [{"expires_at": None}, {"expires_at": {"$gt": now}}],
        }
    ).sort("created_at", -1).limit(100).to_list(100)

    alerts = [_serialize_mobile_alert(doc) for doc in docs]
    return {"alerts": alerts, "total": len(alerts), "active_count": len(alerts)}


@router.post("/alerts/{alert_id}/delivered")
async def mark_alert_delivered(
    alert_id: str,
    request: DeliveryAckRequest,
    current_user=Depends(require_roles("farmer")),
    db=Depends(get_db),
):
    user_id = str(current_user["_id"])
    farmer = await _resolve_farmer_record(db, user_id)
    farmer_id = _extract_farmer_id(farmer)

    result = await db.mobile_alerts.update_one(
        {"alert_id": alert_id, "farmer_id": farmer_id},
        {
            "$set": {
                "delivery_status": "DELIVERED",
                "delivered_at": now_utc(),
                "delivery_channel": request.channel,
                "delivered_device_id": request.device_id,
            }
        },
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Alert not found for farmer")
    return {"status": "ok", "message": "Delivery recorded (not yet acknowledged)"}


@router.post("/alerts/{alert_id}/acknowledge")
async def acknowledge_mobile_alert(
    alert_id: str,
    request: AcknowledgeAlertRequest,
    current_user=Depends(require_roles("farmer")),
    db=Depends(get_db),
):
    user_id = str(current_user["_id"])
    farmer = await _resolve_farmer_record(db, user_id)
    farmer_id = _extract_farmer_id(farmer)

    alert_doc = await db.mobile_alerts.find_one({"alert_id": alert_id, "farmer_id": farmer_id})
    if not alert_doc:
        raise HTTPException(status_code=404, detail="Alert not found for farmer")

    ack_time = now_utc()
    await db.mobile_alerts.update_one(
        {"alert_id": alert_id, "farmer_id": farmer_id},
        {
            "$set": {
                "acknowledged": True,
                "acknowledged_at": ack_time,
                "status": "ACKNOWLEDGED",
                "delivery_status": "ACKNOWLEDGED",
                "acknowledged_language": request.language_code,
                "acknowledged_device_id": request.device_id,
                "acknowledged_source": request.source,
                "updated_at": ack_time,
            }
        },
    )

    await db.audit_logs.insert_one(
        audit_log_entry(
            actor_user_id=user_id,
            actor_role="farmer",
            action="mobile_alert_acknowledged",
            entity_type="mobile_alert",
            entity_id=alert_id,
            new_values={"source": request.source, "language": request.language_code},
        )
    )
    return {"status": "ok", "message": "Alert acknowledged"}


@router.get("/config")
async def get_mobile_config(
    current_user=Depends(require_roles("farmer")),
    db=Depends(get_db),
):
    config_doc = await db.mobile_config.find_one({"config_key": "agribot_defaults"}) or {}

    customer_care = config_doc.get("customer_care_phone") or os.getenv("AGRIBOT_CUSTOMER_CARE_PHONE") or None
    immediate_help = config_doc.get("immediate_assistance_phone") or os.getenv("AGRIBOT_IMMEDIATE_ASSISTANCE_PHONE") or None

    return {
        "customer_care_phone": customer_care,
        "immediate_assistance_phone": immediate_help,
        "critical_repeat_minutes": int(config_doc.get("critical_repeat_minutes") or os.getenv("AGRIBOT_CRITICAL_REPEAT_MINUTES", "2")),
        "warning_repeat_minutes": int(config_doc.get("warning_repeat_minutes") or os.getenv("AGRIBOT_WARNING_REPEAT_MINUTES", "5")),
        "advisory_reminder_minutes": int(config_doc.get("advisory_reminder_minutes") or os.getenv("AGRIBOT_ADVISORY_REMINDER_MINUTES", "15")),
        "server_time_utc": datetime.now(timezone.utc).isoformat(),
    }
